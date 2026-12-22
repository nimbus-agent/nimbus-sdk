// How funcs, methods, consts and vars render.

package apisurface

import (
	"strings"
	"testing"
)

func TestRenderPackageRendersMethodWithReceiver(t *testing.T) {
	// The brief's own rendering rule: "A method renders with its receiver:
	// func (T) Name()." Nothing above exercised this — the sealed-interface
	// fixture's (Ok) isResult() method is unexported and never asserted on.
	dir := writeFixture(t, "x.go", "// Stability: stable\npackage demo\n\ntype T struct{}\n\nfunc (T) Name() string { return \"\" }\n")
	got, err := RenderPackage(dir)
	if err != nil {
		t.Fatalf("RenderPackage: %v", err)
	}
	if !strings.Contains(got, "- `func (T) Name() string`") {
		t.Errorf("missing receiver in method signature:\n%s", got)
	}
}

func TestRenderPackageRecordsConstAndVarTypesAndValues(t *testing.T) {
	// Regression for a bug found in review: specDeclarations emitted only the
	// keyword and the name, so "var ContractVersions = []string{\"1\"}" rendered
	// as "var ContractVersions" — and retyping it to []int, which breaks every
	// consumer's compile, produced byte-identical output.
	//
	// The rule is: the declared type when the source writes one, otherwise the
	// value. That is the same half `tsc --declaration` keeps for TypeScript's
	// counterparts in docs/api-surface.md.
	dir := writeFixture(t, "x.go", `// Stability: stable
package demo

const TypedConst int = 10

const UntypedConst = 20

var TypedVar []string

var ValuedVar = []string{"a"}

var MultiA, MultiB = pair()

func pair() (int, string) { return 0, "" }
`)
	got, err := RenderPackage(dir)
	if err != nil {
		t.Fatalf("RenderPackage: %v", err)
	}
	for _, want := range []string{
		"- `const TypedConst int`",
		"- `const UntypedConst = 20`",
		"- `var TypedVar []string`",
		"- `var ValuedVar = []string{\"a\"}`",
		// One multi-valued call feeding two names: no value belongs to either
		// name alone, so both record the whole right-hand side.
		"- `var MultiA = pair()`",
		"- `var MultiB = pair()`",
	} {
		if !strings.Contains(got, want) {
			t.Errorf("missing %q in:\n%s", want, got)
		}
	}
}

func TestRenderPackageCarriesAConstGroupsTypeButNeverItsValue(t *testing.T) {
	// A later spec in a const group has neither a type nor a value of its own;
	// Go repeats the previous non-empty expression list and its type. Only the
	// type is carried into the snapshot: it is true of the identifier wherever
	// it appears, where a repeated "= iota" would read as "= 0" on every bullet
	// — a claim that is false for all but the first.
	dir := writeFixture(t, "x.go", `// Stability: stable
package demo

type Kind int

const (
	KindA Kind = iota
	KindB
)

const (
	First = iota
	Second
)

const (
	Typed Kind = iota
	Reset      = 5
	AfterReset
)
`)
	got, err := RenderPackage(dir)
	if err != nil {
		t.Fatalf("RenderPackage: %v", err)
	}
	for _, want := range []string{
		"- `const KindA Kind`",
		"- `const KindB Kind`",
		// An untyped iota block has no type to carry, so a later spec records
		// its name alone — the honest limit of a walker that does not evaluate
		// constants.
		"- `const First = iota`",
		"- `const Second` — **stable** — from `",
		// A spec bringing its own value ends the type inheritance, exactly as
		// the Go spec defines the repetition: AfterReset is untyped, not Kind.
		"- `const Typed Kind`",
		"- `const Reset = 5`",
		"- `const AfterReset` — **stable** — from `",
	} {
		if !strings.Contains(got, want) {
			t.Errorf("missing %q in:\n%s", want, got)
		}
	}
	if strings.Contains(got, "const KindB Kind = iota") {
		t.Errorf("an inherited iota expression leaked into the surface:\n%s", got)
	}
}

func TestRenderPackageOmitsMethodsOnAnUnexportedType(t *testing.T) {
	// diagnostics' *emitter is the shape this guards: an unexported type whose methods
	// carry exported names because they satisfy an exported interface. A consumer cannot
	// name the type, so those methods are reachable only through that interface — which
	// is listed in its own right. Listing them again claims a public type that is not,
	// and inflates the package's export count by one per method.
	dir := writeFixture(t, "x.go", `// Stability: stable
package demo

type Shown struct{}

func (Shown) Visible() {}

type hidden struct{}

func (hidden) Invisible() {}

func (*hidden) AlsoInvisible() {}
`)
	got, err := RenderPackage(dir)
	if err != nil {
		t.Fatalf("RenderPackage: %v", err)
	}
	if !strings.Contains(got, "Visible") {
		t.Errorf("a method on an exported type went missing:\n%s", got)
	}
	for _, name := range []string{"Invisible", "AlsoInvisible"} {
		if strings.Contains(got, name) {
			t.Errorf("%s is a method on an unexported type and must not be surface:\n%s", name, got)
		}
	}
}
