// The usage guide in site/ lists every install group by hand. This keeps it
// in step with the CLI: a group added to `skills-code-kit list` must appear
// in the guide's catalog, and the catalog must not name a group that is gone.

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import { repoDirectory } from "./helpers.mjs";

function cliGroups() {
  const result = spawnSync(process.execPath, [path.join(repoDirectory, "dist/cli.js"), "list"], { encoding: "utf8" });
  assert.equal(result.status, 0, result.stderr);
  return result.stdout.split("\n").map((line) => line.split(/\s+/)[0]).filter(Boolean).sort();
}

function siteGroups() {
  const html = readFileSync(path.join(repoDirectory, "site/index.html"), "utf8");
  return [...html.matchAll(/<tr data-kind="[a-z]+"><td><code>([a-z-]+)<\/code><\/td>/g)].map((match) => match[1]).sort();
}

describe("usage guide", () => {
  it("lists exactly the groups the CLI installs", () => {
    assert.deepEqual(siteGroups(), cliGroups());
  });

  it("shows the version in package.json", () => {
    const { version } = JSON.parse(readFileSync(path.join(repoDirectory, "package.json"), "utf8"));
    const html = readFileSync(path.join(repoDirectory, "site/index.html"), "utf8");
    assert.match(html, new RegExp(`version ${version.replaceAll(".", "\\.")}<`));
  });
});
