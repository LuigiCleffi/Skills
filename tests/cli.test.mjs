import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { appendFileSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { after, describe, it } from "node:test";
import { cleanUp, makeProject, repoDirectory, kitPath } from "./helpers.mjs";

after(cleanUp);

const cli = path.join(repoDirectory, "dist/cli.js");

// Runs the installer with no terminal attached, as an agent or CI would.
function kit(project, ...args) {
  const result = spawnSync(process.execPath, [cli, ...args], { cwd: project, input: "", encoding: "utf8" });
  return { code: result.status, out: result.stdout + result.stderr };
}

const read = (project, file) => readFileSync(path.join(project, kitPath(file)), "utf8");

describe("commands", () => {
  it("prints help, the version, and the groups without installing", () => {
    const project = makeProject();
    const version = JSON.parse(read(repoDirectory, "package.json")).version;
    assert.match(kit(project, "--help").out, /Usage: npx skills-code-kit/);
    assert.equal(kit(project, "--version").out.trim(), version);
    assert.match(kit(project, "list").out, /^harness\s+.*also installs .*\bqa\b/m);
    assert.match(kit(project, "list").out, /^harness\s+.*also installs .*\bcontext-audit\b/m);
    assert.match(kit(project, "list").out, /^context-audit\s+docs\/skills-code-kit\/tools\/context-audit\.mjs/m);
    assert.equal(existsSync(path.join(project, "AGENTS.md")), false);
  });

  it("stops with exit 2 on an unknown command, group, or value", () => {
    const project = makeProject();
    assert.equal(kit(project, "instal").code, 2);
    assert.match(kit(project, "--groups", "nope").out, /Unknown group: nope/);
    assert.match(kit(project, "--groups", "dev", "--harness", "loud").out, /--harness takes/);
    assert.match(kit(project, "--groups", "dev", "--frobnicate").out, /Unknown option/);
  });

  it("stops instead of hanging when it must ask and there is no terminal", () => {
    const project = makeProject();
    const { code, out } = kit(project);
    assert.equal(code, 2);
    assert.match(out, /no terminal to ask in/);
    assert.match(kit(project, "--yes").out, /name the groups/);
    assert.match(kit(project, "--groups", "pull-request").out, /needs an answer \(--playwright or --no-playwright\)/);
  });
});

describe("install --yes", () => {
  it("installs the groups and what they require, with the default hooks", () => {
    const project = makeProject();
    const { code } = kit(project, "install", "--groups", "harness,guards", "--yes");
    assert.equal(code, 0);
    assert.ok(existsSync(path.join(project, kitPath("actions/qa.md"))), "harness requires qa");
    assert.ok(existsSync(path.join(project, kitPath("tools/context-audit.mjs"))), "harness requires context-audit");
    assert.ok(existsSync(path.join(project, kitPath("tools/context-audit.json"))));
    assert.match(read(project, "AGENTS.md"), /harness/i);
    assert.equal(JSON.parse(read(project, "harness/config.json")).enforce, "warn");
    const hooks = JSON.parse(read(project, ".claude/settings.json")).hooks.PreToolUse.map((entry) => entry.hooks[0].command);
    assert.deepEqual(hooks, [
      'node "$CLAUDE_PROJECT_DIR"/docs/skills-code-kit/harness/gate.mjs',
      'node "$CLAUDE_PROJECT_DIR"/docs/skills-code-kit/harness/gate.mjs issue',
      'node "$CLAUDE_PROJECT_DIR"/docs/skills-code-kit/guards/guard.mjs',
    ]);
  });

  it("takes each answer from its flag", () => {
    const project = makeProject();
    const { code } = kit(
      project, "install", "--groups", "harness,guards,scrum", "--harness", "block", "--no-guards",
      "--agents", "codex", "--mcp", "none", "--no-playwright", "--no-harness-helpers",
    );
    assert.equal(code, 0);
    assert.equal(JSON.parse(read(project, "harness/config.json")).enforce, "block");
    assert.equal(read(project, ".claude/settings.json").includes("guard.mjs"), false);
    assert.ok(existsSync(path.join(project, ".codex/agents")), "codex agents");
    assert.equal(existsSync(path.join(project, ".claude/agents")), false);
  });

  it("gives agents to the AI tools it finds, and keeps edited files unless told to overwrite", () => {
    const project = makeProject();
    mkdirSync(path.join(project, ".claude"));
    kit(project, "install", "--groups", "scrum", "--yes");
    assert.ok(existsSync(path.join(project, ".claude/agents/scrum-dev.md")));
    assert.equal(read(project, "CLAUDE.md"), "@AGENTS.md\n");

    appendFileSync(path.join(project, kitPath("scrum/handoff.md")), "\nlocal note\n");
    assert.match(kit(project, "install", "--groups", "scrum", "--yes").out, /Skipped to protect your changes:\n\s+- docs\/skills-code-kit\/scrum\/handoff.md/);
    assert.match(read(project, "scrum/handoff.md"), /local note/);
    assert.equal(kit(project, "verify").code, 1);

    kit(project, "install", "--groups", "scrum", "--yes", "--overwrite");
    assert.doesNotMatch(read(project, "scrum/handoff.md"), /local note/);
    assert.equal(kit(project, "verify").code, 0);
  });
});

describe("pipeline slash commands", () => {
  const commandsIn = (project, folder) => readdirSync(path.join(project, folder)).sort();

  it("adds one /kit-* command per installed stage for the tools found, each naming the next stage", () => {
    const project = makeProject();
    mkdirSync(path.join(project, ".claude"));
    assert.equal(kit(project, "install", "--groups", "product,bdd,dev", "--yes").code, 0);
    assert.deepEqual(commandsIn(project, ".claude/commands"), [
      "kit-build.md", "kit-next.md", "kit-plan.md", "kit-scenarios.md", "kit-spec.md",
    ]);
    const plan = read(project, ".claude/commands/kit-plan.md");
    assert.match(plan, /^description: ".+"$/m);
    assert.match(plan, /Follow `docs\/skills-code-kit\/ProductDefinition\/plan\.md` for: \$ARGUMENTS/);
    assert.match(plan, /- Next: `\/kit-spec`/);
    assert.match(read(project, ".claude/commands/kit-next.md"), /\| `\/kit-scenarios` \|/);
    assert.equal(existsSync(path.join(project, ".opencode")), false);
  });

  it("names the stage after an optional one, and adds /kit-run with the harness", () => {
    const project = makeProject();
    assert.equal(kit(project, "install", "--groups", "harness", "--commands", "opencode", "--yes").code, 0);
    assert.ok(commandsIn(project, ".opencode/commands").includes("kit-run.md"));
    const plan = read(project, ".opencode/commands/kit-plan.md");
    assert.match(plan, /- Next: `\/kit-research`.*when the domain/);
    assert.match(plan, /- If it does not apply, then: `\/kit-spec`/);
    assert.match(read(project, ".opencode/commands/kit-next.md"), /node docs\/skills-code-kit\/harness\/gate\.mjs status/);
  });

  it("ends /kit-uiux as a draft with open questions or as done, and only done moves on", () => {
    const project = makeProject();
    assert.equal(kit(project, "install", "--groups", "uiux,dev", "--commands", "claude", "--yes").code, 0);
    const uiux = read(project, ".claude/commands/kit-uiux.md");
    assert.match(uiux, /\*\*Draft, with open questions:\*\* it leaves UIUXDecisions\.md with Status: Draft/);
    assert.match(uiux, /one numbered block/);
    assert.match(uiux, /type `\/kit-uiux` again to finish/);
    assert.match(uiux, /\*\*Done:\*\* it leaves UIUXDecisions\.md with Status: Ready for Implementation and Open Questions: None/);
    assert.match(uiux, /^ {2}- Next: `\/kit-build`/m);
    assert.doesNotMatch(uiux, /This stage is done when it leaves UIUXDecisions\.md\. /);
    assert.match(read(project, ".claude/commands/kit-next.md"), /\| `\/kit-uiux` \|.*\| UIUXDecisions\.md with Status: Ready for Implementation/);
    assert.match(read(project, ".claude/commands/kit-build.md"), /This stage is done when it leaves code and tests/);
  });

  it("adds none when told, when no tool is found, or when no stage is installed", () => {
    const withClaude = makeProject();
    mkdirSync(path.join(withClaude, ".claude"));
    kit(withClaude, "install", "--groups", "dev", "--commands", "none", "--yes");
    assert.equal(existsSync(path.join(withClaude, ".claude/commands")), false);

    const bare = makeProject();
    assert.match(kit(bare, "install", "--groups", "dev", "--yes").out, /Pass --commands claude/);

    const noStage = makeProject();
    assert.doesNotMatch(kit(noStage, "install", "--groups", "guards", "--commands", "claude", "--yes").out, /\.claude\/commands/);
    assert.equal(existsSync(path.join(noStage, ".claude/commands")), false);
  });

  it("rejects an unknown tool", () => {
    assert.match(kit(makeProject(), "--groups", "dev", "--commands", "vim").out, /Unknown command tool: vim/);
  });
});

describe("rerunning with fewer groups", () => {
  const lockOf = (project) => JSON.parse(read(project, "docs/skills-code-kit/lock.json"));

  it("keeps the groups installed earlier in AGENTS.md and the lock", () => {
    const project = makeProject();
    kit(project, "install", "--groups", "guards,bdd", "--yes");
    assert.deepEqual(lockOf(project).groups, ["bdd", "guards"]);

    const { code, out } = kit(project, "install", "--groups", "dev", "--yes");
    assert.equal(code, 0);
    assert.match(out, /keeps the groups installed earlier: bdd, guards/);
    const agents = read(project, "AGENTS.md");
    for (const file of ["actions/dev.md", "actions/bdd.md", "guards/"]) assert.ok(agents.includes(file), file);
    assert.deepEqual(lockOf(project).groups, ["bdd", "dev", "guards"]);
    assert.equal(kit(project, "verify").code, 0);
  });

  it("works out the groups from a lock written before they were recorded", () => {
    const project = makeProject();
    kit(project, "install", "--groups", "bdd", "--yes");
    const lock = lockOf(project);
    delete lock.groups;
    writeFileSync(path.join(project, "docs/skills-code-kit/lock.json"), JSON.stringify(lock));

    assert.match(kit(project, "install", "--groups", "dev", "--yes").out, /keeps the groups installed earlier: bdd/);
    assert.ok(read(project, "AGENTS.md").includes("actions/bdd.md"));
    assert.deepEqual(lockOf(project).groups, ["bdd", "dev"]);
  });
});

describe("hooks for checks and worktrees", () => {
  it("adds the checks PreToolUse hook and the worktree SessionStart hook once", () => {
    const project = makeProject();
    kit(project, "install", "--groups", "checks,worktrees", "--yes");
    kit(project, "install", "--groups", "checks,worktrees", "--yes");
    const hooks = JSON.parse(read(project, ".claude/settings.json")).hooks;
    assert.deepEqual(hooks.PreToolUse, [
      { matcher: "Bash|mcp__.*create_pull_request", hooks: [{ type: "command", command: 'node "$CLAUDE_PROJECT_DIR"/docs/skills-code-kit/checks/checks.mjs hook' }] },
    ]);
    assert.equal(hooks.SessionStart.length, 1);
    assert.equal(hooks.SessionStart[0].matcher, undefined);
    assert.match(hooks.SessionStart[0].hooks[0].command, /worktree-slot\.mjs --hook$/);
    assert.match(read(project, "AGENTS.md"), /node docs\/skills-code-kit\/checks\/checks.mjs/);
  });

  it("leaves them out when told to", () => {
    const project = makeProject();
    kit(project, "install", "--groups", "checks,worktrees", "--yes", "--no-checks", "--no-worktree-hook");
    assert.equal(existsSync(path.join(project, ".claude/settings.json")), false);
  });
});

describe("explore and finish", () => {
  it("installs both workflows and lists them in AGENTS.md", () => {
    const project = makeProject();
    assert.equal(kit(project, "install", "--groups", "explore,finish", "--yes").code, 0);
    const agents = read(project, "AGENTS.md");
    assert.ok(agents.includes("actions/explore.md"));
    assert.ok(agents.includes("actions/finish.md"));
  });
});

describe("harness helpers", () => {
  it("adds the brief and issue hooks with the harness, and leaves them out when told to", () => {
    const project = makeProject();
    kit(project, "install", "--groups", "harness", "--yes", "--no-checks");
    const hooks = JSON.parse(read(project, ".claude/settings.json")).hooks;
    assert.equal(hooks.UserPromptSubmit[0].hooks[0].command, 'node "$CLAUDE_PROJECT_DIR"/docs/skills-code-kit/harness/gate.mjs brief');
    assert.ok(hooks.PreToolUse.some((entry) => entry.matcher === "mcp__.*__(save_issue|create_issue|update_issue)"));

    const without = makeProject();
    kit(without, "install", "--groups", "harness", "--yes", "--no-harness-helpers");
    assert.equal(JSON.parse(read(without, ".claude/settings.json")).hooks.UserPromptSubmit, undefined);
  });
});

describe("writing style", () => {
  it("installs the output style and turns it on, but keeps a style the project chose", () => {
    const project = makeProject();
    kit(project, "install", "--groups", "writing-style", "--yes");
    assert.match(read(project, ".claude/output-styles/plain-answers.md"), /^---\nname: Plain answers/);
    assert.equal(JSON.parse(read(project, ".claude/settings.json")).outputStyle, "Plain answers");

    const chosen = makeProject();
    mkdirSync(path.join(chosen, ".claude"));
    writeFileSync(path.join(chosen, ".claude/settings.json"), JSON.stringify({ outputStyle: "Explanatory" }));
    assert.match(kit(chosen, "install", "--groups", "writing-style", "--yes").out, /already uses the output style "Explanatory"/);
    assert.equal(JSON.parse(read(chosen, ".claude/settings.json")).outputStyle, "Explanatory");
  });
});
