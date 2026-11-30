import assert from "node:assert/strict";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import { detectLanguages } from "../dist/languages.js";
import { makeProject, repoDirectory } from "./helpers.mjs";
import { spawnSync } from "node:child_process";

function files(project, entries) {
  for (const [file, content] of Object.entries(entries)) {
    const target = path.join(project, file);
    mkdirSync(path.dirname(target), { recursive: true });
    writeFileSync(target, content);
  }
  return project;
}

describe("project language detection", () => {
  it("finds TypeScript from tsconfig.json and does not also report JavaScript", async () => {
    const project = files(makeProject(), { "tsconfig.json": "{}", "package.json": "{}" });
    assert.deepEqual(await detectLanguages(project), [{ language: "TypeScript", folders: ["."] }]);
  });

  it("finds TypeScript from a typescript dependency", async () => {
    const project = files(makeProject(), { "package.json": JSON.stringify({ devDependencies: { typescript: "5" } }) });
    assert.deepEqual(await detectLanguages(project), [{ language: "TypeScript", folders: ["."] }]);
  });

  it("reports each module of a monorepo, and drops a JavaScript root that only holds tooling", async () => {
    const project = files(makeProject(), {
      "package.json": "{}",
      "apps/web/tsconfig.json": "{}",
      "services/billing/pom.xml": "",
      "services/payments/App.csproj": "",
      "backend/go.mod": "",
    });
    const byLanguage = Object.fromEntries((await detectLanguages(project)).map(({ language, folders }) => [language, folders]));
    assert.deepEqual(byLanguage, {
      TypeScript: ["apps/web"],
      Go: ["backend"],
      Java: ["services/billing"],
      "C#": ["services/payments"],
    });
  });

  it("finds Python, and nothing in an empty project", async () => {
    assert.deepEqual(await detectLanguages(files(makeProject(), { "pyproject.toml": "" })), [{ language: "Python", folders: ["."] }]);
    assert.deepEqual(await detectLanguages(makeProject()), []);
  });
});

describe("the generated AGENTS.md", () => {
  function install(project) {
    spawnSync("git", ["init", "-q"], { cwd: project });
    const result = spawnSync(process.execPath, [path.join(repoDirectory, "dist/cli.js"), "install", "--groups", "dev", "--yes", "--agents", "none"], { cwd: project, encoding: "utf8" });
    assert.equal(result.status, 0, result.stderr);
    return readFileSync(path.join(project, "AGENTS.md"), "utf8");
  }

  it("lists the detected languages and says to translate library examples", () => {
    const agents = install(files(makeProject(), { "tsconfig.json": "{}" }));
    assert.match(agents, /## Project Languages[\s\S]*- \*\*TypeScript:\*\* `\.`/);
    assert.match(agents, /translate an example into the project's language/);
  });

  it("asks the engineer for the language when none is detected", () => {
    assert.match(install(makeProject()), /No language was detected[\s\S]*ask the\s+engineer which language/);
  });
});
