#!/usr/bin/env node

import { checkbox, confirm, select } from "@inquirer/prompts";
import {
  access,
  copyFile,
  mkdir,
  readFile,
  readdir,
  writeFile,
} from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import {
  type AgentTool,
  agentTools,
  detectAgentTools,
  generateAgentFiles,
} from "./agents.js";
import { commandTools, detectCommandTools, generateCommandFiles } from "./commands.js";
import { classify, hashContent, hashFile, lockFile, rawHash, readLock, recordAnswers, recordHook, verifyProject, writeLock } from "./lock.js";
import { runAudit } from "./audit.js";
import { compareVersions, runKitHealth } from "./doctor.js";
import { checksUnconfigured } from "./checksConfig.js";
import { briefHookCommand, checksHookCommand, guardsHookCommand, harnessHookCommand, issueHookCommand, updateHookCommand, worktreeHookCommand } from "./hooks.js";
import { blockToWrite, detectProfileSafely, extractBlock, profileBlock, profileFile, profileJson, readStoredProfile, suggestChecks, type Profile, type SuggestedCheck } from "./profile.js";
import { detectLanguages, languagesSection, type DetectedLanguage } from "./languages.js";
import { installedPath, kitPath, withInstalledPaths } from "./paths.js";
import { hasRootLayout, moveRootLayout, planLayoutMove, type LayoutMove } from "./migrate.js";
import { detectMcpClients, mcpClients, registerMcpServer } from "./mcpConfig.js";

type Skill = {
  value: string;
  name: string;
  description: string;
  // Entry points listed in the generated AGENTS.md.
  files: string[];
  // Template directories installed in full, alongside the entry points.
  directories?: string[];
  // Other groups this one routes to; installed with it.
  requires?: string[];
};

const currentFile = fileURLToPath(import.meta.url);
const currentDirectory = path.dirname(currentFile);

// Compiled CLI is located in dist/cli.js.
// Templates are located in the package root's templates/ directory.
const packageDirectory = path.resolve(currentDirectory, "..");
const templateDirectory = path.join(packageDirectory, "templates");
const projectDirectory = process.cwd();

// Answers given on the command line. Each one replaces its question; with
// --yes, every question left takes its default, so agents and CI can install
// without a terminal.
type InstallOptions = {
  yes: boolean;
  groups?: string[];
  playwright?: boolean;
  agents?: string[];
  commands?: string[];
  harness?: "warn" | "block" | "none";
  guards?: boolean;
  checks?: boolean;
  suggestChecks?: boolean;
  worktreeHook?: boolean;
  harnessHelpers?: boolean;
  updateNotice?: boolean;
  mcp?: string[];
  overwrite: boolean;
  dryRun?: boolean;
};

let options: InstallOptions = { yes: false, overwrite: false };

// `update` repeats an install from the lock: the answers it recorded, never a question.
let updating = false;
// What this run resolved for each question, written to the lock at the end (ADR-0003).
const resolved: Record<string, unknown> = {};
// The answers that came from the lock rather than from a flag.
const fromLock = new Set<string>();
let harnessConfigExisted = false;

const usage = `Usage: npx skills-code-kit [command] [options]

Commands:
  install          Install instruction groups into this project (default)
  list             List the instruction groups and what each requires
  verify           Report installed files changed, deleted, or outdated since install
  audit            Report the project profile, which gates are on and configured, kit health, and startup context (--json for an agent)
  update           Apply this kit version to the installed groups with the answers recorded at install (--dry-run previews)
  doctor           Report kit health: lock, installed files, hooks, configuration files, version (--json for an agent)
  mcp              Serve the MCP server over stdio
  help             Show this help

Install options (each one answers its question; the rest are asked):
  --all                    Install every group
  --groups a,b             Install these groups (and the groups they require)
  --yes, -y                Do not ask: unanswered questions take their default
                           (Playwright only if configured, agents for the AI
                           tools found, harness hook "warn", harness helpers,
                           guards, checks and worktree hooks on,
                           no MCP server, never overwrite edited files)
  --playwright / --no-playwright
  --agents claude,opencode,codex   Scrum role agents for these tools ("none" for none)
  --commands claude,opencode       The /kit-* pipeline slash commands for these tools
                                   ("none" for none; default: the tools found)
  --harness warn|block|none        The harness gate hook in Claude Code
  --guards / --no-guards           The guards hook in Claude Code
  --harness-helpers / --no-harness-helpers
                                   Brief the agent on the run at each prompt, and check
                                   the format of issues it saves through a tracker's MCP
  --checks / --no-checks           The hook that refuses a pull request from an unchecked commit
  --suggest-checks / --no-suggest-checks
                                   Write the test, lint, and type-check commands found in the project
                                   to checks/config.json (under --yes they are printed, not written)
  --update-notice / --no-update-notice
                                   Say at session start when a newer kit is out
  --worktree-hook / --no-worktree-hook
                                   Assign the worktree slot when a Claude Code session starts
  --mcp claude,opencode,codex      Register the MCP server with these clients ("none" for none)
  --dry-run                        With update: list what would change and write nothing
  --overwrite              Overwrite files edited since install (default: keep them)

  --version, -v            Print the version

Example (no questions asked):
  npx skills-code-kit install --groups dev,review,tdd,harness --yes
`;

function list(value: string | undefined): string[] | undefined {
  if (value === undefined) return undefined;
  const items = value.split(",").map((item) => item.trim()).filter(Boolean);
  return items.length === 1 && items[0] === "none" ? [] : items;
}

function checkValues(flag: string, values: string[] | undefined, known: string[]): void {
  const unknown = (values ?? []).filter((value) => !known.includes(value));
  if (unknown.length > 0) {
    throw new UsageError(`Unknown ${flag}: ${unknown.join(", ")}. Choose from: ${known.join(", ")}.`);
  }
}

class UsageError extends Error {}

function parseInstallOptions(args: string[]): InstallOptions {
  const { values } = parseArgs({
    args,
    allowPositionals: false,
    options: {
      all: { type: "boolean" },
      groups: { type: "string" },
      yes: { type: "boolean", short: "y" },
      playwright: { type: "boolean" },
      "no-playwright": { type: "boolean" },
      agents: { type: "string" },
      commands: { type: "string" },
      harness: { type: "string" },
      guards: { type: "boolean" },
      "no-guards": { type: "boolean" },
      checks: { type: "boolean" },
      "no-checks": { type: "boolean" },
      "suggest-checks": { type: "boolean" },
      "no-suggest-checks": { type: "boolean" },
      "worktree-hook": { type: "boolean" },
      "harness-helpers": { type: "boolean" },
      "update-notice": { type: "boolean" },
      "no-update-notice": { type: "boolean" },
      "no-harness-helpers": { type: "boolean" },
      "no-worktree-hook": { type: "boolean" },
      mcp: { type: "string" },
      overwrite: { type: "boolean" },
      "dry-run": { type: "boolean" },
    },
  });

  if (values.all && values.groups) throw new UsageError("Use either --all or --groups, not both.");
  const groups = values.all ? skills.map((skill) => skill.value) : list(values.groups);
  checkValues("group", groups, skills.map((skill) => skill.value));
  if (groups && groups.length === 0) throw new UsageError("--groups needs at least one group.");

  const agents = list(values.agents);
  checkValues("agent tool", agents, agentTools.map((tool) => tool.value));
  const commands = list(values.commands);
  checkValues("command tool", commands, commandTools.map((tool) => tool.value));
  const mcp = list(values.mcp);
  checkValues("MCP client", mcp, mcpClients.map((client) => client.value));

  const harness = values.harness;
  if (harness !== undefined && !["warn", "block", "none"].includes(harness)) {
    throw new UsageError(`--harness takes warn, block, or none, not "${harness}".`);
  }

  const flag = (on?: boolean, off?: boolean) => (on ? true : off ? false : undefined);

  return {
    yes: values.yes ?? false,
    groups,
    playwright: flag(values.playwright, values["no-playwright"]),
    agents,
    commands,
    harness: harness as InstallOptions["harness"],
    guards: flag(values.guards, values["no-guards"]),
    checks: flag(values.checks, values["no-checks"]),
    suggestChecks: flag(values["suggest-checks"], values["no-suggest-checks"]),
    worktreeHook: flag(values["worktree-hook"], values["no-worktree-hook"]),
    harnessHelpers: flag(values["harness-helpers"], values["no-harness-helpers"]),
    updateNotice: flag(values["update-notice"], values["no-update-notice"]),
    mcp,
    overwrite: values.overwrite ?? false,
    dryRun: values["dry-run"] ?? false,
  };
}

// Returns the answer given on the command line, the default under --yes, or
// asks. Without a terminal and without --yes it stops instead of hanging.
async function answer<T>(
  flag: string,
  given: T | undefined,
  fallback: () => T | Promise<T>,
  ask: () => Promise<T>,
): Promise<T> {
  if (given !== undefined) return given;
  if (options.yes) return fallback();
  if (!process.stdin.isTTY) {
    throw new UsageError(
      `This needs an answer (${flag}) and there is no terminal to ask in. Pass ${flag}, or --yes to take the defaults.`,
    );
  }
  return ask();
}

