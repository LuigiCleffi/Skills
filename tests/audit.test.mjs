import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { after, describe, it } from "node:test";
import { cleanUp, makeProject, repoDirectory, kitPath } from "./helpers.mjs";

after(cleanUp);

const cli = path.join(repoDirectory, "dist/cli.js");

function kit(project, ...args) {
  const result = spawnSync(process.execPath, [cli, ...args], { cwd: project, input: "", encoding: "utf8" });
  return { code: result.status, out: result.stdout + result.stderr, stdout: result.stdout, stderr: result.stderr };
}

const read = (project, file) => readFileSync(path.join(project, kitPath(file)), "utf8");
const write = (project, file, content) => {
  mkdirSync(path.dirname(path.join(project, kitPath(file))), { recursive: true });
  writeFileSync(path.join(project, kitPath(file)), typeof content === "string" ? content : JSON.stringify(content));
};
const lockOf = (project) => JSON.parse(read(project, "docs/skills-code-kit/lock.json"));

function tree(project, folder = project, found = new Map()) {
  for (const name of readdirSync(folder)) {
    const full = path.join(folder, name);
    if (statSync(full).isDirectory()) tree(project, full, found);
    else found.set(path.relative(project, full), readFileSync(full, "utf8"));
  }
  return found;
}

const groups = "guards,checks,harness,context-audit";
const install = (project, ...extra) => kit(project, "install", "--groups", groups, "--yes", "--agents", "none", "--commands", "none", ...extra);

const nextProject = () => {
  const project = makeProject();
  write(project, "package.json", { dependencies: { next: "15" }, devDependencies: { vitest: "2", eslint: "9" } });
  return project;
};

const installed = () => {
  const project = nextProject();
  assert.equal(install(project).code, 0);
  return project;
};

describe("audit report", () => {
  it("shows the four sections in order for a fresh install, with every line traced to a file", () => {
    const project = installed();
    const result = kit(project, "audit");
    assert.equal(result.code, 0, result.out);
    const order = ["Project profile", "Gates", "Kit health", "Startup context"].map((title) => result.stdout.indexOf(title));
    assert.ok(order.every((index) => index >= 0) && order.every((index, at) => at === 0 || index > order[at - 1]), order.join());
    assert.match(result.stdout, /Next\.js \(framework\): package\.json/);
    assert.match(result.stdout, /harness: on\n\s+enforce: warn \(docs\/skills-code-kit\/harness\/config\.json\)/);
    assert.match(result.stdout, /guards: on/);
    assert.match(result.stdout, /protectedPaths: 0.*docs\/skills-code-kit\/guards\/config\.json/);
    assert.match(result.stdout, /protectedBranches: 0/);
    assert.match(result.stdout, /production markers: 0/);
    assert.match(result.stdout, /checks: on/);
    assert.match(result.stdout, /commands: 0.*docs\/skills-code-kit\/checks\/config\.json/);
    assert.match(result.stdout, /✓ Install lock/);
    assert.match(result.stdout, /node docs\/skills-code-kit\/tools\/context-audit\.mjs/);
    assert.match(result.stdout, /does not run it/);
  });

  it("reports an empty project without inventing facts", () => {
    const project = makeProject();
    install(project);
    assert.match(kit(project, "audit").stdout, /Nothing was detected/);
  });

  it("names the group when the context audit is not installed", () => {
    const project = nextProject();
    kit(project, "install", "--groups", "guards", "--yes", "--agents", "none", "--commands", "none");
    const result = kit(project, "audit");
    assert.doesNotMatch(result.stdout, /node docs\/skills-code-kit\/tools\/context-audit\.mjs/);
    assert.match(result.stdout, /context-audit/);
  });

  it("counts the commands of checks, with the shipped placeholder as zero", () => {
    const project = installed();
    const config = JSON.parse(read(project, "checks/config.json"));
    config.checks = [...config.checks, { name: "lint", command: "npm run lint" }];
    write(project, "checks/config.json", config);
    assert.match(kit(project, "audit").stdout, /commands: 2/);
  });
});

