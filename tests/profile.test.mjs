import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import { detectProfile, profileBlock, suggestChecks } from "../dist/profile.js";
import { makeProject } from "./helpers.mjs";

function files(entries) {
  const project = makeProject();
  for (const [file, content] of Object.entries(entries)) {
    const target = path.join(project, file);
    mkdirSync(path.dirname(target), { recursive: true });
    writeFileSync(target, typeof content === "string" ? content : JSON.stringify(content));
  }
  return project;
}

const names = (profile) => profile.facts.map((fact) => `${fact.name}:${fact.evidence}`).sort();

describe("project profile detection", () => {
  it("names each tool with the file that proved it", async () => {
    const project = files({
      "package.json": { dependencies: { next: "15", "@prisma/client": "6" }, devDependencies: { vitest: "2", eslint: "9", typescript: "5" } },
      "package-lock.json": "{}",
      ".github/workflows/ci.yml": "on: push",
    });
    assert.deepEqual(names(await detectProfile(project)), [
      "ESLint:package.json",
      "GitHub Actions:.github/workflows/ci.yml",
      "Next.js:package.json",
      "Prisma:package.json",
      "TypeScript:package.json",
      "Vitest:package.json",
      "npm:package-lock.json",
    ]);
  });

  it("detects a Python project from pyproject.toml", async () => {
    const project = files({ "pyproject.toml": '[project]\ndependencies = ["django>=5", "pytest", "ruff"]\n' });
    assert.deepEqual(names(await detectProfile(project)), ["Django:pyproject.toml", "Ruff:pyproject.toml", "pytest:pyproject.toml"]);
  });

  it("detects Java tools from the build file", async () => {
    const project = files({ "pom.xml": "<artifactId>spring-boot-starter-web</artifactId><artifactId>junit-jupiter</artifactId>" });
    assert.deepEqual(names(await detectProfile(project)), ["JUnit:pom.xml", "Maven:pom.xml", "Spring Boot:pom.xml"]);
  });

  it("finds nothing, and invents nothing, in an empty folder", async () => {
    const profile = await detectProfile(makeProject());
    assert.deepEqual(profile.facts, []);
    assert.match(profileBlock(profile), /Nothing was detected/);
  });

  it("reports a malformed manifest as a warning and still reads the others", async () => {
    const project = files({ "package.json": "{ broken", "pyproject.toml": 'dependencies = ["pytest"]' });
    const profile = await detectProfile(project);
    assert.deepEqual(names(profile), ["pytest:pyproject.toml"]);
    assert.match(profile.warnings.join("\n"), /package\.json/);
  });

  it("reports both of two test runners and names the folder of a monorepo module", async () => {
    const project = files({
      "apps/web/package.json": { devDependencies: { jest: "29", vitest: "2" } },
      "services/api/pyproject.toml": 'dependencies = ["fastapi"]',
    });
    assert.deepEqual(names(await detectProfile(project)), [
      "FastAPI:services/api/pyproject.toml",
      "Jest:apps/web/package.json",
      "Vitest:apps/web/package.json",
    ]);
  });

  it("detects a dev-only dependency", async () => {
    const project = files({ "package.json": { devDependencies: { prettier: "3" } } });
    assert.deepEqual(names(await detectProfile(project)), ["Prettier:package.json"]);
  });

  it("detects tools from their config files", async () => {
    const project = files({ "biome.json": "{}", ".gitlab-ci.yml": "", "eslint.config.js": "", "tsconfig.json": "{}" });
    assert.deepEqual(names(await detectProfile(project)), [
      "Biome:biome.json",
      "ESLint:eslint.config.js",
      "GitLab CI:.gitlab-ci.yml",
      "TypeScript:tsconfig.json",
    ]);
  });

  it("renders every fact with its category and evidence between markers", async () => {
    const block = profileBlock(await detectProfile(files({ "package.json": { dependencies: { next: "15" } } })));
    assert.match(block, /^<!-- skills-code-kit:profile:start -->/);
    assert.match(block, /- \*\*Next\.js\*\* \(framework\): `package\.json`/);
    assert.match(block, /<!-- skills-code-kit:profile:end -->$/);
  });
});

describe("suggested checks", () => {
  it("offers real package scripts and skips a placeholder test script", async () => {
    const project = files({ "package.json": { scripts: { test: "vitest run", lint: "eslint .", typecheck: "tsc --noEmit" } } });
    assert.deepEqual(await suggestChecks(project, await detectProfile(project)), [
      { name: "tests", command: "npm test" },
      { name: "lint", command: "npm run lint" },
      { name: "typecheck", command: "npm run typecheck" },
    ]);
    const placeholder = files({ "package.json": { scripts: { test: 'echo "Error: no test specified" && exit 1' } } });
    assert.deepEqual(await suggestChecks(placeholder, await detectProfile(placeholder)), []);
  });

  it("offers the command of each detected Python and Java tool, limited to its folder in a module", async () => {
    const python = files({ "pyproject.toml": 'dependencies = ["pytest", "ruff", "mypy"]' });
    assert.deepEqual((await suggestChecks(python, await detectProfile(python))).map((check) => check.command), ["pytest", "ruff check", "mypy ."]);
    const java = files({ "services/billing/pom.xml": "<project/>" });
    assert.deepEqual(await suggestChecks(java, await detectProfile(java)), [
      { name: "tests (services/billing)", command: "mvn -f services/billing/pom.xml test", when: ["services/billing/**"] },
    ]);
  });
});

it("detection runs no project code and uses no network", async () => {
  const { readFileSync } = await import("node:fs");
  const source = readFileSync(new URL("../bin/profile.ts", import.meta.url), "utf8");
  assert.doesNotMatch(source, /child_process|node:http|node:https|fetch\(|node:net|spawn|exec/);
});