const skills: Skill[] = [
  {
    value: "clean-code",
    name: "Clean Code standards",
    description: "Core principles, elegance, and code quality",
    files: ["CleanCode/README.md"],
    directories: ["CleanCode"],
  },
  {
    value: "dev",
    name: "Development workflow",
    description: "Guidelines for implementing features and fixing bugs, with a class and table preview the user approves before code",
    files: ["actions/dev.md", "actions/design-preview.md", "actions/design-preview/table-view.md"],
  },
  {
    value: "review",
    name: "Code review",
    description: "Review standards and quality checks",
    files: ["actions/review.md", "tools/review-context.mjs", "tools/rules-check.mjs", "tools/rules-check.json"],
  },
  {
    value: "code-review",
    name: "Standards and spec code review",
    description: "Two-axis review of a committed diff against repo standards, the knowledge base, and the spec",
    files: ["actions/code-review.md", "tools/review-context.mjs"],
  },
  {
    value: "adr",
    name: "Architecture decision records",
    description: "One ADR per architectural decision, plus the gate that routes each task to the ADRs that govern it",
    files: ["actions/adr.md"],
  },
  {
    value: "architecture",
    name: "Architecture with the engineer",
    description: "After a technology-agnostic plan and spec: suggests code and infrastructure architectures, then technologies, then walks the engineer through layout, communication, API style, components, debug mode, and conventions; the engineer decides, and each decision becomes an ADR",
    files: ["actions/architecture.md", "actions/architecture/non-technical.md"],
    requires: ["adr"],
  },
  {
    value: "knowledge",
    name: "Business knowledge base",
    description: "Glossary, one file per business rule, and research notes in docs/knowledge/, behind a gate every stage consults",
    files: ["actions/knowledge.md"],
  },
  {
    value: "research",
    name: "Domain research",
    description: "Cited online research into the domain's laws, standards, and practice before the spec, proposing rules for the user to confirm",
    files: ["actions/research.md"],
    requires: ["knowledge"],
  },
  {
    value: "harness",
    name: "Spec-driven harness",
    description: "Runs every stage in order with a run record in docs/harness/, and a gate that warns (or, if you choose, blocks) when code is edited before the pre-code stages are settled",
    files: ["actions/harness.md", "actions/harness/configuration.md", "harness/gate.mjs", "harness/config.json"],
    requires: ["product", "research", "knowledge", "adr", "architecture", "dev", "tdd", "review", "qa", "context-audit"],
  },
  {
    value: "qa",
    name: "QA that runs and proves",
    description: "One scenario per acceptance criterion and per applicable edge-case row, each run for real with evidence, in a report in docs/qa/reports/",
    files: ["actions/qa.md", "actions/test-guide.md", "docs/qa/edge-cases.md"],
  },
  {
    value: "worktrees",
    name: "Worktree slots for parallel sessions",
    description: "Gives each git worktree its own ports and database name, so several agent sessions can run the app at once",
    files: ["tools/worktree-slot.mjs", "tools/worktree.json"],
  },
  {
    value: "help",
    name: "Help for anyone working here",
    description: "start-here (a first session: the doctor, five plain lines, the first request), diagnose (probe, known causes, fix, a plain explanation), undo (one recoverable step back, shown), and tools/doctor.mjs, a read-only check of the machine",
    files: ["actions/start-here.md", "actions/diagnose.md", "actions/undo.md", "tools/doctor.mjs", "tools/doctor.json"],
  },
  {
    value: "kit-updates",
    name: "Kit update notice",
    description: "At the start of a Claude Code session, says when a newer skills-code-kit is out than the one installed, with the command that updates the same groups; never downloads anything",
    files: ["tools/kit-update.mjs"],
  },
  {
    value: "cycle-metrics",
    name: "Cycle metrics",
    description: "docs/skills-code-kit/tools/cycle-metrics.mjs: the numbers of a sprint or any window from git and GitHub (merged pull requests, time to merge and to a first look, reviewless merges, size, CI failures, reverts, releases, escaped defects), each next to the previous window, with fixed definitions",
    files: ["tools/cycle-metrics.mjs"],
  },
  {
    value: "context-audit",
    name: "Context audit",
    description: "docs/skills-code-kit/tools/context-audit.mjs: what Claude Code, Codex, and OpenCode each load from the project before the first prompt (instruction files and imports, skill and agent descriptions, MCP servers and hooks named), largest first, against a token budget CI can enforce",
    files: ["tools/context-audit.mjs", "tools/context-audit.json"],
  },
  {
    value: "design-rules",
    name: "Interface rules with IDs",
    description: "docs/design-system/RULES.md: the product's interface rules with stable IDs (laws, components, tokens, motion, data, writing, permissions, accessibility, verification) and the defects that must not come back, routed by what is being built",
    files: ["actions/design-rules.md", "docs/design-system/RULES.md", "tools/palette-check.mjs", "tools/palette.json"],
  },
  {
    value: "writing-style",
    name: "Plain answers writing style",
    description: "A Claude Code output style: answer first, behavior instead of internals, numbers instead of adjectives, what is not done stated plainly, size that follows the stakes",
    files: [".claude/output-styles/plain-answers.md"],
  },
  {
    value: "ui-review",
    name: "UI review gate",
    description: "Every screen a change touches, seen in each state (full, empty, loading, error, no permission), at four widths, after a reload, with an accessibility scan and no hard-coded design values",
    files: ["actions/ui-review.md"],
  },
  {
    value: "pr-review",
    name: "Pull request review assistant",
    description: "Helps a person review someone else's pull request: a three-line summary, what no check covered, each decision walked through, and a drafted review published only on their OK",
    files: ["actions/pr-review.md"],
  },
  {
    value: "rebase",
    name: "Rebase a pull request",
    description: "From a pull request link on GitHub, GitLab, Azure DevOps, Bitbucket, or Gitea, brings its branch up to date with the target, resolves each conflict keeping both sides' intent, runs the checks, and pushes with a lease only on your OK",
    files: ["actions/rebase.md", "tools/pr-link.mjs"],
  },
  {
    value: "explore",
    name: "Explore an idea",
    description: "Think an idea through before any plan: the real problem, an honest objection, two or three options with their cost, and a decision to go ahead, wait, or drop it",
    files: ["actions/explore.md"],
  },
  {
    value: "finish",
    name: "Finish after the merge",
    description: "After a merge: prove it landed, close the harness run, remove the worktree and merged branches, keep the lessons, and suggest a tag",
    files: ["actions/finish.md"],
  },
  {
    value: "checks",
    name: "Checks before a pull request",
    description: "Runs the checks a commit's diff reaches and stamps the commit; a Claude Code hook refuses to open a pull request from a commit with no stamp",
    files: ["checks/checks.mjs", "checks/config.json", "tools/mermaid-check.mjs", "tools/rulers.mjs", "tools/rulers.json"],
  },
  {
    value: "guards",
    name: "Guards against irreversible damage",
    description: "A Claude Code hook that refuses reading or leaking secrets, writing protected files such as migrations, destructive shell commands, and commits to protected branches",
    files: ["guards/guard.mjs", "guards/config.json"],
  },
  {
    value: "tdd",
    name: "Test-driven development",
    description: "Testing workflow and the TDD test pattern library",
    files: ["actions/tdd.md", "TDD/README.md", "docs/qa/edge-cases.md"],
    directories: ["TDD"],
  },
  {
    value: "ddd",
    name: "Domain-driven design",
    description: "Domain modeling, ubiquitous language, and the DDD pattern library",
    files: ["actions/ddd.md", "DDD/README.md"],
    directories: ["DDD"],
  },
  {
    value: "bdd",
    name: "Behavior-driven development",
    description: "Examples, executable Gherkin scenarios, and the BDD pattern library",
    files: ["actions/bdd.md", "BDD/README.md", "docs/qa/edge-cases.md"],
    directories: ["BDD"],
  },
  {
    value: "javascript",
    name: "JavaScript",
    description: "Idiomatic JavaScript for dev, tdd, bdd, and review: language, browser, and Node.js",
    files: ["JavaScript/README.md"],
    directories: ["JavaScript"],
  },
  {
    value: "modern-web",
    name: "Modern web platform",
    description: "Native HTML, CSS, and browser APIs before JavaScript and libraries: dialogs and popovers, forms, layout, motion, performance, accessibility, security, Baseline support policy, and a legacy-pattern catalog",
    files: ["ModernWeb/README.md"],
    directories: ["ModernWeb"],
  },
  {
    value: "security",
    name: "Security engineering",
    description: "Threat models, protocols, cryptography, access control, usability, economics, side channels, network and phone attacks, privacy, and assurance, from Ross Anderson's Security Engineering",
    files: ["Security/README.md"],
    directories: ["Security"],
  },
  {
    value: "llm",
    name: "LLMs and machine learning systems",
    description: "Foundation-model apps, prompts, RAG, agents, evaluation, fine-tuning, LLM internals, and production ML systems",
    files: ["LLM/README.md"],
    directories: ["LLM"],
  },
  {
    value: "dba",
    name: "Databases (DBA): Oracle and PostgreSQL",
    description: "SQL, schema design, security, tuning, and administration per engine",
    files: ["DBA/README.md"],
    directories: ["DBA"],
  },
  {
    value: "data-systems",
    name: "Data-intensive systems",
    description: "Data models, storage, replication, partitioning, transactions, batch and stream processing",
    files: ["DataSystems/README.md"],
    directories: ["DataSystems"],
  },
  {
    value: "devops",
    name: "DevOps and cloud infrastructure",
    description: "Delivery practices, IaC, CI/CD, monitoring, and AWS or Azure per platform",
    files: ["DevOps/README.md"],
    directories: ["DevOps"],
  },
  {
    value: "marketing",
    name: "Marketing and product strategy",
    description: "Strategy review of specs, plus the strategy, positioning, marketing, and persuasion library",
    files: ["actions/strategy.md", "actions/strategy/marketing-tool.md", "Marketing/README.md"],
    directories: ["Marketing"],
  },
  {
    value: "product",
    name: "Product definition",
    description: "Planning and specification templates",
    files: [
      "ProductDefinition/plan.md",
      "ProductDefinition/specs/spec-definition.md",
      "ProductDefinition/specs/spec-checklist.md",
    ],
  },
  {
    value: "uiux",
    name: "UI/UX decisions",
    description: "Design handoff between specs and dev, plus the UI/UX skill library",
    files: ["actions/uiux.md", "actions/uiux/behavior-preview.md", "actions/uiux/component-states.md", "actions/uiux/app-standards.md", "actions/uiux/design-system.md", "UIUX/README.md"],
    directories: ["UIUX"],
  },
  {
    value: "pull-request",
    name: "Pull requests",
    description: "Open a pull request a person reviews in minutes: the template (what changed, why, human test steps, before and after screenshots), a QA script comment, CI watched until green, and review comments triaged",
    files: ["actions/pr.md", ".github/pull_request_template.md"],
  },
  {
    value: "scrum",
    name: "Scrum team of role agents",
    description: "PO, PM, Tech Lead, Dev, DBA, and DevOps roles, the ceremonies, and a board in docs/scrum/",
    files: ["scrum/README.md"],
    directories: ["scrum"],
    requires: [
      "product",
      "adr",
      "architecture",
      "ddd",
      "bdd",
      "uiux",
      "dev",
      "tdd",
      "review",
      "code-review",
      "pull-request",
    ],
  },
];

