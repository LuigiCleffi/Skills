import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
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
  writeFileSync(path.join(project, kitPath(file)), content);
};
const lockOf = (project) => JSON.parse(read(project, "docs/skills-code-kit/lock.json"));
const saveLock = (project, lock) => write(project, "docs/skills-code-kit/lock.json", JSON.stringify(lock));
const sha = (text) => createHash("sha256").update(text).digest("hex");

// Every file in the project with its content, to compare before and after.
function tree(project, folder = project, found = new Map()) {
  for (const name of readdirSync(folder)) {
    const full = path.join(folder, name);
    if (statSync(full).isDirectory()) tree(project, full, found);
    else found.set(path.relative(project, full), readFileSync(full, "utf8"));
  }
  return found;
}

const install = (project, ...extra) => kit(project, "install", "--groups", "checks,guards", "--yes", "--agents", "none", ...extra);

// A file as an older kit left it: unchanged since install, but different from today's template.
function makeStale(project, file) {
  write(project, file, "// an older template\n");
  const lock = lockOf(project);
  lock.files[kitPath(file)] = sha("// an older template\n");
  saveLock(project, lock);
}

// A file the developer edited after install.
function edit(project, file) {
  write(project, file, "// my own change\n");
}

describe("the lock records the answers", () => {
  it("holds the install choices and none of the per-run switches", () => {
    const project = makeProject();
    assert.equal(install(project, "--no-guards", "--no-checks", "--suggest-checks", "--overwrite").code, 0);
    const { answers } = lockOf(project);
    assert.equal(answers.guards, false);
    assert.equal(answers.checks, false);
    assert.deepEqual(answers.mcp, []);
    for (const key of ["overwrite", "yes", "suggestChecks", "dryRun", "commands"]) assert.ok(!(key in answers), key);
  });

  it("holds commands only when --commands was given", () => {
    const project = makeProject();
    install(project, "--commands", "claude");
    assert.deepEqual(lockOf(project).answers.commands, ["claude"]);
  });
});

describe("update", () => {
  it("updates an unchanged older file, asks nothing, and leaves the project as it was when run again", () => {
    const project = makeProject();
    install(project);
    makeStale(project, "checks/checks.mjs");
    const first = kit(project, "update");
    assert.equal(first.code, 0, first.out);
    assert.match(first.out, /checks\/checks\.mjs/);
    assert.notEqual(read(project, "checks/checks.mjs"), "// an older template\n");
    const before = tree(project);
    const second = kit(project, "update");
    assert.equal(second.code, 0, second.out);
    assert.match(second.out, /everything is up to date/i);
    assert.deepEqual(tree(project), before);
  });

  it("keeps an edited file and names the way to replace it, and --overwrite replaces it", () => {
    const project = makeProject();
    install(project);
    edit(project, "guards/guard.mjs");
    const kept = kit(project, "update");
    assert.equal(kept.code, 0, kept.out);
    assert.match(kept.out, /guards\/guard\.mjs/);
    assert.match(kept.out, /--overwrite/);
    assert.equal(read(project, "guards/guard.mjs"), "// my own change\n");
    assert.equal(kit(project, "update", "--overwrite").code, 0);
    assert.notEqual(read(project, "guards/guard.mjs"), "// my own change\n");
  });

  it("does not add a hook the developer declined, and keeps the answer", () => {
    const project = makeProject();
    install(project, "--no-guards");
    assert.equal(kit(project, "update").code, 0);
    const settings = existsSync(path.join(project, ".claude/settings.json")) ? read(project, ".claude/settings.json") : "";
    assert.doesNotMatch(settings, /guard\.mjs/);
    assert.equal(lockOf(project).answers.guards, false);
  });

  it("lets a flag replace a recorded answer and records the new one", () => {
    const project = makeProject();
    install(project, "--no-guards");
    assert.equal(kit(project, "update", "--guards").code, 0);
    assert.match(read(project, ".claude/settings.json"), /guard\.mjs/);
    assert.equal(lockOf(project).answers.guards, true);
  });

  it("keeps the agent choice: no files for a tool that was not chosen", () => {
    const project = makeProject();
    kit(project, "install", "--groups", "scrum", "--yes", "--agents", "claude", "--commands", "none");
    const before = [...tree(project).keys()].sort();
    assert.equal(kit(project, "update").code, 0);
    assert.deepEqual([...tree(project).keys()].sort(), before);
    assert.deepEqual(lockOf(project).answers.agents, ["claude"]);
    assert.deepEqual(lockOf(project).answers.commands, []);
  });

  it("detects the command tools again when --commands was never given", () => {
    const project = makeProject();
    kit(project, "install", "--groups", "scrum", "--yes", "--agents", "claude");
    assert.ok(!("commands" in lockOf(project).answers));
    assert.equal(kit(project, "update").code, 0);
    assert.ok(existsSync(path.join(project, ".claude/commands/kit-plan.md")));
  });

  it("leaves a harness level the developer changed by hand, and records it", () => {
    const project = makeProject();
    kit(project, "install", "--groups", "harness", "--yes", "--harness", "warn");
    const config = JSON.parse(read(project, "harness/config.json"));
    config.enforce = "block";
    write(project, "harness/config.json", `${JSON.stringify(config, null, 2)}\n`);
    assert.equal(kit(project, "update").code, 0);
    assert.equal(JSON.parse(read(project, "harness/config.json")).enforce, "block");
    assert.equal(lockOf(project).answers.harness, "block");
    kit(project, "update", "--harness", "warn");
    assert.equal(JSON.parse(read(project, "harness/config.json")).enforce, "warn");
  });
});