describe("gate status", () => {
  it("says a declined hook is installed but not wired, and names the fix", () => {
    const project = nextProject();
    install(project, "--no-guards");
    const result = kit(project, "audit");
    assert.equal(result.code, 0, result.out);
    assert.match(result.stdout, /guards: installed, not wired into Claude Code/);
    assert.match(result.stdout, /fix: npx skills-code-kit update --guards/);
  });

  it("offers both ways for the harness", () => {
    const project = nextProject();
    install(project, "--harness", "none");
    const result = kit(project, "audit");
    assert.match(result.stdout, /harness: installed, not wired into Claude Code/);
    assert.match(result.stdout, /update --harness warn/);
    assert.match(result.stdout, /node docs\/skills-code-kit\/harness\/gate\.mjs check/);
  });

  it("says a group that is not installed is not installed, and that is not a failure", () => {
    const project = nextProject();
    kit(project, "install", "--groups", "guards,harness", "--yes", "--agents", "none", "--commands", "none");
    const result = kit(project, "audit");
    assert.equal(result.code, 0, result.out);
    assert.match(result.stdout, /checks: not installed/);
    assert.match(result.stdout, /fix: npx skills-code-kit install --groups checks/);
  });

  it("reads the status from the settings file, so a lock without hooks still works", () => {
    const project = installed();
    const lock = lockOf(project);
    delete lock.hooks;
    delete lock.answers;
    write(project, "docs/skills-code-kit/lock.json", lock);
    const result = kit(project, "audit");
    assert.equal(result.code, 0, result.out);
    assert.match(result.stdout, /guards: on/);
  });

  it("says every gate is not wired when the settings file is missing", () => {
    const project = installed();
    rmSync(path.join(project, ".claude/settings.json"));
    const result = kit(project, "audit");
    for (const gate of ["harness", "guards", "checks"]) assert.match(result.stdout, new RegExp(`${gate}: installed, not wired into Claude Code`));
    assert.match(result.stdout, /Kit health/);
  });

  it("reports a configuration file that cannot be read and still prints the other sections", () => {
    const project = installed();
    write(project, "guards/config.json", "{ broken");
    const result = kit(project, "audit");
    assert.match(result.stdout, /guards: on/);
    assert.match(result.stdout, /guards\/config\.json could not be read/);
    assert.match(result.stdout, /Startup context/);
    assert.equal(result.code, 1);
  });
});

describe("profile drift", () => {
  it("lists a new and a vanished fact, and says what to run", () => {
    const project = installed();
    write(project, "package.json", { dependencies: { next: "15", express: "5" } });
    const result = kit(project, "audit");
    assert.match(result.stdout, /new since install: Express/);
    assert.match(result.stdout, /no longer found: .*Vitest/);
    assert.match(result.stdout, /npx skills-code-kit update/);
  });

  it("matches facts by category, name, and folder, not by evidence file", () => {
    const project = installed();
    const stored = JSON.parse(read(project, "docs/skills-code-kit/profile.json"));
    stored.facts = stored.facts.map((fact) => ({ ...fact, evidence: "somewhere/else.json" }));
    write(project, "docs/skills-code-kit/profile.json", stored);
    assert.doesNotMatch(kit(project, "audit").stdout, /new since install|no longer found/);
  });

  it("says there is no record when profile.json is missing", () => {
    const project = installed();
    rmSync(path.join(project, "docs/skills-code-kit/profile.json"));
    const result = kit(project, "audit");
    assert.match(result.stdout, /no record to compare with/);
    assert.doesNotMatch(result.stdout, /new since install/);
  });

  it("says whether the block matches, was edited, or is gone", () => {
    const project = installed();
    assert.match(kit(project, "audit").stdout, /matches what the kit generated/);
    write(project, "AGENTS.md", read(project, "AGENTS.md").replace("**Next.js** (framework)", "**Next.js** (framework, mine)"));
    assert.match(kit(project, "audit").stdout, /edited by you/);
    write(project, "AGENTS.md", read(project, "AGENTS.md").replace(/<!-- skills-code-kit:profile:start -->[\s\S]*<!-- skills-code-kit:profile:end -->/, ""));
    assert.match(kit(project, "audit").stdout, /missing from AGENTS\.md/);
  });
});