const playwrightConfigs = [
  "playwright.config.ts",
  "playwright.config.js",
  "playwright.config.mjs",
  "playwright.config.cjs",
];

// Delivery stages in the order an agent should follow them.
const workflowStages: { skill: string; step: string }[] = [
  { skill: "product", step: "`ProductDefinition/plan.md` — the product plan" },
  {
    skill: "research",
    step: "`actions/research.md` — cited domain research, when the domain is unfamiliar, regulated, or rule-heavy",
  },
  {
    skill: "product",
    step: "`ProductDefinition/specs/spec-definition.md`, then `ProductDefinition/specs/spec-checklist.md`",
  },
  {
    skill: "marketing",
    step: "`actions/strategy.md` — strategy review against the marketing knowledge base, when the change is customer-facing or the product is a marketing tool",
  },
  {
    skill: "architecture",
    step: "`actions/architecture.md` — once the plan and spec are settled: suggest code and infrastructure architectures, then technologies, then settle the engineering conventions with the engineer, who decides each choice",
  },
  {
    skill: "ddd",
    step: "`actions/ddd.md` — domain model and ubiquitous language, when the change touches domain concepts or rules",
  },
  {
    skill: "bdd",
    step: "`actions/bdd.md` — concrete examples and executable scenarios for the agreed behavior",
  },
  {
    skill: "uiux",
    step: "`actions/uiux.md` — UI/UX decisions, when the change has a user-facing surface",
  },
  {
    skill: "knowledge",
    step: "`actions/knowledge.md` — pass the knowledge gate before specifying, modeling, implementing, or reviewing, and capture every business rule learned",
  },
  {
    skill: "adr",
    step: "`actions/adr.md` — pass the ADR gate before designing or implementing, and record every architectural decision as an ADR",
  },
  { skill: "dev", step: "`actions/dev.md` — implementation, in TDD or direct mode" },
  { skill: "tdd", step: "`actions/tdd.md` — tests first, before each production change" },
  { skill: "review", step: "`actions/review.md` — incremental and final review" },
  {
    skill: "qa",
    step: "`actions/qa.md` — run every acceptance criterion and applicable edge case for real, with evidence",
  },
  {
    skill: "code-review",
    step: "`actions/code-review.md` — standards and spec review of the committed diff, from a fresh session",
  },
];

async function exists(filePath: string): Promise<boolean> {
  try {
    await access(filePath);
    return true;
  } catch {
    return false;
  }
}

async function listTemplateFiles(directory: string): Promise<string[]> {
  const entries = await readdir(path.join(templateDirectory, directory), {
    withFileTypes: true,
  });

  const nestedFiles = await Promise.all(
    entries.map((entry) => {
      const relativePath = path.posix.join(directory, entry.name);

      return entry.isDirectory()
        ? listTemplateFiles(relativePath)
        : [relativePath];
    }),
  );

  return nestedFiles.flat().sort();
}

// Adds every group a selected group requires, keeping the catalog order.
function withRequiredSkills(selected: Skill[]): Skill[] {
  const values = new Set(selected.map((skill) => skill.value));
  const added: Skill[] = [];

  for (const skill of selected) {
    for (const required of skill.requires ?? []) {
      if (values.has(required)) continue;

      const requiredSkill = skills.find((candidate) => candidate.value === required);
      if (!requiredSkill) {
        throw new Error(`"${skill.value}" requires unknown group "${required}"`);
      }

      values.add(required);
      added.push(requiredSkill);
    }
  }

  for (const skill of added) {
    console.log(`  + ${skill.name} (required by the groups you selected)`);
  }

  return skills.filter((skill) => values.has(skill.value));
}

async function listSkillFiles(skill: Skill): Promise<string[]> {
  const directoryFiles = await Promise.all(
    (skill.directories ?? []).map(listTemplateFiles),
  );

  return [...skill.files, ...directoryFiles.flat()];
}

// With the Scrum team installed, its ceremonies decide when each workflow
// runs, so AGENTS.md points to them instead of listing the stage order.
function generateWorkflowSection(
  selectedValues: string[],
  stages: string[],
): string {
  if (selectedValues.includes("scrum")) {
    return `## Scrum Team

For a product request or a feature, work as the Scrum team in
\`scrum/README.md\`: read the board in \`docs/scrum/\`, run the ceremony it
calls for, and play one role at a time. The ceremonies decide when each
installed workflow runs, and the user approves the backlog and Sprint
Goal, new ADRs, the Sprint Review, and every commit or merge. End every
turn that returns to the user with the cycle handoff in
\`scrum/handoff.md\`. For a question or a small fix with no product
decision, use the workflows directly.

`;
  }

  if (stages.length <= 1) return "";

  return `## Workflow Order

Follow the installed stages in this order, then apply any other installed
instructions where the task needs them:

${stages.join("\n")}

`;
}

// The screenshot rule depends on whether the user opted into Playwright.
function generatePullRequestSection(usesPlaywright: boolean): string {
  const screenshots = usesPlaywright
    ? `This project uses Playwright for the browser. Map each "How to test it?"
step to a step of a Playwright test that opens the application, run it on
the base branch for "How it was" and on this branch for "How it is", and
put one screenshot per step in each table. If no Playwright config is in
the project yet, ask the user to approve setting it up
(\`npm init playwright@latest\`) before opening the pull request.`
    : `The user chose not to use Playwright. Do not install it. Take the "How it
was" and "How it is" screenshots only if your own tools can open the
application in a browser and capture it; otherwise delete those two
sections and say so in the pull request.`;

  return `## Pull Requests

Write every pull request description from
\`.github/pull_request_template.md\`. List the "How to test it?" steps as a
person would do them in the browser.

${screenshots}

`;
}