describe("every recorded answer", () => {
  const flags = [
    "--groups", "pull-request,scrum,harness,kit-updates,checks,worktrees,guards", "--yes", "--commands", "none",
    "--playwright", "--agents", "claude", "--harness", "block", "--no-harness-helpers", "--no-update-notice",
    "--no-checks", "--no-worktree-hook", "--no-guards", "--mcp", "claude",
  ];
  const expected = {
    agents: ["claude"],
    checks: false,
    commands: [],
    guards: false,
    harness: "block",
    harnessHelpers: false,
    mcp: ["claude"],
    playwright: true,
    updateNotice: false,
    worktreeHook: false,
  };

  it("is recorded at install and applied again by update", () => {
    const project = makeProject();
    const first = kit(project, "install", ...flags);
    assert.equal(first.code, 0, first.out);
    assert.deepEqual(lockOf(project).answers, expected);
    const second = kit(project, "update");
    assert.equal(second.code, 0, second.out);
    assert.doesNotMatch(second.out, /No recorded answer/);
    assert.deepEqual(lockOf(project).answers, expected);
    const settings = read(project, ".claude/settings.json");
    assert.match(settings, /harness\/gate\.mjs/);
    for (const declined of ["guards/guard.mjs", "checks/checks.mjs", "worktree-slot.mjs", "kit-update.mjs"]) {
      assert.ok(!settings.includes(declined), declined);
    }
    assert.ok(existsSync(path.join(project, ".mcp.json")));
  });

  it("brings back a recorded hook that was deleted from the settings", () => {
    const project = makeProject();
    install(project);
    rmSync(path.join(project, ".claude/settings.json"));
    assert.equal(kit(project, "doctor").code, 1);
    assert.equal(kit(project, "update").code, 0);
    assert.match(read(project, ".claude/settings.json"), /guard\.mjs/);
    assert.equal(kit(project, "doctor").code, 0);
  });
});

describe("update does less than the install where an answer is not recorded", () => {
  it("does not list suggested checks it will not write", () => {
    const project = makeProject();
    write(project, "package.json", JSON.stringify({ scripts: { test: "vitest run", lint: "eslint ." } }));
    const first = install(project);
    assert.match(first.out, /Checks found in the project/);
    const result = kit(project, "update");
    assert.equal(result.code, 0, result.out);
    assert.doesNotMatch(result.out, /Checks found in the project/);
    assert.match(kit(project, "update", "--suggest-checks").out, /Wrote them to docs\/skills-code-kit\/checks\/config\.json/);
  });

  it("does not set the output style again once the developer cleared it", () => {
    const project = makeProject();
    kit(project, "install", "--groups", "writing-style", "--yes");
    assert.match(read(project, ".claude/settings.json"), /Plain answers/);
    write(project, ".claude/settings.json", "{}\n");
    assert.equal(kit(project, "update").code, 0);
    assert.doesNotMatch(read(project, ".claude/settings.json"), /Plain answers/);
  });
});

describe("update and the detected project", () => {
  it("refreshes an unedited block and keeps an edited one", () => {
    const project = makeProject();
    write(project, "package.json", JSON.stringify({ dependencies: { next: "15" } }));
    install(project);
    write(project, "package.json", JSON.stringify({ dependencies: { next: "15", react: "19" } }));
    assert.equal(kit(project, "update").code, 0);
    assert.match(read(project, "AGENTS.md"), /\*\*React\*\*/);
    write(project, "AGENTS.md", read(project, "AGENTS.md").replace("**React** (framework)", "**React** (framework, my note)"));
    write(project, "package.json", JSON.stringify({ dependencies: { next: "15", react: "19", express: "5" } }));
    const result = kit(project, "update");
    assert.match(result.out, /was edited, so it was kept/);
    assert.match(read(project, "AGENTS.md"), /my note/);
  });
});

