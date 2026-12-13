import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { after, describe, it } from "node:test";
import { cleanUp, makeProject, repoDirectory, kitPath } from "./helpers.mjs";

after(cleanUp);

const cli = path.join(repoDirectory, "dist/cli.js");

function kit(project, ...args) {
  const result = spawnSync(process.execPath, [cli, ...args], { cwd: project, input: "", encoding: "utf8" });
  return { code: result.status, out: result.stdout + result.stderr, stdout: result.stdout, stderr: result.stderr };
}

function put(project, file, content) {
  const target = path.join(project, file);
  mkdirSync(path.dirname(target), { recursive: true });
  writeFileSync(target, typeof content === "string" ? content : JSON.stringify(content));
}

const read = (project, file) => readFileSync(path.join(project, kitPath(file)), "utf8");
const install = (project, ...extra) => kit(project, "install", "--groups", "checks", "--yes", "--agents", "none", ...extra);

const nextProject = () => {
  const project = makeProject();
  put(project, "package.json", {
    dependencies: { next: "15" },
    devDependencies: { vitest: "2", eslint: "9", typescript: "5" },
    scripts: { test: "vitest run", lint: "eslint ." },
  });
  return project;
};

describe("the Detected Project block", () => {
  it("lists the facts with their evidence in AGENTS.md and in profile.json", () => {
    const project = nextProject();
    assert.equal(install(project).code, 0);
    assert.match(read(project, "AGENTS.md"), /- \*\*Next\.js\*\* \(framework\): `package\.json`/);
    const profile = JSON.parse(read(project, "docs/skills-code-kit/profile.json"));
    assert.deepEqual(profile.facts.map((fact) => fact.name).sort(), ["ESLint", "Next.js", "TypeScript", "Vitest"]);
    assert.ok(profile.facts.every((fact) => fact.evidence));
  });

  it("says nothing was detected in an empty project", () => {
    const project = makeProject();
    install(project);
    assert.match(read(project, "AGENTS.md"), /Nothing was detected when the kit was installed/);
    assert.deepEqual(JSON.parse(read(project, "docs/skills-code-kit/profile.json")).facts, []);
  });

  it("refreshes an unedited block, keeps an edited one, and replaces it only with --overwrite", () => {
    const project = nextProject();
    install(project);
    put(project, "package.json", { dependencies: { next: "15", react: "19" } });
    install(project);
    assert.match(read(project, "AGENTS.md"), /\*\*React\*\* \(framework\)/);

    const edited = read(project, "AGENTS.md").replace("**React** (framework)", "**React** (framework, my note)");
    writeFileSync(path.join(project, "AGENTS.md"), edited);
    put(project, "package.json", { dependencies: { next: "15", react: "19", express: "5" } });
    const rerun = install(project);
    assert.match(rerun.out, /Detected Project block in AGENTS\.md was edited, so it was kept/);
    assert.match(read(project, "AGENTS.md"), /my note/);
    assert.doesNotMatch(read(project, "AGENTS.md"), /Express/);

    install(project, "--overwrite");
    assert.doesNotMatch(read(project, "AGENTS.md"), /my note/);
    assert.match(read(project, "AGENTS.md"), /\*\*Express\*\*/);
  });
});

describe("a block that is the only thing that changed", () => {
  it("is refreshed when nobody edited it", () => {
    const project = makeProject();
    put(project, "package.json", { dependencies: { next: "15" } });
    install(project);
    put(project, "package.json", { dependencies: { next: "15", express: "5" } });
    install(project);
    assert.match(read(project, "AGENTS.md"), /\*\*Express\*\* \(framework\)/);
  });
});

describe("a block the kit cannot vouch for", () => {
  it("is kept, with a message that says the kit could not tell", () => {
    const project = nextProject();
    install(project);
    rmSync(path.join(project, "docs/skills-code-kit/profile.json"));
    put(project, "package.json", { dependencies: { next: "15", react: "19" } });
    const rerun = install(project);
    assert.match(rerun.out, /could not tell whether the Detected Project block in AGENTS\.md was edited \(docs\/skills-code-kit\/profile\.json is missing\), so it was kept/);
    assert.doesNotMatch(read(project, "AGENTS.md"), /React/);
    install(project, "--overwrite");
    assert.match(read(project, "AGENTS.md"), /React/);
  });
});