function generateAgentsMd(
  selectedSkills: Skill[],
  usesPlaywright: boolean,
  languages: DetectedLanguage[],
  profile: string,
): string {
  const sections = selectedSkills.map((skill) => {
    const links = skill.files
      .map((file) => `- \`${file}\``)
      .join("\n");

    return `### ${skill.name}\n\n${links}`;
  });

  const selectedValues = selectedSkills.map((skill) => skill.value);
  const stages = workflowStages
    .filter((stage) => selectedValues.includes(stage.skill))
    .map((stage, index) => `${index + 1}. ${stage.step}`);

  const workflowSection = generateWorkflowSection(selectedValues, stages);

  const adrSection = selectedValues.includes("adr")
    ? `## Architecture Decisions

Before designing or implementing anything, open the ADR gate,
\`docs/adr/README.md\`. State what the task is about to decide or touch,
then read only the ADRs the gate routes that to. Accepted ADRs are
binding. Every new architectural decision gets its own ADR and a gate
entry, following \`actions/adr.md\`.

`
    : "";

  const worktreeSection = selectedValues.includes("worktrees")
    ? `## Parallel Sessions

When you work in a git worktree, run \`node tools/worktree-slot.mjs\` before
starting the app. It gives the worktree its own slot and writes its ports
and database name to \`.worktree-slot.env\`; use those values instead of
the defaults, so sessions in other worktrees keep running. Create the
database it names with the project's own tool.

`
    : "";

  const pullRequestSection = (selectedValues.includes("pull-request")
    ? generatePullRequestSection(usesPlaywright)
    : "") + (selectedValues.includes("checks")
    ? `## Checks Before a Pull Request

Before opening a pull request, commit the work and run
\`node checks/checks.mjs\`. It runs the checks the diff reaches, listed in
\`checks/config.json\`, and stamps the commit when they pass; opening a pull
request from a commit with no stamp is refused. Fix what fails and run it
again. If the checks do not apply, \`node checks/checks.mjs --waive
"<reason>"\` and repeat the reason in the pull request body.

`
    : "");

  const knowledgeSection = selectedValues.includes("knowledge")
    ? `## Business Knowledge

Before specifying, modeling, implementing, or reviewing behavior, open the
knowledge gate, \`docs/knowledge/README.md\`. State the business subject of
the task, then read only the rules and research notes the gate routes it
to, and the glossary terms it uses. Confirmed rules are binding. Capture
every rule, term, and domain fact learned, following
\`actions/knowledge.md\`.

`
    : "";

  const harnessSection = selectedValues.includes("harness")
    ? `## Harness

For any change to production code or tests, follow \`actions/harness.md\`:
classify the request (feature, fix, or chore), declare the triggers it
hits (schema, permission, public contract, concurrency, new entity, cross
module), open a run in \`docs/harness/\`, and settle every pre-code stage of
its mode before writing code. \`harness/gate.mjs\` checks edits to guarded
paths against the run, warning (or blocking, when \`harness/config.json\`
says so) until it is ready; \`node harness/gate.mjs status\` shows what is
pending. Never edit \`docs/harness/active.json\` to get past the gate.

`
    : "";

  const sessionsSection = `## Sessions and Context

Only the person can type these commands. Suggest the right one, in the tool
they use, at the moment it helps, in one line with the command ready to type:

| Moment | Claude Code | Codex | OpenCode |
|---|---|---|---|
| A new request unrelated to the work in this conversation | \`/clear\` | \`/new\` (\`/clear\` also clears the screen) | \`/new\` (Ctrl+X N) |
| The middle of a long task, with the context filling up | \`/compact <what to keep>\` | \`/compact\` | \`/compact\` (Ctrl+X C) |

- A follow-up, a correction, or the next step of the current task is not a
  new request: it depends on what this conversation knows, so it stays.
- Before suggesting either, save the work where a fresh context finds it:
  changes in the working tree or committed, decisions in their records (the
  spec, the tasks or run record, the board). A cleared conversation is gone.
- With Claude Code, write the focus for them:
  \`/compact keep the API changes and the open refund question\`.
  Codex and OpenCode take no focus text, so first write a short status (done,
  next, open questions) in the task's record or your reply; the summary keeps it.
- Never stop the work to wait for the command.

`;

  const reviewInstalled = selectedValues.some((value) => value === "review" || value === "code-review");
  const rulesSection = `## Project Rules

Each rule this project enforces lives once, as a row below (or in the
\`AGENTS.md\` of the folder it applies to). Docs explain a rule by linking
to its ID; they never restate it, because a rule written in two places
drifts. Add a row when a review catches the same mistake twice.

| ID | Rule | Applies to | Enforced by | Checkable | Why |
|---|---|---|---|---|---|

- **ID:** a prefix for the folder's level (\`ROOT\`, \`API\`, \`WEB\`) and two digits.
- **Applies to:** globs relative to this file's folder; empty means the whole folder.
- **Enforced by:** \`lint\`, \`test\`, \`hook\`, \`check\`, \`ci\`, or \`review\`. A machine-enforced rule is not reviewed by hand.
- **Checkable:** yes, partial, or no. A "yes" enforced by review is a candidate for a lint rule or test.
- **Why:** one line, or a link to the doc that explains it.
${reviewInstalled ? "\nReviews run \`node tools/review-context.mjs\` to get the rules a diff reaches and cite them by ID, and \`node tools/rules-check.mjs\` keeps these tables consistent.\n" : ""}
### Where a rule goes

| What you learned | Where it goes |
|---|---|
| Something an agent finds in the code in under a minute | Nowhere: do not write it down |
| Something a machine can check | A lint rule, test, or check; then delete the prose |
| A procedure with steps | A workflow (\`actions/\`), not a rule |
| An invariant someone could break by accident | One row above, phrased as what never or always happens |

A rule enters when a review explains the same thing twice. It is narrowed or removed after two false alarms. It becomes a check as soon as one is possible.

## Exceptions

Where a rule above knowingly does not apply. Each entry names the rule ID, the place, and why.

- **Allowed here:** (none yet)
- **Legacy tolerated:** (none yet; this list only shrinks)
`;

  return `# AGENTS.md

## Purpose

This file is the entry point for AI coding agents working in this
repository.

Before starting a task, read the applicable instruction files below.
Use them to guide implementation, code reviews, testing, and planning.

## Installed Instructions

${sections.join("\n\n")}

${languagesSection(languages)}${profile}${workflowSection}${harnessSection}${knowledgeSection}${adrSection}${pullRequestSection}${worktreeSection}${sessionsSection}${rulesSection}## Working Rules

1. Understand the existing codebase and architecture before making changes.
2. Read the relevant instruction files before starting a task.
3. Follow existing project conventions unless there is a clear reason to
   improve them.
4. Keep changes focused, cohesive, and as simple as possible.
5. Prioritize correctness, security, performance, and maintainability.
6. Avoid duplicated logic, unnecessary complexity, and speculative
   abstractions.
7. Add or update tests when appropriate.
8. Run relevant tests, type checks, and linting when available.
9. Never claim that a test or check passed unless it was actually run.
10. Explain what changed, what was verified, and what remains unresolved.

## Handling Conflicts

Follow system and developer instructions first, then applicable project
instructions. When instructions conflict, follow the higher-priority
instruction and preserve the project's established conventions where
possible.

## Completion Standard

A task is complete when the requested outcome is implemented, relevant
checks have been performed where possible, and any remaining limitations
are clearly communicated.
`;
}

let templateFileSet: Promise<ReadonlySet<string>> | undefined;

function allTemplateFiles(): Promise<ReadonlySet<string>> {
  templateFileSet ??= listTemplateFiles(".").then((files) => new Set(files));
  return templateFileSet;
}

// The text an agent reads, with each template path rewritten to the path the
// file is installed at.
async function withKitPaths(text: string): Promise<string> {
  return withInstalledPaths(text, await allTemplateFiles());
}

// The bytes a template file is installed with, or null when there is none.
async function installedTemplate(templateFile: string): Promise<Buffer | null> {
  const source = path.join(templateDirectory, templateFile);
  if (!(await exists(source))) return null;
  const content = await readFile(source);
  return templateFile.endsWith(".md") ? Buffer.from(await withKitPaths(content.toString("utf8")), "utf8") : content;
}

// The installed path of every template file, mapped back to its template.
async function templateSources(): Promise<Map<string, string>> {
  return new Map([...(await allTemplateFiles())].map((file) => [installedPath(file), file]));
}

async function readIncoming(
  file: string,
  generatedFiles: Map<string, string>,
): Promise<Buffer> {
  const generatedContent = generatedFiles.get(file);
  if (generatedContent !== undefined) return Buffer.from(await withKitPaths(generatedContent), "utf8");

  const templateFile = (await templateSources()).get(file);
  const content = templateFile ? await installedTemplate(templateFile) : null;
  if (!content) {
    throw new Error(`Template not found for ${file}\nExpected location: ${path.join(templateDirectory, templateFile ?? file)}`);
  }
  return content;
}

function printList(title: string, files: string[], mark: string): void {
  if (files.length === 0) return;
  console.log(`\n${title}`);
  for (const file of files) console.log(`  ${mark} ${file}`);
}

type FileOutcome = "install" | "update" | "keep" | "current";
type InstallResult = { installed: string[]; updated: string[]; upToDate: string[]; skipped: string[] };

// What happens to one file. The lock ignores the detected-project block, so a
// file can be "same" while its block differs: the generated content already
// holds the block to keep (an edited one) or the fresh one, so a difference
// there is a block to refresh.
async function outcomeOf(
  file: string,
  state: ReturnType<typeof classify>,
  content: Buffer,
  overwriteAll: boolean,
): Promise<FileOutcome> {
  const differsInBlock =
    state === "same" && rawHash(content) !== rawHash(await readFile(path.join(projectDirectory, file)));
  if (state === "same" && !differsInBlock) return "current";
  if (state === "modified" && !overwriteAll) return "keep";
  return state === "new" ? "install" : "update";
}

// `update --dry-run`: says what would happen to each file, and writes nothing.
async function previewFiles(
  filesToInstall: string[],
  incoming: Map<string, Buffer>,
  states: Map<string, ReturnType<typeof classify>>,
): Promise<InstallResult> {
  const result: InstallResult = { installed: [], updated: [], upToDate: [], skipped: [] };
  for (const file of filesToInstall) {
    const outcome = await outcomeOf(file, states.get(file)!, incoming.get(file)!, options.overwrite);
    result[{ install: "installed", update: "updated", keep: "skipped", current: "upToDate" }[outcome] as keyof InstallResult].push(file);
  }
  console.log("\nDry run: nothing was written.");
  printList("Would install:", result.installed, "✓");
  printList("Would update:", result.updated, "↻");
  printList("Would keep (edited since install; --overwrite replaces them):", result.skipped, "-");
  console.log(`\n${result.upToDate.length} file(s) already up to date.`);
  console.log("Hooks and MCP registrations are not previewed.\n");
  return result;
}

