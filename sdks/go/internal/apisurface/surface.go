// Package apisurface renders a Go package's exported declarations as Markdown.
//
// It exists so the module has the guard docs/api-surface.md gives TypeScript: a
// committed snapshot of the published surface, so an unintended export change
// fails CI instead of shipping. Stdlib-only, like everything else in this module.
package apisurface

import (
	"fmt"
	"go/ast"
	"go/parser"
	"go/token"
	"os"
	"path/filepath"
	"sort"
	"strings"
)

// RenderPackage parses every non-test Go file in dir and renders its exported
// declarations as one Markdown section.
//
// Files are read with os.ReadDir and parsed one at a time rather than with
// parser.ParseDir, which is deprecated and whose filter parameter is an
// fs.FileInfo — an easy signature to get wrong for no benefit here.
//
// Known and accepted: this reads some files the go tool itself would not build.
// parser.ParseFile evaluates no build constraints regardless of mode, so a file behind
// //go:build ignore is parsed like any other, and the filter below rejects only
// _test.go — not the "_"-prefixed and "testdata" names go/build excludes by
// convention. Both directions are false positives, never a missed export: an
// extra bullet in the snapshot, or a directory the packages guard in
// cmd/golden_test.go reports as unlisted. Nothing in this module triggers
// either, and filtering properly means reimplementing go/build's file
// selection — worth doing the day such a file lands, not before.
//
// Parsed with parser.ParseComments: mode is a bitmask controlling only what the
// parser retains (here, doc comments for PackageStability and DeclStability to read),
// not which build constraints it evaluates — that is governed separately, as the
// paragraph above already says, and parser.ParseComments changes none of it.
func RenderPackage(dir string) (string, error) {
	entries, err := os.ReadDir(dir)
	if err != nil {
		return "", fmt.Errorf("apisurface: reading %s: %w", dir, err)
	}

	fset := token.NewFileSet()
	var name string
	var files []*ast.File
	var parsed int

	// Sorted by os.ReadDir, so file order is already deterministic.
	for _, entry := range entries {
		if entry.IsDir() {
			continue
		}
		fileName := entry.Name()
		if !strings.HasSuffix(fileName, ".go") || strings.HasSuffix(fileName, "_test.go") {
			continue
		}
		file, err := parser.ParseFile(fset, filepath.Join(dir, fileName), nil, parser.ParseComments)
		if err != nil {
			return "", fmt.Errorf("apisurface: parsing %s: %w", fileName, err)
		}
		parsed++
		name = file.Name.Name
		files = append(files, file)
	}

	if parsed == 0 {
		return "", fmt.Errorf("apisurface: no non-test Go files in %s", dir)
	}

	pkgTier, err := PackageStability(fset, files)
	if err != nil {
		return "", fmt.Errorf("apisurface: %s: %w", dir, err)
	}

	var lines []declEntry
	for _, file := range files {
		entries, err := declarations(fset, file, pkgTier)
		if err != nil {
			return "", fmt.Errorf("apisurface: %s: %w", dir, err)
		}
		key := ClaimKey(name, fset.Position(file.Pos()).Filename)
		for i := range entries {
			entries[i].file = key
		}
		lines = append(lines, entries...)
	}

	sort.Slice(lines, func(i, j int) bool { return lines[i].line < lines[j].line })
	var b strings.Builder
	fmt.Fprintf(&b, "## `%s`\n\n%d exports.\n\n", name, len(lines))
	for _, e := range lines {
		fmt.Fprintf(&b, "- %s — **%s** — from `%s`\n", codeSpan(e.line), e.tier, e.file)
	}
	return b.String(), nil
}

// ClaimKey is the claim key for a file in package pkg: the package name, a slash, and
// the file's base name with the .go suffix removed — `ipc/hello` for hello.go in
// package ipc. It is the same key a documentation page claims.
//
// Keyed on the PACKAGE NAME rather than the file's path on disk, so the value does not
// depend on the working directory or on a t.TempDir() fixture's random path. Every
// package in this module lives in a directory of its own name, one level under the
// module root, so the result is exactly the module-root-relative path with the
// extension stripped.
func ClaimKey(pkg, filename string) string {
	return pkg + "/" + strings.TrimSuffix(filepath.Base(filename), ".go")
}

// codeSpan wraps one rendered declaration in a Markdown code span. A struct tag
// is written in backquotes, and a backquote cannot appear inside a single-tick
// span — so a line carrying one is fenced with a doubled tick and padded, the
// CommonMark form for exactly this case (the padding spaces are stripped on
// render). Every other line keeps the plain single-tick form, so this changes
// nothing about the snapshot until a tagged exported field appears in it.
func codeSpan(line string) string {
	if !strings.Contains(line, "`") {
		return "`" + line + "`"
	}
	return "`` " + line + " ``"
}

// declEntry pairs one rendered declaration with the tier it renders under — a
// per-declaration override when one is present, otherwise the enclosing package's tier.
// Sorting happens on line alone, so a declaration's position in the snapshot never
// depends on its tier.
type declEntry struct {
	line string
	tier string
	file string
}
