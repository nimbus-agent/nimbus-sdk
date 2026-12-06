import { describe, expect, test } from "bun:test";
import {
  CHANNEL_MARKER_FILENAME,
  channelUpgradeHint,
  resolveDistributionChannel,
} from "./distribution-channel.js";

describe("resolveDistributionChannel", () => {
  test("returns null for an ordinary install path with no env marker", () => {
    expect(
      resolveDistributionChannel({ env: {}, execPath: "/home/u/.local/bin/nimbus" }),
    ).toBeNull();
  });

  test("honors a valid NIMBUS_DISTRIBUTION_CHANNEL env marker", () => {
    expect(
      resolveDistributionChannel({
        env: { NIMBUS_DISTRIBUTION_CHANNEL: "msi" },
        execPath: "/home/u/.local/bin/nimbus",
      }),
    ).toBe("msi");
  });

  test("ignores an unknown env marker value (fails closed to path detection)", () => {
    expect(
      resolveDistributionChannel({
        env: { NIMBUS_DISTRIBUTION_CHANNEL: "bogus" },
        execPath: "/home/u/.local/bin/nimbus",
      }),
    ).toBeNull();
  });

  test("detects a macOS Homebrew Cellar path", () => {
    expect(
      resolveDistributionChannel({
        env: {},
        execPath: "/opt/homebrew/Cellar/nimbus/0.1.0/bin/nimbus",
      }),
    ).toBe("homebrew");
  });

  test("detects a Linuxbrew path", () => {
    expect(
      resolveDistributionChannel({
        env: {},
        execPath: "/home/linuxbrew/.linuxbrew/Cellar/nimbus/0.1.0/bin/nimbus-gateway",
      }),
    ).toBe("homebrew");
  });

  test("detects a Scoop apps path (Windows-style backslashes)", () => {
    expect(
      resolveDistributionChannel({
        env: {},
        execPath: "C:\\Users\\u\\scoop\\apps\\nimbus\\current\\nimbus.exe",
      }),
    ).toBe("scoop");
  });

  test("env marker wins over a conflicting path", () => {
    expect(
      resolveDistributionChannel({
        env: { NIMBUS_DISTRIBUTION_CHANNEL: "homebrew" },
        execPath: "C:\\Users\\u\\scoop\\apps\\nimbus\\current\\nimbus.exe",
      }),
    ).toBe("homebrew");
  });

  test("resolves a Homebrew bin symlink to its Cellar target before matching", () => {
    expect(
      resolveDistributionChannel({
        env: {},
        execPath: "/opt/homebrew/bin/nimbus",
        realpath: (p) =>
          p === "/opt/homebrew/bin/nimbus" ? "/opt/homebrew/Cellar/nimbus/0.1.0/bin/nimbus" : p,
      }),
    ).toBe("homebrew");
  });

  test("an explicit NIMBUS_DISTRIBUTION_CHANNEL=msi env marker resolves to the msi channel", () => {
    const channel = resolveDistributionChannel({
      env: { NIMBUS_DISTRIBUTION_CHANNEL: "msi" },
      execPath: "C:\\Users\\me\\AppData\\Local\\Programs\\Nimbus\\bin\\nimbus.exe",
      realpath: (p) => p,
    });
    expect(channel).toBe("msi");
  });

  test("a scripted install.ps1 path (same %LOCALAPPDATA%\\Programs\\Nimbus dir, no env) is NOT msi", () => {
    const channel = resolveDistributionChannel({
      env: {},
      execPath: "C:\\Users\\me\\AppData\\Local\\Programs\\Nimbus\\bin\\nimbus.exe",
      realpath: (p) => p,
    });
    expect(channel).toBeNull();
  });
});

describe("channelUpgradeHint", () => {
  test.each([
    ["homebrew", "brew upgrade nimbus"],
    ["scoop", "scoop update nimbus"],
    ["winget", "winget upgrade NimbusAgent.Nimbus"],
    ["apt", "apt upgrade nimbus"],
    ["yum", "dnf upgrade nimbus"],
    ["msi", ".msi"],
    ["pkg", ".pkg"],
  ] as const)("%s hint mentions the right command", (channel, needle) => {
    expect(channelUpgradeHint(channel)).toContain(needle);
  });
});