// Installs the files, using the lock to tell an untouched earlier install
// (updated without asking) from a file someone edited (asked about).
async function installFiles(
  filesToInstall: string[],
  generatedFiles: Map<string, string>,
  groups: string[],
): Promise<InstallResult> {
  const lock = await readLock(projectDirectory);
  const incoming = new Map<string, Buffer>();
  const states = new Map<string, ReturnType<typeof classify>>();

  for (const file of filesToInstall) {
    const content = await readIncoming(file, generatedFiles);
    incoming.set(file, content);
    states.set(
      file,
      classify(await hashFile(path.join(projectDirectory, file)), lock?.files[file], hashContent(content)),
    );
  }

  if (options.dryRun) return previewFiles(filesToInstall, incoming, states);

  const conflicts = filesToInstall.filter((file) => states.get(file) === "modified");
  let overwriteAll = false;

  if (conflicts.length > 0) {
    console.log(
      lock
        ? "\nThese files changed since they were installed:\n"
        : "\nExisting files were found:\n",
    );

    for (const file of conflicts) {
      console.log(`  - ${file}`);
    }

    console.log(
      "\nOverwriting these files may replace existing project instructions.",
    );

    overwriteAll = await answer("--overwrite", options.overwrite ? true : undefined, () => false, () => confirm({
      message: "Overwrite all existing files listed above?",
      default: false,
    }));
  }

  const installed: string[] = [];
  const updated: string[] = [];
  const upToDate: string[] = [];
  const skipped: string[] = [];
  const lockedFiles: Record<string, string> = { ...(lock?.files ?? {}) };

  for (const file of filesToInstall) {
    const content = incoming.get(file) as Buffer;
    const outcome = await outcomeOf(file, states.get(file)!, content, overwriteAll);

    if (outcome === "current") {
      upToDate.push(file);
      lockedFiles[file] = hashContent(content);
      continue;
    }
    if (outcome === "keep") {
      skipped.push(file);
      continue;
    }

    const destination = path.join(projectDirectory, file);
    await mkdir(path.dirname(destination), { recursive: true });
    await writeFile(destination, content);
    lockedFiles[file] = hashContent(content);
    (outcome === "install" ? installed : updated).push(file);
  }

  const version = await packageVersion();
  await writeLock(projectDirectory, { version, groups, hooks: lock ? lock.hooks : [], answers: lock?.answers, files: lockedFiles });

  console.log(updating ? "\nUpdate finished." : "\nInstallation finished.");
  printList("Installed files:", installed, "✓");
  printList("Updated (unchanged since the last install, or overwritten as you chose):", updated, "↻");
  if (upToDate.length > 0) console.log(`\n${upToDate.length} file(s) already up to date.`);

  if (skipped.length > 0) {
    printList("Skipped to protect your changes:", skipped, "-");
    console.log(
      updating
        ? "\nRun `npx skills-code-kit update --overwrite` to replace them with the kit's versions."
        : "\nReview these files and merge the instructions manually if needed.",
    );
  }

  if (updating && installed.length + updated.length + skipped.length === 0) {
    console.log(lock?.version === version ? "\nEverything is up to date." : "\nNo file needed to change.");
  }

  console.log(
    `\nRecorded what was installed in ${lockFile}. Run \`npx skills-code-kit verify\` to see what changed since.`,
  );
  console.log("\nHappy coding!\n");
  return { installed, updated, upToDate, skipped };
}

async function main(): Promise<InstallResult | null> {
  console.log("\n🧹 Clean Code Installer\n");

  console.log(`Target project: ${projectDirectory}\n`);
  reportLayoutMove(await moveRootLayout(projectDirectory), "Moved");

  if (options.groups) {
    const selectedSkills = withRequiredSkills(skills.filter((skill) => options.groups?.includes(skill.value)));
    return installSkills(selectedSkills);
  }

  if (options.yes) {
    throw new UsageError("With --yes, name the groups: --all or --groups a,b (see `npx skills-code-kit list`).");
  }

  const mode = await answer<string>("--all or --groups", undefined, () => "all", () => select({
    message: "What would you like to install?",
    choices: [
      {
        name: "Install everything",
        value: "all",
        description: "Install all instruction groups and templates",
      },
      {
        name: "Choose individual instruction groups",
        value: "selected",
        description: "Select only the instructions you need",
      },
    ],
  }));

  let selectedSkills: Skill[];

  if (mode === "all") {
    selectedSkills = skills;
  } else {
    const selectedValues = await checkbox({
      message: "Select the instruction groups to install:",
      choices: skills.map((skill) => ({
        name: skill.name,
        value: skill.value,
        description: skill.description,
      })),
      required: true,
    });

    selectedSkills = withRequiredSkills(
      skills.filter((skill) => selectedValues.includes(skill.value)),
    );
  }

  return installSkills(selectedSkills);
}

// The groups an earlier install put in this project: from the lock, or, for
// a lock written before groups were recorded, every group whose entry points
// are all in it.
async function installedGroups(): Promise<string[]> {
  const lock = await readLock(projectDirectory);
  if (!lock) return [];
  if (Array.isArray(lock.groups)) return lock.groups.filter((value) => skills.some((skill) => skill.value === value));
  return skills
    .filter((skill) => skill.files.every((file) => installedPath(file) in lock.files || file in lock.files))
    .map((skill) => skill.value);
}

async function installSkills(selectedSkills: Skill[]): Promise<InstallResult | null> {
  if (selectedSkills.length === 0) {
    console.log("\nNo instruction groups selected. Installation cancelled.");
    return null;
  }

  // AGENTS.md lists every installed group, not only this run's: a rerun with
  // fewer groups must not hide the others from the agents.
  const earlier = (await installedGroups()).filter(
    (value) => !selectedSkills.some((skill) => skill.value === value),
  );
  const listedSkills = skills.filter(
    (skill) => selectedSkills.includes(skill) || earlier.includes(skill.value),
  );
  if (earlier.length > 0) {
    console.log(`\nAGENTS.md keeps the groups installed earlier: ${earlier.join(", ")}`);
  }

  const usesPlaywright = listedSkills.some(
    (skill) => skill.value === "pull-request",
  )
    ? await choosePlaywright()
    : false;

  // AGENTS.md is always generated to provide an entry point to the
  // instruction files selected by the developer.
  const detected = await detectProfileSafely(projectDirectory);
  for (const message of detected.messages) console.log(`\n${message}`);
  const profile = detected.profile;
  const freshBlock = profile ? profileBlock(profile) : null;
  const chosen = freshBlock
    ? await blockToWrite(projectDirectory, options.overwrite ? null : freshBlock, freshBlock)
    : null;
  if (chosen?.kept) {
    console.log(
      chosen.unverified
        ? `\nThe kit could not tell whether the Detected Project block in AGENTS.md was edited (${profileFile} is missing), so it was kept. Run with --overwrite to replace it.`
        : "\nThe Detected Project block in AGENTS.md was edited, so it was kept. Run with --overwrite to replace it.",
    );
  }
  const generatedFiles = new Map([
    [
      "AGENTS.md",
      generateAgentsMd(listedSkills, usesPlaywright, await detectLanguages(projectDirectory), chosen ? `${chosen.block}\n\n` : ""),
    ],
  ]);

  if (selectedSkills.some((skill) => skill.value === "scrum")) {
    for (const file of await generateScrumAgentFiles()) {
      generatedFiles.set(file.path, file.content);
    }
  }

  for (const file of await generateKitCommands(listedSkills)) {
    generatedFiles.set(file.path, file.content);
  }

  const skillFiles = await Promise.all(selectedSkills.map(listSkillFiles));
  const filesToInstall = [
    ...new Set([...skillFiles.flat().map(installedPath), ...generatedFiles.keys()]),
  ];

  if (!options.dryRun) {
    console.log("\nThe following files will be installed:\n");

    for (const file of filesToInstall) {
      console.log(`  - ${file}`);
    }
  }

  const proceed = await answer("--yes", options.groups ? true : undefined, () => true, () => confirm({
    message: "Continue with installation?",
    default: true,
  }));

  if (!proceed) {
    console.log("\nInstallation cancelled.");
    return null;
  }

  harnessConfigExisted = await exists(path.join(projectDirectory, kitPath("harness/config.json")));
  const result = await installFiles(filesToInstall, generatedFiles, listedSkills.map((skill) => skill.value));
  if (options.dryRun) return result;

  if (profile && chosen) {
    await writeProfile(profile, chosen);
    if (listedSkills.some((skill) => skill.value === "checks")) await offerSuggestedChecks(profile);
  }

  if (selectedSkills.some((skill) => skill.value === "harness")) {
    await offerHarnessHook();
  }

  if (selectedSkills.some((skill) => skill.value === "harness")) {
    await offerHarnessHelpers();
  }

  // The output style is not a recorded answer, so update leaves a cleared one cleared.
  if (!updating && selectedSkills.some((skill) => skill.value === "writing-style")) {
    await useOutputStyle("Plain answers");
  }

  if (selectedSkills.some((skill) => skill.value === "kit-updates")) {
    const enable = await answer("--update-notice or --no-update-notice", options.updateNotice, () => true, () => confirm({
      message: "Say at the start of each Claude Code session when a newer skills-code-kit is out? Adds a SessionStart hook; it never installs anything.",
      default: true,
    }));
    resolved.updateNotice = enable;
    if (enable) await addHook("SessionStart", updateHookCommand, undefined, "kit update notice");
  }

  if (selectedSkills.some((skill) => skill.value === "checks")) {
    await offerChecksHook();
  }

  if (selectedSkills.some((skill) => skill.value === "worktrees")) {
    await offerWorktreeHook();
  }

  if (selectedSkills.some((skill) => skill.value === "guards")) {
    await offerGuardsHook();
  }

  await offerMcpServer();
  await recordAnswers(projectDirectory, resolved);
  return result;
}