describe("a block the kit did not write", () => {
  it("is not reported as current when the file was kept and the project changed", () => {
    const project = installed();
    write(project, "AGENTS.md", `${read(project, "AGENTS.md")}\nMy own rules.\n`);
    write(project, "package.json", { dependencies: { next: "15", express: "5" }, devDependencies: { vitest: "2", eslint: "9" } });
    assert.equal(kit(project, "update").code, 0);
    const result = kit(project, "audit");
    assert.match(result.stdout, /new since install: Express/);
    assert.doesNotMatch(read(project, "AGENTS.md"), /Express/);
  });

  it("is reported as edited, and the fix says how to replace it, when it was kept", () => {
    const project = installed();
    write(project, "AGENTS.md", read(project, "AGENTS.md").replace("**Next.js** (framework)", "**Next.js** (framework, mine)"));
    write(project, "package.json", { dependencies: { next: "15", express: "5" }, devDependencies: { vitest: "2", eslint: "9" } });
    kit(project, "update");
    const result = kit(project, "audit");
    assert.match(result.stdout, /edited by you/);
    assert.match(result.stdout, /new since install: Express/);
    assert.match(result.stdout, /update --overwrite/);
  });
});

describe("files with an odd shape", () => {
  it("ignores a damaged entry in profile.json and still reports", () => {
    const project = installed();
    write(project, "docs/skills-code-kit/profile.json", { facts: [null, 3, { category: "framework", name: "Next.js", folder: ".", evidence: "package.json" }] });
    const result = kit(project, "audit");
    assert.equal(result.code, 0, result.out);
    assert.match(result.stdout, /new since install: .*Vitest/);
  });

  it("treats a profile.json whose facts are not a list as no record", () => {
    const project = installed();
    write(project, "docs/skills-code-kit/profile.json", { facts: "none" });
    assert.match(kit(project, "audit").stdout, /no record to compare with/);
  });

  it("counts zero commands, and says so, when checks is not a list", () => {
    const project = installed();
    write(project, "checks/config.json", { checks: "npm test" });
    const result = kit(project, "audit");
    assert.match(result.stdout, /commands: 0/);
    assert.doesNotMatch(result.stdout, /undefined|null/);
    assert.match(result.stdout, /checks must be a list/);
  });

  it("says the harness level is not set instead of printing null", () => {
    const project = installed();
    write(project, "harness/config.json", {});
    assert.match(kit(project, "audit").stdout, /enforce: not set/);
  });
});

describe("audit and kit health", () => {
  it("shows the failure with its fix and exits 1, with every section printed", () => {
    const project = installed();
    rmSync(path.join(project, kitPath("guards/guard.mjs")));
    const result = kit(project, "audit");
    assert.equal(result.code, 1);
    assert.match(result.stdout, /✗ Installed files: missing: docs\/skills-code-kit\/guards\/guard\.mjs/);
    assert.match(result.stdout, /fix: npx skills-code-kit update/);
    assert.match(result.stdout, /Startup context/);
  });

  it("holds the same checks as doctor", () => {
    const project = installed();
    const doctor = JSON.parse(kit(project, "doctor", "--json").stdout);
    const audit = JSON.parse(kit(project, "audit", "--json").stdout);
    assert.deepEqual(audit.health, doctor.checks);
  });
});