describe("desktop channel marker", () => {
  const MARK = "/Applications/Nimbus.app/Contents/MacOS/nimbus";
  const files = (m: Record<string, string>) => (p: string) => m[p] ?? null;

  test("resolves desktop from a sibling marker", () => {
    expect(
      resolveDistributionChannel({
        env: {},
        execPath: "/opt/nimbus/nimbus",
        realpath: (p) => p,
        platform: "linux",
        readFile: files({ "/opt/nimbus/nimbus-channel": "desktop" }),
      }),
    ).toBe("desktop");
  });

  test("env NIMBUS_DISTRIBUTION_CHANNEL outranks the marker", () => {
    expect(
      resolveDistributionChannel({
        env: { NIMBUS_DISTRIBUTION_CHANNEL: "msi" },
        execPath: "/opt/nimbus/nimbus",
        realpath: (p) => p,
        platform: "linux",
        readFile: files({ "/opt/nimbus/nimbus-channel": "desktop" }),
      }),
    ).toBe("msi");
  });

  test("marker outranks the Cellar path heuristic", () => {
    const exec = "/opt/homebrew/Cellar/nimbus/1/bin/nimbus";
    expect(
      resolveDistributionChannel({
        env: {},
        execPath: exec,
        realpath: (p) => p,
        platform: "darwin",
        readFile: files({ "/opt/homebrew/Cellar/nimbus/1/bin/nimbus-channel": "desktop" }),
      }),
    ).toBe("desktop");
  });

  test("reads Contents/Resources/nimbus-channel for a darwin .app", () => {
    const opts = {
      env: {},
      execPath: MARK,
      realpath: (p: string) => p,
      readFile: files({ "/Applications/Nimbus.app/Contents/Resources/nimbus-channel": "desktop" }),
    };
    expect(resolveDistributionChannel({ ...opts, platform: "darwin" })).toBe("desktop");
  });

  test("ignores Resources lookup on linux and for a non-.app Contents/MacOS dir", () => {
    const readFile = files({
      "/Applications/Nimbus.app/Contents/Resources/nimbus-channel": "desktop",
      "/x/Contents/Resources/nimbus-channel": "desktop",
    });
    expect(
      resolveDistributionChannel({
        env: {},
        execPath: MARK,
        realpath: (p) => p,
        platform: "linux",
        readFile,
      }),
    ).toBeNull();
    expect(
      resolveDistributionChannel({
        env: {},
        execPath: "/x/Contents/MacOS/nimbus",
        realpath: (p) => p,
        platform: "darwin",
        readFile,
      }),
    ).toBeNull();
  });

  test("NIMBUS_SIDECAR_DIR marker found before the sibling one; a relative NIMBUS_SIDECAR_DIR is ignored", () => {
    const readFile = files({
      "/usr/lib/nimbus/nimbus-channel": "desktop",
      "/usr/bin/nimbus-channel": "msi",
    });
    const base = {
      execPath: "/usr/bin/nimbus",
      realpath: (p: string) => p,
      platform: "linux" as const,
      readFile,
    };
    expect(
      resolveDistributionChannel({ ...base, env: { NIMBUS_SIDECAR_DIR: "/usr/lib/nimbus" } }),
    ).toBe("desktop");
    expect(
      resolveDistributionChannel({ ...base, env: { NIMBUS_SIDECAR_DIR: "usr/lib/nimbus" } }),
    ).toBe("msi");
  });

  test("marker found via the resolved path of a symlinked execPath", () => {
    expect(
      resolveDistributionChannel({
        env: {},
        execPath: "/home/u/.local/bin/nimbus",
        realpath: () => MARK,
        platform: "darwin",
        readFile: files({
          "/Applications/Nimbus.app/Contents/Resources/nimbus-channel": "desktop",
        }),
      }),
    ).toBe("desktop");
  });

  test('"desktop\r\n" and BOM-prefixed content resolve to desktop', () => {
    for (const content of ["desktop\r\n", "\uFEFFdesktop\n"]) {
      expect(
        resolveDistributionChannel({
          env: {},
          execPath: "/opt/nimbus/nimbus",
          realpath: (p) => p,
          platform: "linux",
          readFile: files({ "/opt/nimbus/nimbus-channel": content }),
        }),
      ).toBe("desktop");
    }
  });

  test("unknown marker value is ignored", () => {
    expect(
      resolveDistributionChannel({
        env: {},
        execPath: "/opt/nimbus/nimbus",
        realpath: (p) => p,
        platform: "linux",
        readFile: files({ "/opt/nimbus/nimbus-channel": "bogus" }),
      }),
    ).toBeNull();
  });

  test("readFile returning null or throwing is ignored", () => {
    const base = {
      env: {},
      execPath: "/opt/nimbus/nimbus",
      realpath: (p: string) => p,
      platform: "linux" as const,
    };
    expect(resolveDistributionChannel({ ...base, readFile: () => null })).toBeNull();
    expect(
      resolveDistributionChannel({
        ...base,
        readFile: () => {
          throw new Error("EACCES");
        },
      }),
    ).toBeNull();
  });

  test("windows paths use win32 semantics", () => {
    expect(
      resolveDistributionChannel({
        env: {},
        execPath: "C:\\Program Files\\Nimbus\\nimbus.exe",
        realpath: (p) => p,
        platform: "win32",
        readFile: files({ "C:\\Program Files\\Nimbus\\nimbus-channel": "desktop" }),
      }),
    ).toBe("desktop");
  });

  test("CHANNEL_MARKER_FILENAME and the desktop upgrade hint", () => {
    expect(CHANNEL_MARKER_FILENAME).toBe("nimbus-channel");
    expect(channelUpgradeHint("desktop")).toBe(
      "Installed with the Nimbus desktop app — updates come through the app.",
    );
  });
});