describe("update --dry-run", () => {
  it("lists what would change and writes nothing, and the real run writes what it listed", () => {
    const project = makeProject();
    install(project);
    makeStale(project, "checks/checks.mjs");
    edit(project, "guards/guard.mjs");
    const before = tree(project);
    const preview = kit(project, "update", "--dry-run");
    assert.equal(preview.code, 0, preview.out);
    assert.deepEqual(tree(project), before);
    assert.match(preview.out, /Would update:[\s\S]*docs\/skills-code-kit\/checks\/checks\.mjs/);
    assert.match(preview.out, /Would keep[\s\S]*docs\/skills-code-kit\/guards\/guard\.mjs/);
    assert.match(preview.out, /hooks and MCP registrations are not previewed/i);
    kit(project, "update");
    assert.notEqual(read(project, "checks/checks.mjs"), "// an older template\n");
    assert.equal(read(project, "guards/guard.mjs"), "// my own change\n");
  });

  it("lists an edited file as updated when --overwrite is given", () => {
    const project = makeProject();
    install(project);
    edit(project, "guards/guard.mjs");
    const preview = kit(project, "update", "--dry-run", "--overwrite");
    assert.match(preview.out, /Would update:[\s\S]*docs\/skills-code-kit\/guards\/guard\.mjs/);
    assert.equal(read(project, "guards/guard.mjs"), "// my own change\n");
  });

  it("is not a flag of install", () => {
    const project = makeProject();
    const result = install(project, "--dry-run");
    assert.equal(result.code, 2);
    assert.match(result.out, /--dry-run/);
  });
});

describe("a lock without every answer", () => {
  it("uses the defaults, names them, and records the answers afterwards", () => {
    const project = makeProject();
    install(project, "--no-guards");
    const lock = lockOf(project);
    delete lock.answers;
    saveLock(project, lock);
    const result = kit(project, "update");
    assert.equal(result.code, 0, result.out);
    assert.match(result.out, /No recorded answer for: .*guards.*mcp/);
    assert.equal(typeof lockOf(project).answers.guards, "boolean");
  });

  it("does not name a question the installed groups would not ask", () => {
    const project = makeProject();
    kit(project, "install", "--groups", "checks", "--yes", "--agents", "none");
    const lock = lockOf(project);
    delete lock.answers;
    saveLock(project, lock);
    const result = kit(project, "update");
    assert.match(result.out, /No recorded answer for: .*checks/);
    assert.doesNotMatch(result.out, /guards|worktreeHook|updateNotice|harness/);
  });

  it("ignores unknown keys, and treats a value of the wrong type as unrecorded, with a warning", () => {
    const project = makeProject();
    install(project);
    const lock = lockOf(project);
    lock.answers = { ...lock.answers, guards: "yes", futureOption: true };
    saveLock(project, lock);
    const result = kit(project, "update");
    assert.equal(result.code, 0, result.out);
    assert.match(result.out, /guards.*not a (true or false|boolean)|guards.*ignored/i);
    assert.equal(typeof lockOf(project).answers.guards, "boolean");
  });

  it("skips a group the running kit no longer ships, with a warning", () => {
    const project = makeProject();
    install(project);
    const lock = lockOf(project);
    lock.groups = [...lock.groups, "ghost"];
    saveLock(project, lock);
    const result = kit(project, "update");
    assert.equal(result.code, 0, result.out);
    assert.match(result.out, /ghost/);
  });
});

describe("update that cannot run", () => {
  it("exits 2 with no install", () => {
    const result = kit(makeProject(), "update");
    assert.equal(result.code, 2);
    assert.match(result.stderr, /no install found/i);
    assert.match(result.stderr, /npx skills-code-kit/);
  });

  it("exits 2 for a lock without groups, and says which command to use", () => {
    const project = makeProject();
    install(project);
    const lock = lockOf(project);
    delete lock.groups;
    saveLock(project, lock);
    const result = kit(project, "update");
    assert.equal(result.code, 2);
    assert.match(result.stderr, /groups/);
  });

  it("exits 2 for a lock from a newer kit, naming both versions", () => {
    const project = makeProject();
    install(project);
    const lock = lockOf(project);
    lock.version = "99.0.0";
    saveLock(project, lock);
    const result = kit(project, "update");
    assert.equal(result.code, 2);
    assert.match(result.stderr, /99\.0\.0/);
  });

  it("rejects --groups and sends the developer to install", () => {
    const project = makeProject();
    install(project);
    const result = kit(project, "update", "--groups", "dev");
    assert.equal(result.code, 2);
    assert.match(result.out, /install --groups/);
  });
});

