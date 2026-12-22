// Turning a file's exported declarations into snapshot entries.

package apisurface

import (
	"fmt"
	"go/ast"
	"go/token"
	"strings"
)

// resolveTier returns the first non-empty DeclStability found among docs, in order,
// falling back to pkgTier when none carries an override. docs is ordered
// most-specific-first: a ValueSpec/TypeSpec's own doc comment before the GenDecl's.
//
// An override is validated against tiers exactly like PackageStability validates the
// package-level tag: a malformed value ("frozen.", "Frozen", "stability: frozen") must
// fail loudly rather than be emitted verbatim into the snapshot, where the golden's own
// parser — which requires \*\*(frozen|stable|experimental)\*\* — would silently discard
// the whole entry and leave it undetectable by every future signature change, removal or
// demotion. declName identifies the offending declaration in the error.
func resolveTier(pkgTier string, declName string, docs ...*ast.CommentGroup) (string, error) {
	for _, doc := range docs {
		t := DeclStability(doc)
		if t == "" {
			continue
		}
		if !tiers[t] {
			return "", fmt.Errorf(
				"apisurface: unknown stability tier %q on %s; use one of `// Stability: frozen|stable|experimental`, "+
					"re-run `go -C sdks/go run ./internal/apisurface/cmd`, and see docs/rfcs/0015-tiered-stability.md",
				t, declName,
			)
		}
		return t, nil
	}
	return pkgTier, nil
}

// specDocOf returns the doc comment attached directly to spec, if any. A spec inside a
// grouped declaration ("const (\n\t// Doc\n\tA = 1\n)") can carry its own doc comment
// distinct from the GenDecl's.
func specDocOf(spec ast.Spec) *ast.CommentGroup {
	switch s := spec.(type) {
	case *ast.ValueSpec:
		return s.Doc
	case *ast.TypeSpec:
		return s.Doc
	default:
		return nil
	}
}

func declarations(fset *token.FileSet, file *ast.File, pkgTier string) ([]declEntry, error) {
	var out []declEntry
	for _, decl := range file.Decls {
		switch d := decl.(type) {
		case *ast.FuncDecl:
			if !d.Name.IsExported() || !receiverIsExported(d.Recv) {
				continue
			}
			tier, err := resolveTier(pkgTier, d.Name.Name, d.Doc)
			if err != nil {
				return nil, err
			}
			out = append(out, declEntry{line: funcSignature(fset, d), tier: tier})
		case *ast.GenDecl:
			// groupType carries a const group's implicitly repeated type across
			// its specs: in "const ( A Kind = iota; B )", B has neither a type
			// nor a value of its own but is still of type Kind. Per the Go spec
			// the repetition is of the previous non-empty expression list *and*
			// its type, so a spec bringing its own values but no type ends the
			// inheritance — in "A Kind = iota; B = 5; C", C is untyped.
			var groupType ast.Expr
			for _, spec := range d.Specs {
				if vs, ok := spec.(*ast.ValueSpec); ok {
					switch {
					case vs.Type != nil:
						groupType = vs.Type
					case len(vs.Values) > 0:
						groupType = nil
					}
				}
				tier, err := resolveTier(pkgTier, specName(spec), specDocOf(spec), d.Doc)
				if err != nil {
					return nil, err
				}
				out = append(out, specDeclarations(fset, d.Tok, spec, groupType, tier)...)
			}
		}
	}
	return out, nil
}

// specName names spec for resolveTier's error message: a ValueSpec's first name, or a
// TypeSpec's own name.
func specName(spec ast.Spec) string {
	switch s := spec.(type) {
	case *ast.ValueSpec:
		if len(s.Names) > 0 {
			return s.Names[0].Name
		}
	case *ast.TypeSpec:
		return s.Name.Name
	}
	return "?"
}

func specDeclarations(fset *token.FileSet, tok token.Token, spec ast.Spec, groupType ast.Expr, tier string) []declEntry {
	var out []declEntry
	switch s := spec.(type) {
	case *ast.ValueSpec:
		for i, ident := range s.Names {
			if ident.IsExported() {
				out = append(out, declEntry{line: fmt.Sprintf("%s %s%s", tok, ident.Name, valueSuffix(fset, s, i, groupType)), tier: tier})
			}
		}
	case *ast.TypeSpec:
		if !s.Name.IsExported() {
			return nil
		}
		out = append(out, declEntry{line: typeDeclaration(fset, s), tier: tier})
	}
	return out
}

// valueSuffix renders what follows the i-th name of a const or var spec: its
// declared type when the source writes one, and otherwise the value it is bound
// to. Recording one of the two rather than both is what `tsc --declaration`
// does for the TypeScript counterparts in docs/api-surface.md —
// CONTRACT_HANDSHAKE_EXIT keeps its literal 20 because nothing annotates it,
// while CONTRACT_VERSIONS shows readonly string[] and not the array — and it is
// the load-bearing half in each case: a written type is the promise to callers,
// and where none is written the value is the only thing that fixes one.
//
// An inherited groupType is a last resort, and an inherited *value* is never
// used at all. A repeated "= iota" would read, on a bullet stripped of its
// group, as "= 0" for every constant in the block — a false claim, where the
// inherited type stays true of the identifier wherever it appears.
func valueSuffix(fset *token.FileSet, s *ast.ValueSpec, i int, groupType ast.Expr) string {
	switch {
	case s.Type != nil:
		return " " + render(fset, s.Type)
	case len(s.Values) == len(s.Names):
		return " = " + render(fset, s.Values[i])
	case len(s.Values) > 0:
		// One multi-valued expression feeding several names ("var A, B = f()"):
		// no single value belongs to one name, so record the whole right side.
		parts := make([]string, 0, len(s.Values))
		for _, v := range s.Values {
			parts = append(parts, render(fset, v))
		}
		return " = " + strings.Join(parts, ", ")
	case groupType != nil:
		return " " + render(fset, groupType)
	default:
		return ""
	}
}

func funcSignature(fset *token.FileSet, d *ast.FuncDecl) string {
	stripped := &ast.FuncDecl{Recv: d.Recv, Name: d.Name, Type: d.Type}
	return render(fset, stripped)
}

// receiverIsExported reports whether a method's receiver type is exported, and true for
// a plain function, which has no receiver.
//
// An exported method name on an UNEXPORTED type is not part of the published surface: a
// consumer cannot name the type, so the only way to reach the method is through an
// interface the package also exports, and that interface already appears here. Listing
// it anyway claims a type is public that is not — diagnostics' *emitter is the first such
// type in this module, and without this filter its five methods inflate that package's
// count from 18 to 23.
func receiverIsExported(recv *ast.FieldList) bool {
	if recv == nil || len(recv.List) == 0 {
		return true
	}
	return embeddedIsExported(recv.List[0].Type)
}