describe("marker path semantics (§6.1)", () => {
  const win = (sidecar: string, files: Record<string, string>) =>
    resolveDistributionChannel({
      env: { NIMBUS_SIDECAR_DIR: sidecar },
      execPath: "C:\\bin\\nimbus.exe",
      realpath: (p) => p,
      platform: "win32",
      readFile: (p) => files[p] ?? null,
    });

  test("win32 NIMBUS_SIDECAR_DIR absoluteness: rooted and drive-rooted are absolute, drive-relative is not", () => {
    const sibling = { "C:\\bin\\nimbus-channel": "msi" };
    expect(win("\\foo", { ...sibling, "\\foo\\nimbus-channel": "desktop" })).toBe("desktop");
    expect(win("/foo", { ...sibling, "/foo\\nimbus-channel": "desktop" })).toBe("desktop");
    expect(win("C:\\foo", { ...sibling, "C:\\foo\\nimbus-channel": "desktop" })).toBe("desktop");
    expect(win("C:foo", { ...sibling, "C:foo\\nimbus-channel": "desktop" })).toBe("msi");
  });

  test("join does not normalise: `..` and a trailing separator are kept as written", () => {
    const run = (sidecar: string, files: Record<string, string>) =>
      resolveDistributionChannel({
        env: { NIMBUS_SIDECAR_DIR: sidecar },
        execPath: "/usr/bin/nimbus",
        realpath: (p) => p,
        platform: "linux",
        readFile: (p) => files[p] ?? null,
      });
    expect(run("/usr/lib/../nimbus", { "/usr/lib/../nimbus/nimbus-channel": "desktop" })).toBe(
      "desktop",
    );
    expect(run("/usr/lib/nimbus/", { "/usr/lib/nimbus/nimbus-channel": "desktop" })).toBe(
      "desktop",
    );
  });

  test("dirname drops a trailing separator first", () => {
    expect(
      resolveDistributionChannel({
        env: {},
        execPath: "/opt/nimbus/bin/",
        realpath: (p) => p,
        platform: "linux",
        readFile: (p) => (p === "/opt/nimbus/nimbus-channel" ? "desktop" : null),
      }),
    ).toBe("desktop");
  });
});