// A kit older than 1.18.0 installed at the project root, with its records in
// .skills-code-kit/ and the design rules in docs/design/. Built here by moving
// a fresh install back to that layout.
function rootLayoutInstall() {
  const project = makeProject();
  kit(project, "install", "--groups", "checks,guards,design-rules", "--yes", "--agents", "none");
  const kitFolder = path.join(project, "docs/skills-code-kit");
  const lock = JSON.parse(readFileSync(path.join(kitFolder, "lock.json"), "utf8"));
  const old = (file) => file.replace(/^docs\/skills-code-kit\//, "").replace(/^docs\/design-system\//, "docs/design/");
  for (const file of Object.keys(lock.files)) {
    if (old(file) === file) continue;
    mkdirSync(path.dirname(path.join(project, old(file))), { recursive: true });
    renameSync(path.join(project, file), path.join(project, old(file)));
  }
  lock.files = Object.fromEntries(Object.entries(lock.files).map(([file, hash]) => [old(file), hash]));
  lock.hooks = lock.hooks.map((hook) => ({ ...hook, command: hook.command.replace("/docs/skills-code-kit/", "/") }));
  mkdirSync(path.join(project, ".skills-code-kit"));
  writeFileSync(path.join(project, ".skills-code-kit/lock.json"), JSON.stringify(lock));
  renameSync(path.join(kitFolder, "profile.json"), path.join(project, ".skills-code-kit/profile.json"));
  rmSync(path.join(project, "docs/skills-code-kit/lock.json"));
  const settings = path.join(project, ".claude/settings.json");
  writeFileSync(settings, readFileSync(settings, "utf8").replaceAll("/docs/skills-code-kit/", "/"));
  rmSync(kitFolder, { recursive: true });
  rmSync(path.join(project, "docs/design-system"), { recursive: true });
  return project;
}

describe("an install made before 1.18.0", () => {
  it("moves into docs/skills-code-kit/ and docs/design-system/, keeping edits and pointing the hooks at the new folder", () => {
    const project = rootLayoutInstall();
    writeFileSync(path.join(project, "guards/guard.mjs"), "// my own change\n");
    writeFileSync(path.join(project, "docs/design/BEHAVIOR.md"), "# Behavior\n");

    const preview = kit(project, "update", "--dry-run");
    assert.equal(preview.code, 0);
    assert.match(preview.out, /Would move \d+ file\(s\) into docs\/skills-code-kit/);
    assert.ok(existsSync(path.join(project, ".skills-code-kit/lock.json")), "the dry run moves nothing");

    const { code, out } = kit(project, "update");
    assert.equal(code, 0, out);
    assert.match(out, /Moved \d+ file\(s\) into docs\/skills-code-kit/);
    assert.match(out, /Skipped to protect your changes:\n\s+- docs\/skills-code-kit\/guards\/guard\.mjs/);
    for (const gone of [".skills-code-kit", "guards", "checks", "tools", "actions", "docs/design"]) {
      assert.equal(existsSync(path.join(project, gone)), false, `${gone} is still there`);
    }
    assert.equal(readFileSync(path.join(project, "docs/skills-code-kit/guards/guard.mjs"), "utf8"), "// my own change\n");
    assert.equal(readFileSync(path.join(project, "docs/design-system/BEHAVIOR.md"), "utf8"), "# Behavior\n");
    assert.ok(existsSync(path.join(project, "docs/design-system/RULES.md")));
    assert.ok(existsSync(path.join(project, "docs/skills-code-kit/profile.json")));

    const settings = readFileSync(path.join(project, ".claude/settings.json"), "utf8");
    const commands = settings.match(/CLAUDE_PROJECT_DIR\\"\/[^ "\\]+/g);
    assert.ok(commands.length > 0);
    assert.ok(commands.every((command) => command.includes("/docs/skills-code-kit/")), commands.join("\n"));
    assert.equal(new Set(commands).size, commands.length, "no hook was added twice");
    assert.ok(lockOf(project).hooks.every((hook) => hook.command.includes("/docs/skills-code-kit/")));
    assert.equal(kit(project, "verify").code, 1, "verify reports the kept edit");
  });

  it("asks for update before verify", () => {
    const { code, stderr } = kit(rootLayoutInstall(), "verify");
    assert.equal(code, 2);
    assert.match(stderr, /Run `npx skills-code-kit update` to move it into docs\/skills-code-kit\//);
  });
});
