package apisurface

import (
	"os"
	"path/filepath"
	"strings"
	"testing"
)

// writeFixture puts one Go file in a fresh directory and returns that directory.
func writeFixture(t *testing.T, name, src string) string {
	t.Helper()
	dir := t.TempDir()
	if err := os.WriteFile(filepath.Join(dir, name), []byte(src), 0o644); err != nil {
		t.Fatal(err)
	}
	return dir
}

func TestClaimKey(t *testing.T) {
	cases := []struct {
		pkg, filename, want string
	}{
		{"ipc", "ipc/hello.go", "ipc/hello"},
		{"connectorkit", "connectorkit/urls.go", "connectorkit/urls"},
		{"ipc", filepath.FromSlash("ipc/hello.go"), "ipc/hello"},
		// Only the base name survives — an absolute, machine-specific path must not
		// leak into the key.
		{"ipc", filepath.FromSlash("/home/someone/nimbus-sdk/sdks/go/ipc/hello.go"), "ipc/hello"},
	}
	for _, c := range cases {
		if got := ClaimKey(c.pkg, c.filename); got != c.want {
			t.Errorf("ClaimKey(%q, %q) = %q, want %q", c.pkg, c.filename, got, c.want)
		}
	}
}

func TestRenderPackageAnnotatesEveryBulletWithItsFile(t *testing.T) {
	out, err := RenderPackage("../../ipc")
	if err != nil {
		t.Fatalf("RenderPackage: %v", err)
	}

	bullets := 0
	for _, line := range strings.Split(out, "\n") {
		if !strings.HasPrefix(line, "- ") {
			continue
		}
		bullets++
		if !strings.Contains(line, " — from `ipc/") {
			t.Errorf("bullet carries no defining file: %s", line)
		}
	}
	if bullets == 0 {
		t.Fatal("no bullets rendered — this guard would pass vacuously")
	}
}

func TestRenderPackageListsOnlyExportedDeclarations(t *testing.T) {
	dir := writeFixture(t, "x.go", `// Stability: stable
package demo

const Exported = 1
const unexported = 2

var Visible = "v"
var hidden = "h"

func Public(a string) error { return nil }
func private() {}
`)
	got, err := RenderPackage(dir)
	if err != nil {
		t.Fatalf("RenderPackage: %v", err)
	}
	for _, want := range []string{
		"## `demo`",
		"3 exports.",
		"- `const Exported = 1`",
		"- `var Visible = \"v\"`",
		"- `func Public(a string) error`",
	} {
		if !strings.Contains(got, want) {
			t.Errorf("missing %q in:\n%s", want, got)
		}
	}
	for _, unwanted := range []string{"unexported", "hidden", "private"} {
		if strings.Contains(got, unwanted) {
			t.Errorf("unexported name %q leaked into the surface:\n%s", unwanted, got)
		}
	}
}

func TestRenderPackageIgnoresTestFiles(t *testing.T) {
	dir := writeFixture(t, "x.go", "// Stability: stable\npackage demo\n\nfunc Real() {}\n")
	if err := os.WriteFile(filepath.Join(dir, "x_test.go"),
		[]byte("package demo\n\nfunc TestOnlyHelper() {}\n"), 0o644); err != nil {
		t.Fatal(err)
	}
	got, err := RenderPackage(dir)
	if err != nil {
		t.Fatalf("RenderPackage: %v", err)
	}
	if strings.Contains(got, "TestOnlyHelper") {
		t.Errorf("a _test.go declaration reached the surface:\n%s", got)
	}
}

func TestRenderPackageIsDeterministic(t *testing.T) {
	// Declaration order in the source must not change the output, or the golden
	// would churn on an unrelated reorder and stop meaning anything.
	a := writeFixture(t, "x.go", "// Stability: stable\npackage demo\n\nfunc Beta() {}\nfunc Alpha() {}\n")
	b := writeFixture(t, "x.go", "// Stability: stable\npackage demo\n\nfunc Alpha() {}\nfunc Beta() {}\n")
	first, err := RenderPackage(a)
	if err != nil {
		t.Fatal(err)
	}
	second, err := RenderPackage(b)
	if err != nil {
		t.Fatal(err)
	}
	if first != second {
		t.Errorf("output depends on source order:\n%s\n---\n%s", first, second)
	}
}

func TestRenderPackageRefusesADirectoryWithNoGoFiles(t *testing.T) {
	if _, err := RenderPackage(t.TempDir()); err == nil {
		t.Error("want an error for a directory with no Go files, got nil")
	}
}

// Every way RenderPackage can fail to read a package is an error naming the problem —
// never a partial snapshot, which the golden comparison would accept as the truth.
func TestRenderPackageFailsRatherThanRenderingPartOfAPackage(t *testing.T) {
	cases := []struct {
		name string
		dir  string
		want string
	}{
		{"a directory that does not exist", filepath.Join(t.TempDir(), "absent"), "apisurface: reading"},
		{"a file that does not parse", writeFixture(t, "x.go", "// Stability: stable\npackage demo\n\nfunc (\n"), "apisurface: parsing x.go"},
		{"a package with no tier", writeFixture(t, "x.go", "package demo\n\nfunc A() {}\n"), "declares no `// Stability:` line"},
	}
	for _, c := range cases {
		t.Run(c.name, func(t *testing.T) {
			got, err := RenderPackage(c.dir)
			if err == nil || got != "" {
				t.Fatalf("RenderPackage = %q, %v; want no output and an error", got, err)
			}
			if !strings.Contains(err.Error(), c.want) {
				t.Errorf("error %q does not mention %q", err.Error(), c.want)
			}
		})
	}
}