async function packageVersion(): Promise<string> {
  const manifest = JSON.parse(
    await readFile(path.join(packageDirectory, "package.json"), "utf8"),
  ) as { version: string };
  return manifest.version;
}

// Optional: registers the kit's MCP server with the AI tools the user picks.
async function offerMcpServer(): Promise<void> {
  const install = await answer("--mcp", options.mcp ? options.mcp.length > 0 : undefined, () => false, () => confirm({
    message:
      "Also install the Skills Code Kit MCP server? It exposes the knowledge and ADR gates, rule capture, and harness runs as tools, and the installed workflows as prompts, to any MCP client.",
    default: false,
  }));

  if (!install) {
    resolved.mcp = [];
    return;
  }

  const detected = await detectMcpClients(projectDirectory);
  const selectedValues = await answer("--mcp", options.mcp, () => detected.map((client) => client.value), () => checkbox({
    message: "Register the MCP server with:",
    choices: mcpClients.map((client) => ({
      name: client.name,
      value: client.value,
      checked: detected.includes(client),
      description: `Writes ${client.configFile}`,
    })),
  }));

  resolved.mcp = selectedValues;
  const clients = mcpClients.filter((client) => selectedValues.includes(client.value));
  if (clients.length === 0) return;

  console.log("\nRegistering the MCP server:");
  await registerMcpServer(projectDirectory, clients, await packageVersion());
  console.log("\nRestart your AI tool to load it. Codex reads .codex/config.toml only in trusted projects.\n");
}

type HookEntry = { matcher?: string; hooks?: { type?: string; command?: string }[] };
type ClaudeSettings = { hooks?: Record<string, HookEntry[]> } & Record<string, unknown>;

// Adds a Claude Code PreToolUse hook, merged into any existing
// .claude/settings.json without touching its other settings.
async function addPreToolUseHook(command: string, matcher: string, name: string): Promise<void> {
  await addHook("PreToolUse", command, matcher, name);
}

async function addHook(event: string, command: string, matcher: string | undefined, name: string): Promise<void> {
  const settingsPath = path.join(projectDirectory, ".claude", "settings.json");
  let settings: ClaudeSettings = {};

  if (await exists(settingsPath)) {
    try {
      settings = JSON.parse(await readFile(settingsPath, "utf8")) as ClaudeSettings;
    } catch {
      console.log(
        `\n.claude/settings.json is not valid JSON, so it was left unchanged. Add this ${event} hook yourself${matcher ? ` (matcher "${matcher}")` : ""}: ${command}\n`,
      );
      return;
    }
  }

  const entries = settings.hooks?.[event] ?? [];
  const installed = entries.some((entry) =>
    entry.hooks?.some((hook) => hook.command === command),
  );

  if (installed) {
    await recordHook(projectDirectory, { event, command });
    console.log(`\nThe ${name} hook is already in .claude/settings.json.\n`);
    return;
  }

  settings.hooks = {
    ...settings.hooks,
    [event]: [...entries, { ...(matcher ? { matcher } : {}), hooks: [{ type: "command", command }] }],
  };

  await mkdir(path.dirname(settingsPath), { recursive: true });
  await writeFile(settingsPath, `${JSON.stringify(settings, null, 2)}\n`, "utf8");
  await recordHook(projectDirectory, { event, command });
  console.log(`\n✓ Added the ${name} hook to .claude/settings.json\n`);
}

async function currentEnforcement(): Promise<"warn" | "block" | null> {
  try {
    const config = JSON.parse(await readFile(path.join(projectDirectory, kitPath("harness/config.json")), "utf8")) as { enforce?: unknown };
    return config.enforce === "warn" || config.enforce === "block" ? config.enforce : null;
  } catch {
    return null;
  }
}

// Sets "enforce" in the installed harness/config.json, keeping the rest.
async function setHarnessEnforcement(level: "warn" | "block"): Promise<void> {
  const configPath = path.join(projectDirectory, kitPath("harness/config.json"));
  try {
    const config = JSON.parse(await readFile(configPath, "utf8")) as Record<string, unknown>;
    if (config.enforce === level) return;
    config.enforce = level;
    await writeFile(configPath, `${JSON.stringify(config, null, 2)}\n`, "utf8");
  } catch {
    console.log(`\nCould not update harness/config.json; set "enforce": "${level}" in it yourself.`);
  }
}

// The harness gate warns by default: skipping a stage is recoverable, and a
// hook that blocks recoverable mistakes gets switched off.
async function offerHarnessHook(): Promise<void> {
  let choice = await answer<string>("--harness", options.harness, () => "warn", () => select({
    message: "How should the harness gate act in Claude Code when guarded code changes before the run is ready?",
    choices: [
      {
        name: "Warn (recommended)",
        value: "warn",
        description: "Tells the agent and you what is pending, once per session, and lets the edit through",
      },
      {
        name: "Block",
        value: "block",
        description: "Refuses the edit until every pre-code stage is settled",
      },
      {
        name: "No hook",
        value: "none",
        description: "Use node docs/skills-code-kit/harness/gate.mjs check from a git hook or CI instead",
      },
    ],
  }));

  // On update, a level already in harness/config.json is the developer's: it
  // is kept and recorded; the recorded answer applies to a file written now.
  if (updating && choice !== "none" && fromLock.has("harness") && harnessConfigExisted) {
    choice = (await currentEnforcement()) ?? choice;
  }
  resolved.harness = choice;
  if (choice === "none") {
    console.log(
      "\nSkipped the hook. Run `node docs/skills-code-kit/harness/gate.mjs check` from a git pre-commit hook or CI to check the harness instead.\n",
    );
    return;
  }

  await setHarnessEnforcement(choice as "warn" | "block");
  await addPreToolUseHook(harnessHookCommand, "Edit|Write|MultiEdit|NotebookEdit", "harness gate");
}

// Turns the installed output style on for the project, unless the project
// already chose another one.
async function useOutputStyle(name: string): Promise<void> {
  const settingsPath = path.join(projectDirectory, ".claude", "settings.json");
  let settings: ClaudeSettings = {};
  if (await exists(settingsPath)) {
    try {
      settings = JSON.parse(await readFile(settingsPath, "utf8")) as ClaudeSettings;
    } catch {
      console.log(`\n.claude/settings.json is not valid JSON; set "outputStyle": "${name}" in it yourself.\n`);
      return;
    }
  }
  if (settings.outputStyle === name) return;
  if (typeof settings.outputStyle === "string") {
    console.log(`\nThe project already uses the output style "${settings.outputStyle}"; switch to "${name}" with /output-style if you want it.\n`);
    return;
  }
  settings.outputStyle = name;
  await mkdir(path.dirname(settingsPath), { recursive: true });
  await writeFile(settingsPath, `${JSON.stringify(settings, null, 2)}\n`, "utf8");
  console.log(`\n✓ Set the output style to "${name}" in .claude/settings.json\n`);
}

// Two hooks that only inform: the run's state and next stage at each prompt,
// and the format of an issue saved through an issue tracker's MCP.
async function offerHarnessHelpers(): Promise<void> {
  const enable = await answer("--harness-helpers or --no-harness-helpers", options.harnessHelpers, () => true, () => confirm({
    message:
      "Brief the agent on the harness run at each prompt, and check the format of issues it saves through an issue tracker? Adds a UserPromptSubmit and a PreToolUse hook; neither blocks.",
    default: true,
  }));
  resolved.harnessHelpers = enable;
  if (!enable) return;
  await addHook("UserPromptSubmit", briefHookCommand, undefined, "harness brief");
  await addPreToolUseHook(issueHookCommand, "mcp__.*__(save_issue|create_issue|update_issue)", "issue format");
}

// Refusing a pull request is the one block outside the guards: an opened
// pull request notifies reviewers and runs CI, and the way past it, a waiver
// with its reason, is one command.
async function offerChecksHook(): Promise<void> {
  const enable = await answer("--checks or --no-checks", options.checks, () => true, () => confirm({
    message:
      "Refuse to open a pull request from a commit the checks have not passed? Adds a PreToolUse hook to .claude/settings.json.",
    default: true,
  }));
  resolved.checks = enable;

  if (!enable) {
    console.log("\nSkipped the checks hook. Run `node docs/skills-code-kit/checks/checks.mjs` from a git pre-push hook instead.\n");
    return;
  }

  await addPreToolUseHook(checksHookCommand, "Bash|mcp__.*create_pull_request", "checks");
  console.log('List the commands that prove a change in docs/skills-code-kit/checks/config.json "checks" ("when" limits one to the paths it covers). To run them on every push too, add `node docs/skills-code-kit/checks/checks.mjs` to your git pre-push hook.\n');
}