describe("audit --json", () => {
  it("prints one object with the keys of the specification and the facts of the text report", () => {
    const project = installed();
    const result = kit(project, "audit", "--json");
    assert.equal(result.code, 0, result.out);
    const report = JSON.parse(result.stdout);
    assert.deepEqual(Object.keys(report).sort(), ["context", "gates", "health", "kit", "profile"]);
    assert.deepEqual(Object.keys(report.profile).sort(), ["block", "drift", "facts", "warnings"]);
    assert.deepEqual(Object.keys(report.profile.drift).sort(), ["added", "removed"]);
    assert.deepEqual(report.gates.map((gate) => gate.name), ["harness", "guards", "checks"]);
    assert.ok(report.gates.every((gate) => gate.status === "on" && !("fix" in gate)));
    assert.deepEqual(report.gates[1].configuration, { protectedPaths: 0, protectedBranches: 0, productionMarkers: 0, worktreeIsolation: false });
    assert.deepEqual(report.context, { installed: true, command: "node docs/skills-code-kit/tools/context-audit.mjs" });
    const text = kit(project, "audit").stdout;
    for (const fact of report.profile.facts) assert.ok(text.includes(`${fact.name} (${fact.category}): ${fact.evidence}`), fact.name);
  });

  it("holds the fix, the file, and what to configure for a gate that is not on", () => {
    const project = nextProject();
    install(project, "--no-guards");
    const report = JSON.parse(kit(project, "audit", "--json").stdout);
    const guards = report.gates.find((gate) => gate.name === "guards");
    assert.equal(guards.status, "installed, not wired into Claude Code");
    assert.equal(guards.file, "docs/skills-code-kit/guards/config.json");
    assert.equal(guards.fix, "npx skills-code-kit update --guards");
    assert.equal(guards.todo.length, 3);
  });

  it("holds the status and the fix of a group that is not installed", () => {
    const project = nextProject();
    kit(project, "install", "--groups", "guards,harness", "--yes", "--agents", "none", "--commands", "none");
    const checks = JSON.parse(kit(project, "audit", "--json").stdout).gates.find((gate) => gate.name === "checks");
    assert.deepEqual(checks, { name: "checks", status: "not installed", file: "docs/skills-code-kit/checks/config.json", configuration: {}, fix: "npx skills-code-kit install --groups checks" });
  });

  it("holds no drift record, and the unreadable file of a gate", () => {
    const project = installed();
    rmSync(path.join(project, "docs/skills-code-kit/profile.json"));
    rmSync(path.join(project, kitPath("guards/config.json")));
    const report = JSON.parse(kit(project, "audit", "--json").stdout);
    assert.deepEqual(report.profile.drift, { added: [], removed: null });
    assert.equal(report.profile.block, "unknown");
    assert.match(report.gates.find((gate) => gate.name === "guards").configuration.unreadable, /guards\/config\.json/);
  });

  it("still prints the object when a check failed, and exits 1", () => {
    const project = installed();
    rmSync(path.join(project, kitPath("guards/guard.mjs")));
    const result = kit(project, "audit", "--json");
    assert.equal(result.code, 1);
    assert.ok(JSON.parse(result.stdout).health.some((check) => !check.ok));
  });
});

describe("audit only reads", () => {
  it("leaves every file byte-identical", () => {
    const project = installed();
    const before = tree(project);
    kit(project, "audit");
    kit(project, "audit", "--json");
    assert.deepEqual(tree(project), before);
  });

  it("uses no process and no network", () => {
    const source = readFileSync(new URL("../bin/audit.ts", import.meta.url), "utf8");
    assert.doesNotMatch(source, /child_process|node:http|node:https|fetch\(|node:net|spawn|exec|writeFile|mkdir|rm\(/);
  });
});

describe("audit that cannot run", () => {
  it("exits 2 with no install, and says which command installs", () => {
    const result = kit(makeProject(), "audit");
    assert.equal(result.code, 2);
    assert.match(result.stderr, /no install found/i);
    assert.match(result.stderr, /npx skills-code-kit/);
  });
});
