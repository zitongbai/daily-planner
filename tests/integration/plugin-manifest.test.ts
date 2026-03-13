import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const manifestPath = path.resolve(process.cwd(), "openclaw.plugin.json");
const packageJsonPath = path.resolve(process.cwd(), "package.json");

describe("openclaw plugin manifest", () => {
  it("declares bundled skills and config in the plugin manifest", () => {
    const manifest = JSON.parse(readFileSync(manifestPath, "utf8")) as {
      skills?: string[];
      configSchema?: {
        required?: string[];
      };
    };

    expect(manifest.skills).toContain("skills/personal-planner");
    expect(manifest.configSchema).toBeDefined();
    expect(manifest.configSchema?.required ?? []).toEqual([]);
  });

  it("declares the compiled extension entry in package.json", () => {
    const pkg = JSON.parse(readFileSync(packageJsonPath, "utf8")) as {
      openclaw?: { extensions?: string[] };
    };

    expect(pkg.openclaw?.extensions).toContain("./dist/index.js");
  });
});