async function offerWorktreeHook(): Promise<void> {
  const enable = await answer("--worktree-hook or --no-worktree-hook", options.worktreeHook, () => true, () => confirm({
    message:
      "Assign the worktree slot (ports and database name) when a Claude Code session starts? Adds a SessionStart hook to .claude/settings.json.",
    default: true,
  }));
  resolved.worktreeHook = enable;

  if (!enable) return;
  await addHook("SessionStart", worktreeHookCommand, undefined, "worktree slot");
}

async function offerGuardsHook(): Promise<void> {
  const enable = await answer("--guards or --no-guards", options.guards, () => true, () => confirm({
    message:
      "Turn the guards on in Claude Code? Adds a PreToolUse hook to .claude/settings.json that blocks secrets, protected files, destructive commands, and commits to protected branches.",
    default: true,
  }));
  resolved.guards = enable;

  if (!enable) {
    console.log("\nSkipped the guards hook. docs/skills-code-kit/guards/guard.mjs reads the same hook JSON if you wire it into another tool.\n");
    return;
  }

  await addPreToolUseHook(guardsHookCommand, "Bash|Read|Edit|Write|MultiEdit|NotebookEdit", "guards");
  console.log(
    'List the folders your tools must own (migrations, generated code) in docs/skills-code-kit/guards/config.json "protectedPaths", the branches nobody commits to directly in "protectedBranches", and the words that name your production cloud targets (a project, profile, or context such as "prod") in "production.markers".\n',
  );
}

// Pull request screenshots come from Playwright. The user opts in; when the
// project has no Playwright config yet, they are told how to add it.
async function choosePlaywright(): Promise<boolean> {
  const configChecks = playwrightConfigs.map((file) =>
    exists(path.join(projectDirectory, file)),
  );
  const configured = (await Promise.all(configChecks)).some(Boolean);

  const usesPlaywright = await answer("--playwright or --no-playwright", options.playwright, () => configured, () => confirm({
    message: configured
      ? "Playwright is configured. Use it for pull request test steps and screenshots?"
      : "Use Playwright for pull request test steps and screenshots? (it is not configured yet)",
    default: true,
  }));

  resolved.playwright = usesPlaywright;

  if (usesPlaywright && !configured) {
    console.log(
      "\nConfigure Playwright in this project before the first pull request:\n\n  npm init playwright@latest\n\nThen set use.baseURL (and webServer) in playwright.config to open your application.",
    );
  }

  if (!usesPlaywright) {
    console.log(
      "\nPull requests will skip the before and after screenshots, unless the AI tool can take them without Playwright.",
    );
  }

  return usesPlaywright;
}

// Asks which AI tools get native Scrum role agents, preselecting the tools
// found in the project.
async function chooseAgentTools(): Promise<AgentTool[]> {
  const detected = await detectAgentTools(projectDirectory);

  console.log(
    detected.length > 0
      ? `\nAI tools found in this project: ${detected.map((tool) => tool.name).join(", ")}`
      : "\nNo AI tool configuration found in this project.",
  );

  const selectedValues = await answer("--agents", options.agents, () => detected.map((tool) => tool.value), () => checkbox({
    message: "Install the Scrum role agents for:",
    choices: agentTools.map((tool) => ({
      name: tool.name,
      value: tool.value,
      checked: detected.includes(tool),
      description: `Detected by ${tool.markers.join(", ")}`,
    })),
  }));

  resolved.agents = selectedValues;
  return agentTools.filter((tool) => selectedValues.includes(tool.value));
}

// The /kit-* commands follow every installed group, so a rerun with more
// groups links the new stages in. They go to the tools named on the command
// line, or else to the tools found in the project; no question is asked.
async function generateKitCommands(listedSkills: Skill[]): Promise<{ path: string; content: string }[]> {
  const tools = options.commands
    ? commandTools.filter((tool) => options.commands!.includes(tool.value))
    : await detectCommandTools(projectDirectory);
  if (options.commands !== undefined) resolved.commands = options.commands;
  const groups = listedSkills.map((skill) => skill.value);
  const files = generateCommandFiles(tools, groups);

  if (tools.length === 0 && options.commands === undefined && generateCommandFiles(commandTools, groups).length > 0) {
    console.log(
      "\nNo Claude Code or OpenCode configuration found, so the /kit-* commands were not added. Pass --commands claude (or opencode) to add them.",
    );
  }

  return files;
}

// Claude Code reads CLAUDE.md, not AGENTS.md, so it gets a CLAUDE.md that
// imports AGENTS.md. An existing CLAUDE.md is never replaced.
async function claudeEntryPoint(): Promise<{ path: string; content: string }[]> {
  const claudeMd = path.join(projectDirectory, "CLAUDE.md");

  if (!(await exists(claudeMd))) {
    return [{ path: "CLAUDE.md", content: "@AGENTS.md\n" }];
  }

  if (!(await readFile(claudeMd, "utf8")).includes("AGENTS.md")) {
    console.log(
      "\nYour CLAUDE.md does not mention AGENTS.md. Add the line @AGENTS.md to it so Claude Code reads the installed instructions.",
    );
  }

  return [];
}

async function generateScrumAgentFiles(): Promise<
  { path: string; content: string }[]
> {
  const tools = await chooseAgentTools();
  const files = generateAgentFiles(tools);

  if (tools.some((tool) => tool.value === "claude")) {
    files.push(...(await claudeEntryPoint()));
  }

  return files;
}

// Records the facts for tools, and the hash of the block the kit generated so
// the next run can tell the developer's edit from its own output.
async function writeProfile(profile: Profile, chosen: { block: string; kept: boolean }): Promise<void> {
  const stored = await readStoredProfile(projectDirectory);
  const onDisk = extractBlock(await readFile(path.join(projectDirectory, "AGENTS.md"), "utf8").catch(() => ""));
  const generated = !chosen.kept && onDisk === chosen.block ? chosen.block : null;
  await mkdir(path.join(projectDirectory, path.dirname(profileFile)), { recursive: true });
  // The facts stay those of the block the kit wrote: when it left AGENTS.md alone
  // (an edited block or file), profile.json keeps the facts it had, so the audit
  // can tell that the project has moved on.
  const facts = generated === null && Array.isArray(stored?.facts) ? stored.facts : profile.facts;
  await writeFile(path.join(projectDirectory, profileFile), profileJson({ ...profile, facts }, generated, stored?.blockSha256), "utf8");
}

async function offerSuggestedChecks(profile: Profile): Promise<void> {
  // update repeats recorded answers; suggested checks are an install-time confirmation.
  if (updating && options.suggestChecks === undefined) return;
  const configPath = path.join(projectDirectory, kitPath("checks/config.json"));
  let config: { checks?: SuggestedCheck[] } & Record<string, unknown>;
  try {
    config = JSON.parse(await readFile(configPath, "utf8"));
  } catch {
    return;
  }
  if (!checksUnconfigured(config)) return;

  const suggestions = await suggestChecks(projectDirectory, profile);
  if (suggestions.length === 0) return;

  console.log("\nChecks found in the project:");
  for (const check of suggestions) console.log(`  - ${check.name}: ${check.command}`);

  const write = await answer("--suggest-checks or --no-suggest-checks", options.suggestChecks, () => false, () => confirm({
    message: "Write these to docs/skills-code-kit/checks/config.json as the commands that prove a change?",
    default: true,
  }));
  if (!write) {
    console.log("Left docs/skills-code-kit/checks/config.json as it was. Add the ones you want under \"checks\".\n");
    return;
  }
  // The lock keeps the hash of the shipped file on purpose: the file then reads
  // as changed, and a later install keeps these commands instead of resetting them.
  await writeFile(configPath, `${JSON.stringify({ ...config, checks: suggestions }, null, 2)}\n`, "utf8");
  console.log(`Wrote them to ${kitPath("checks/config.json")}.\n`);
}

// `skills-code-kit doctor` reports whether the kit is installed correctly.
// An unexpected error exits 2, never 1: 1 means the checks found a problem.
async function runDoctor(args: string[]): Promise<number> {
  try {
    return await runKitHealth(projectDirectory, await packageVersion(), args.includes("--json"));
  } catch (error) {
    console.error(`doctor: ${error instanceof Error ? error.message : String(error)}`);
    return 2;
  }
}

type AnswerSpec = { key: string; group: string | null; valid: (value: unknown) => boolean; optional?: boolean };
const isBoolean = (value: unknown) => typeof value === "boolean";
const namesFrom = (known: string[]) => (value: unknown) =>
  Array.isArray(value) && value.every((item) => typeof item === "string" && known.includes(item));