describe("suggested checks", () => {
  const checksOf = (project) => JSON.parse(read(project, "checks/config.json")).checks.map((check) => check.command);

  it("prints them and writes nothing under --yes", () => {
    const project = nextProject();
    const result = install(project);
    assert.match(result.out, /Checks found in the project:[\s\S]*npm run lint/);
    assert.deepEqual(checksOf(project), ["npm test"]);
  });

  it("writes them when asked with --suggest-checks, and never touches a configured list", () => {
    const project = nextProject();
    install(project, "--suggest-checks");
    assert.deepEqual(checksOf(project), ["npm test", "npm run lint"]);
    put(project, "package.json", { scripts: { test: "x", lint: "y", typecheck: "z" } });
    install(project, "--suggest-checks");
    assert.deepEqual(checksOf(project), ["npm test", "npm run lint"]);
  });

  it("keeps the accepted commands when the kit is run again, because the lock still holds the shipped file", () => {
    const project = nextProject();
    install(project, "--suggest-checks");
    install(project);
    assert.deepEqual(checksOf(project), ["npm test", "npm run lint"]);
  });

  it("leaves the file alone with --no-suggest-checks", () => {
    const project = nextProject();
    install(project, "--no-suggest-checks");
    assert.deepEqual(checksOf(project), ["npm test"]);
  });
});

describe("doctor", () => {
  const healthy = () => {
    const project = nextProject();
    assert.equal(kit(project, "install", "--groups", "guards,checks", "--yes", "--agents", "none").code, 0);
    return project;
  };

  it("passes on a fresh install", () => {
    const project = healthy();
    const result = kit(project, "doctor");
    assert.equal(result.code, 0, result.out);
    assert.match(result.stdout, /^Kit health /);
  });

  it("names a deleted hook and the command that restores it", () => {
    const project = healthy();
    rmSync(path.join(project, ".claude/settings.json"));
    const result = kit(project, "doctor");
    assert.equal(result.code, 1);
    assert.match(result.stdout, /✗ Hooks the install added: missing from \.claude\/settings\.json/);
    assert.match(result.stdout, /fix: npx skills-code-kit update /);
  });

  it("names a deleted installed file and a configuration file that does not parse", () => {
    const project = healthy();
    rmSync(path.join(project, kitPath("guards/guard.mjs")));
    writeFileSync(path.join(project, kitPath("checks/config.json")), "{ broken");
    const result = kit(project, "doctor");
    assert.equal(result.code, 1);
    assert.match(result.stdout, /Installed files: missing: docs\/skills-code-kit\/guards\/guard\.mjs/);
    assert.match(result.stdout, /Configuration files: not valid JSON: docs\/skills-code-kit\/checks\/config\.json/);
  });

  it("reports an invalid settings file without hiding the other checks", () => {
    const project = healthy();
    writeFileSync(path.join(project, ".claude/settings.json"), "{ broken");
    const result = kit(project, "doctor");
    assert.equal(result.code, 1);
    assert.match(result.stdout, /✗ Hooks the install added: \.claude\/settings\.json is not valid JSON/);
    assert.match(result.stdout, /✓ Installed files/);
  });

  it("skips the hook check for a lock that never recorded hooks, and treats an older kit as no failure", () => {
    const project = healthy();
    const lockPath = path.join(project, "docs/skills-code-kit/lock.json");
    const lock = JSON.parse(readFileSync(lockPath, "utf8"));
    delete lock.hooks;
    lock.version = "0.0.1";
    writeFileSync(lockPath, JSON.stringify(lock));
    const result = kit(project, "doctor");
    assert.equal(result.code, 0, result.out);
    assert.match(result.stdout, /– Hooks the install added: skipped/);
    assert.match(result.stdout, /installed 0\.0\.1, running/);
  });

  it("passes the hook check when the developer declined every hook", () => {
    const project = nextProject();
    kit(project, "install", "--groups", "checks", "--yes", "--agents", "none", "--no-checks", "--no-update-notice", "--no-worktree-hook", "--no-harness-helpers", "--no-guards");
    const result = kit(project, "doctor");
    assert.equal(result.code, 0, result.out);
    assert.match(result.stdout, /✓ Hooks the install added: none were added/);
  });

  it("prints one JSON object with --json", () => {
    const project = healthy();
    const result = kit(project, "doctor", "--json");
    const parsed = JSON.parse(result.stdout);
    assert.deepEqual(parsed.checks.map((check) => check.name), ["Install lock", "Installed files", "Hooks the install added", "Configuration files", "Kit version"]);
  });

  it("exits 2, not 1, when there is no install", () => {
    const project = makeProject();
    const result = kit(project, "doctor");
    assert.equal(result.code, 2);
    assert.match(result.stderr, /^doctor: no install found/);
    assert.equal(existsSync(path.join(project, "AGENTS.md")), false);
  });
});
