package distributionchannel

import (
	"os"
	"testing"
)

// The conformance corpus in ../conformance supplies every input explicitly, because a
// case whose answer depends on the host pins nothing. These cover the zero-value Config's
// defaults instead, scoping the one host input they read — the marker — to the test.

// The zero-value Config reads the real process environment. t.Setenv scopes the marker
// to this test, so what is asserted is the default's wiring, not the machine's state.
func TestTheZeroConfigReadsTheProcessEnvironment(t *testing.T) {
	t.Setenv(EnvVar, "winget")
	if channel, ok := Resolve(Config{}); !ok || channel != Winget {
		t.Fatalf("Resolve(Config{}) = %q, %v; want winget from the process environment", channel, ok)
	}
}

// A Config that supplied its own environment is isolated from the host's, even when that
// environment is empty: the marker set on the process must not leak into it. The path is
// one that does not exist, so the default resolver fails and §3.1 keeps it unchanged.
func TestASuppliedEnvironmentIsIsolatedFromTheProcess(t *testing.T) {
	t.Setenv(EnvVar, "winget")
	cfg := Config{ExecPath: "/opt/nimbus-absent/bin/nimbus"}.WithEnv(map[string]string{})
	if channel, ok := Resolve(cfg); ok {
		t.Fatalf("an isolated empty environment resolved %q from the host's", channel)
	}
	// The same environment holding the marker is honoured, so the refusal above is the
	// isolation and not a broken lookup.
	cfg = cfg.WithEnv(map[string]string{EnvVar: "scoop"})
	if channel, ok := Resolve(cfg); !ok || channel != Scoop {
		t.Fatalf("Resolve = %q, %v; want scoop from the supplied environment", channel, ok)
	}
}

// §6.1: on win32 a rooted path without a drive is absolute and a drive-relative one is not.
// Direct, beside the corpus cases, because the rule is the one a runtime's own path library
// answers differently across versions.
func TestWin32SidecarAbsoluteness(t *testing.T) {
	resolve := func(sidecar string) Channel {
		files := map[string]string{
			`C:\bin\nimbus-channel`:     "msi",
			sidecar + `\nimbus-channel`: "desktop",
		}
		cfg := Config{
			ExecPath: `C:\bin\nimbus.exe`,
			Realpath: func(p string) (string, error) { return p, nil },
			ReadFile: func(p string) (string, error) {
				if v, ok := files[p]; ok {
					return v, nil
				}
				return "", os.ErrNotExist
			},
			Platform: "win32",
		}.WithEnv(map[string]string{"NIMBUS_SIDECAR_DIR": sidecar})
		channel, _ := Resolve(cfg)
		return channel
	}
	for sidecar, want := range map[string]Channel{`\foo`: Desktop, `/foo`: Desktop, `C:\foo`: Desktop, `C:foo`: MSI} {
		if got := resolve(sidecar); got != want {
			t.Errorf("sidecar %q resolved %q, want %q", sidecar, got, want)
		}
	}
}

// §6.1's dirname at its two edges: a binary directly under the root keeps the root as its
// directory, and a doubled separator before the file name is dropped rather than carried
// into the marker's path.
func TestTheMarkerIsReadFromTheExecutablesDirectory(t *testing.T) {
	for execPath, marker := range map[string]string{
		"/nimbus":      "/nimbus-channel",
		"/opt//nimbus": "/opt/nimbus-channel",
		"nimbus":       "./nimbus-channel",
	} {
		cfg := Config{
			ExecPath: execPath,
			Realpath: func(p string) (string, error) { return p, nil },
			ReadFile: func(p string) (string, error) {
				if p == marker {
					return "msi", nil
				}
				return "", os.ErrNotExist
			},
			Platform: "linux",
		}.WithEnv(map[string]string{})
		if channel, ok := Resolve(cfg); !ok || channel != MSI {
			t.Errorf("Resolve(%q) = %q, %v; want the marker at %q", execPath, channel, ok, marker)
		}
	}
}