// The answers `update` takes from the lock. `group` is the group whose
// installation makes the installer ask the question; null means always.
const answerSpecs: AnswerSpec[] = [
  { key: "playwright", group: "pull-request", valid: isBoolean },
  { key: "agents", group: "scrum", valid: namesFrom(agentTools.map((tool) => tool.value)) },
  { key: "harness", group: "harness", valid: (value) => value === "warn" || value === "block" || value === "none" },
  { key: "harnessHelpers", group: "harness", valid: isBoolean },
  { key: "updateNotice", group: "kit-updates", valid: isBoolean },
  { key: "checks", group: "checks", valid: isBoolean },
  { key: "worktreeHook", group: "worktrees", valid: isBoolean },
  { key: "guards", group: "guards", valid: isBoolean },
  { key: "mcp", group: null, valid: namesFrom(mcpClients.map((client) => client.value)) },
  { key: "commands", group: null, valid: namesFrom(commandTools.map((tool) => tool.value)), optional: true },
];

// Puts the recorded answers where a flag would be, unless a flag was given.
// Returns the questions that will take their default, because the lock has no
// usable answer for them (ADR-0003, FR-009).
function applyRecordedAnswers(recorded: Record<string, unknown> | undefined, groups: string[]): string[] {
  const unrecorded: string[] = [];
  const target = options as unknown as Record<string, unknown>;
  for (const spec of answerSpecs) {
    if (target[spec.key] !== undefined) continue;
    const asked = spec.group === null || groups.includes(spec.group);
    const value = recorded?.[spec.key];
    if (value !== undefined && spec.valid(value)) {
      target[spec.key] = value;
      fromLock.add(spec.key);
      continue;
    }
    if (value !== undefined) console.log(`\nThe recorded answer for ${spec.key} is not valid, so it was ignored.`);
    if (asked && !spec.optional) unrecorded.push(spec.key);
  }
  return unrecorded;
}

// `skills-code-kit audit` reports where the project stands. It only reads.
// An unexpected error exits 2, never 1: 1 means a health check failed.
async function runAuditCommand(args: string[]): Promise<number> {
  try {
    return await runAudit(projectDirectory, await packageVersion(), args.includes("--json"));
  } catch (error) {
    console.error(`audit: ${error instanceof Error ? error.message : String(error)}`);
    return 2;
  }
}

// `skills-code-kit update` repeats the install the lock describes with this
// kit's templates: the same groups, the recorded answers, no questions.
// Exit 0 when it finished, 2 when it could not run.
async function runUpdate(args: string[]): Promise<number> {
  options = parseInstallOptions(args);
  if (options.groups) {
    throw new UsageError("update repeats the groups already installed. To add or remove a group, run `npx skills-code-kit install --groups a,b`.");
  }

  try {
    if (hasRootLayout(projectDirectory)) {
      if (options.dryRun) {
        reportLayoutMove(await planLayoutMove(projectDirectory), "Would move");
        console.log("Run `npx skills-code-kit update` to move them; the dry run of the rest works once they are moved.");
        return 0;
      }
      reportLayoutMove(await moveRootLayout(projectDirectory), "Moved");
    }
    const lock = await readLock(projectDirectory);
    if (!lock) {
      console.error(`update: no install found (${lockFile}). Run \`npx skills-code-kit\` to install the kit.`);
      return 2;
    }
    if (!Array.isArray(lock.groups)) {
      console.error("update: this install did not record its groups (a kit older than 1.3.1 wrote it). Run `npx skills-code-kit install --groups a,b` with the groups you want.");
      return 2;
    }
    const running = await packageVersion();
    if (compareVersions(lock.version, running) > 0) {
      console.error(`update: this project was installed by skills-code-kit ${lock.version}, which is newer than the ${running} that is running. Run \`npx skills-code-kit@latest update\`.`);
      return 2;
    }

    const known = lock.groups.filter((value) => skills.some((skill) => skill.value === value));
    for (const group of lock.groups.filter((value) => !known.includes(value))) {
      console.log(`The group ${group} is no longer in this kit, so it was skipped.`);
    }
    if (known.length === 0) {
      console.error("update: none of the installed groups is in this kit. Run `npx skills-code-kit install --groups a,b`.");
      return 2;
    }

    updating = true;
    console.log(`\nUpdating skills-code-kit in ${projectDirectory}: installed ${lock.version}, running ${running}.`);
    const unrecorded = applyRecordedAnswers(lock.answers, known);
    if (unrecorded.length > 0) {
      console.log(`\nNo recorded answer for: ${unrecorded.join(", ")}. Used the default for each.`);
    }
    options = { ...options, yes: true, groups: known };
    await installSkills(withRequiredSkills(skills.filter((skill) => known.includes(skill.value))));
    return 0;
  } catch (error) {
    console.error(`update: ${error instanceof Error ? error.message : String(error)}`);
    return 2;
  }
}

// Says what moving an install made before 1.18.0 did, or would do.
function reportLayoutMove(plan: LayoutMove | null, verb: "Moved" | "Would move"): void {
  if (!plan) return;
  console.log(`\nThis install keeps the kit at the project root, from a kit older than 1.18.0. ${verb} ${plan.moves.length} file(s) into ${kitPath("")} and docs/design-system/.`);
  if (plan.hooks > 0) console.log(`${verb === "Moved" ? "Pointed" : "Would point"} ${plan.hooks} hook command(s) in .claude/settings.json at the new folder.`);
  if (plan.kept.length > 0) {
    console.log("Left in place, because a file already sits at the new path (compare them, keep one, and delete the other):");
    for (const file of plan.kept) console.log(`  - ${file}`);
  }
}

// `skills-code-kit verify` reports installed files that were edited, deleted,
// or have a newer template, using docs/skills-code-kit/lock.json.
async function runVerify(): Promise<number> {
  if (hasRootLayout(projectDirectory)) {
    console.error("verify: this install keeps the kit at the project root, from a kit older than 1.18.0. Run `npx skills-code-kit update` to move it into docs/skills-code-kit/ first.");
    return 2;
  }
  const sources = await templateSources();
  const report = await verifyProject(projectDirectory, async (file) => {
    const templateFile = sources.get(file);
    return templateFile ? installedTemplate(templateFile) : null;
  });

  if (!report) {
    console.log(`No ${lockFile} here. Run \`npx skills-code-kit\` to install and record the files.`);
    return 1;
  }

  const section = (title: string, files: string[]) => {
    if (files.length === 0) return;
    console.log(`\n${title}`);
    for (const file of files) console.log(`  - ${file}`);
  };

  console.log(`Checked ${report.checked} installed file(s) against ${lockFile}.`);
  section("Changed since installed:", report.modified);
  section("Deleted since installed:", report.missing);
  section(`Newer template in skills-code-kit ${await packageVersion()}:`, report.outdated);

  if (report.modified.length + report.missing.length + report.outdated.length === 0) {
    console.log("Everything matches what was installed.");
  }
  return report.modified.length + report.missing.length > 0 ? 1 : 0;
}

// `skills-code-kit mcp` serves the MCP server over stdio instead of
// installing; stdout then belongs to the protocol, so nothing else prints.
async function run(): Promise<void> {
  const argv = process.argv.slice(2);
  const command = argv[0] && !argv[0].startsWith("-") ? argv[0] : "install";
  const args = argv[0] === command ? argv.slice(1) : argv;

  if (command === "help" || args.includes("--help") || args.includes("-h")) {
    console.log(usage);
    return;
  }

  if (command === "version" || args.includes("--version") || args.includes("-v")) {
    console.log(await packageVersion());
    return;
  }

  if (command === "list") {
    printGroups();
    return;
  }

  if (command === "verify") {
    process.exitCode = await runVerify();
    return;
  }

  if (command === "doctor") {
    process.exitCode = await runDoctor(args);
    return;
  }

  if (command === "audit") {
    process.exitCode = await runAuditCommand(args);
    return;
  }

  if (command === "update") {
    process.exitCode = await runUpdate(args);
    return;
  }

  if (command === "mcp") {
    const { startMcpServer } = await import("./mcp.js");
    await startMcpServer(args, await packageVersion());
    return;
  }

  if (command !== "install") {
    throw new UsageError(`Unknown command "${command}".`);
  }

  options = parseInstallOptions(args);
  if (options.dryRun) throw new UsageError("--dry-run is an option of update: `npx skills-code-kit update --dry-run`.");
  await main();
}

function printGroups(): void {
  const width = Math.max(...skills.map((skill) => skill.value.length));
  for (const skill of skills) {
    const requires = skill.requires?.length ? ` (also installs ${skill.requires.join(", ")})` : "";
    console.log(`${skill.value.padEnd(width)}  ${skill.description}${requires}`);
  }
}

run().catch((error: unknown) => {
  if (
    typeof error === "object" &&
    error !== null &&
    "name" in error &&
    error.name === "ExitPromptError"
  ) {
    console.log("\nInstallation cancelled.");
    process.exitCode = 0;
    return;
  }

  if (error instanceof UsageError || (error instanceof Error && "code" in error && String(error.code).startsWith("ERR_PARSE_ARGS"))) {
    console.error(`${error.message}\n\nRun \`npx skills-code-kit --help\` for the commands and options.`);
    process.exitCode = 2;
    return;
  }

  const message =
    error instanceof Error ? error.message : String(error);

  console.error("\nInstallation failed:", message);
  process.exitCode = 1;
});
