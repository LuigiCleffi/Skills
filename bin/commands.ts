// The /kit-* slash commands: one per pipeline stage, plus /kit-next and
// /kit-run, so a person can drive the workflow without the Scrum team.
//
// Each command is a thin wrapper around the stage's own instruction file and
// ends by naming the next installed stage, so the user always knows what to
// type after it. Commands are generated from the installed groups only.

import { access } from "node:fs/promises";
import path from "node:path";

type Stage = {
  command: string;
  group: string;
  summary: string;
  follow: string;
  record: string;
  // Runs only when it applies to the change; the next-step hint then also
  // names the stage after it.
  optional?: string;
  // What the stage leaves when a run ends with questions for the user. A
  // stage with a draft ends in one of two named states, and only the second
  // one moves the user on to the next stage.
  draft?: string;
  argumentHint: string;
};

// In the order of the workflow in AGENTS.md.
const stages: Stage[] = [
  {
    command: "kit-explore",
    group: "explore",
    summary: "Think an idea through before any plan",
    follow: "`actions/explore.md`",
    record: "a decision to go ahead, wait, or drop the idea",
    optional: "when the request is still an idea",
    argumentHint: "[the idea]",
  },
  {
    command: "kit-plan",
    group: "product",
    summary: "Plan a feature: goals, users, scope, and success criteria, with no stack chosen",
    follow: "`ProductDefinition/plan.md`",
    record: "the product plan, with Open Questions: None",
    argumentHint: "[what you want to build]",
  },
  {
    command: "kit-research",
    group: "research",
    summary: "Cited research into the domain's laws, standards, and practice",
    follow: "`actions/research.md`",
    record: "research notes and proposed business rules you confirmed",
    optional: "when the domain is unfamiliar, regulated, or rule-heavy",
    argumentHint: "[the subject]",
  },
  {
    command: "kit-spec",
    group: "product",
    summary: "Write the specification and check it against the checklist",
    follow: "`ProductDefinition/specs/spec-definition.md`, then `ProductDefinition/specs/spec-checklist.md`",
    record: "SpecifyRequirements.md with acceptance criteria, and the checklist all Ready",
    argumentHint: "[the feature]",
  },
  {
    command: "kit-strategy",
    group: "marketing",
    summary: "Strategy review: the right bet for the right customer",
    follow: "`actions/strategy.md`",
    record: "StrategyBrief.md",
    optional: "when the change is customer-facing",
    argumentHint: "[the feature]",
  },
  {
    command: "kit-architecture",
    group: "architecture",
    summary: "Choose the architecture and stack; you decide every choice",
    follow: "`actions/architecture.md`",
    record: "docs/architecture/Architecture.md and one ADR per decision",
    optional: "when the change needs a structure, technology, or convention the ADRs do not settle",
    argumentHint: "[the product or change]",
  },
  {
    command: "kit-domain",
    group: "ddd",
    summary: "Model the domain: language, aggregates, and invariants",
    follow: "`actions/ddd.md`",
    record: "DomainModel.md and glossary terms",
    optional: "when the change touches domain concepts or rules",
    argumentHint: "[the feature]",
  },
  {
    command: "kit-scenarios",
    group: "bdd",
    summary: "Write concrete examples and executable scenarios",
    follow: "`actions/bdd.md`",
    record: "feature files with failing scenarios",
    argumentHint: "[the feature]",
  },
  {
    command: "kit-uiux",
    group: "uiux",
    summary: "Decide the screens, states, accessibility, and copy",
    follow: "`actions/uiux.md`",
    record: "UIUXDecisions.md with Status: Ready for Implementation and Open Questions: None",
    draft: "UIUXDecisions.md with Status: Draft and its open questions numbered in section 12",
    optional: "when the change has a user-facing surface",
    argumentHint: "[the feature]",
  },
  {
    command: "kit-build",
    group: "dev",
    summary: "Build it test first, task by task",
    follow: "`actions/dev.md` (with `actions/tdd.md` when installed), after passing the knowledge gate (`actions/knowledge.md`) and the ADR gate (`actions/adr.md`) when they are installed",
    record: "code and tests, every scenario and test passing",
    argumentHint: "[the change or bug]",
  },
  {
    command: "kit-review",
    group: "review",
    summary: "Review the whole diff against the standards",
    follow: "`actions/review.md`",
    record: "every finding fixed or reported",
    argumentHint: "[what to review]",
  },
  {
    command: "kit-qa",
    group: "qa",
    summary: "Run every acceptance criterion for real, with evidence",
    follow: "`actions/qa.md`",
    record: "a QA report with Verdict: PASS",
    argumentHint: "[the feature]",
  },
  {
    command: "kit-code-review",
    group: "code-review",
    summary: "Review the committed diff from a fresh session",
    follow: "`actions/code-review.md`",
    record: "a review of the committed diff, blocking findings fixed",
    argumentHint: "[the base, such as main]",
  },
  {
    command: "kit-pr",
    group: "pull-request",
    summary: "Open a pull request a person reviews in minutes",
    follow: "`actions/pr.md`",
    record: "a pull request with CI green",
    argumentHint: "[the change]",
  },
  {
    command: "kit-finish",
    group: "finish",
    summary: "After the merge: prove it landed and clean up",
    follow: "`actions/finish.md`",
    record: "the run closed and the merged branches removed",
    argumentHint: "[the merged pull request]",
  },
];

type Command = { name: string; description: string; argumentHint: string; body: string };

export type CommandTool = {
  value: string;
  name: string;
  markers: string[];
  commandFile: (command: Command) => { path: string; content: string };
};

function frontmatterFile(command: Command): string {
  return `---
description: ${JSON.stringify(command.description)}
argument-hint: ${JSON.stringify(command.argumentHint)}
---

${command.body}`;
}

export const commandTools: CommandTool[] = [
  {
    value: "claude",
    name: "Claude Code",
    markers: [".claude", "CLAUDE.md"],
    commandFile: (command) => ({ path: `.claude/commands/${command.name}.md`, content: frontmatterFile(command) }),
  },
  {
    value: "opencode",
    name: "OpenCode",
    markers: [".opencode", "opencode.json", "opencode.jsonc"],
    commandFile: (command) => ({ path: `.opencode/commands/${command.name}.md`, content: frontmatterFile(command) }),
  },
];

const nextHelp = "At any point, `/kit-next` says where the work stands and what to type next.";

// The next installed stage, and the ones after it while each is optional, so
// the user knows what to type when an optional stage does not apply.
function nextSteps(installed: Stage[], position: number): string {
  const lines: string[] = [];
  for (const stage of installed.slice(position + 1)) {
    const when = stage.optional ? `, ${stage.optional}` : "";
    lines.push(`${lines.length === 0 ? "- Next" : "- If it does not apply, then"}: \`/${stage.command}\`: ${stage.summary.toLowerCase()}${when}.`);
    if (!stage.optional) break;
  }
  if (lines.length === 0) lines.push("- This is the last stage of the pipeline. Ask what the user wants to do next.");
  return lines.join("\n");
}

function ending(installed: Stage[], position: number): string {
  const stage = installed[position];
  const next = `${nextSteps(installed, position)}\n- ${nextHelp}`;
  if (!stage.draft) {
    return `This stage is done when it leaves ${stage.record}. Then end by telling the user, in plain words, what this stage produced and what to type next:\n\n${next}`;
  }
  const indented = next
    .split("\n")
    .map((line) => `  ${line}`)
    .join("\n");
  return `A run of this stage ends in one of two states. The first line of your last message names which one, in plain words.

- **Draft, with open questions:** it leaves ${stage.draft}. Ask every open question together in one numbered block, each with your recommendation and its trade-off, and tell the user to answer them and then type \`/${stage.command}\` again to finish. The stage is not done: the record existing is not enough, a harness run keeps it pending, and the user is not sent to the next stage yet.
- **Done:** it leaves ${stage.record}. Tell the user what this stage produced and what to type next:

${indented}`;
}

function stageCommand(installed: Stage[], position: number): Command {
  const stage = installed[position];
  return {
    name: stage.command,
    description: stage.summary,
    argumentHint: stage.argumentHint,
    body: `Follow ${stage.follow} for: $ARGUMENTS

Read \`AGENTS.md\` first. If a harness run is open (\`docs/harness/active.json\`), record this stage in it.

${ending(installed, position)}
`,
  };
}

function nextCommand(installed: Stage[], harness: boolean): Command {
  const table = installed
    .map((stage) => `| \`/${stage.command}\` | ${stage.summary}${stage.optional ? ` (${stage.optional})` : ""} | ${stage.record} |`)
    .join("\n");
  const run = harness
    ? "1. If `docs/harness/active.json` exists, run `node harness/gate.mjs status` and use the stages it reports as done, skipped, and pending.\n2. Otherwise, look"
    : "1. Look";
  return {
    name: "kit-next",
    description: "Where the work stands in the pipeline, and what to type next",
    argumentHint: "[the feature, if there is more than one]",
    body: `Tell the user where the current work stands in the pipeline and what to type next. Only read; change nothing.

${run} for the records each stage leaves, in this order:

| Command | Stage | Done when it leaves |
|---|---|---|
${table}

Then answer in at most five plain lines: what is done, the next stage with the command to type, and one line on why it comes next. When the next stage is optional and does not apply to this change, say so and name the stage after it. Focus on: $ARGUMENTS
`,
  };
}

function runCommand(): Command {
  return {
    name: "kit-run",
    description: "Run the whole pipeline for a change through the harness",
    argumentHint: "[the change you want]",
    body: `Follow \`actions/harness.md\` for: $ARGUMENTS

Classify the change, open the run, and run each stage its mode needs, in order, stopping whenever a question is the user's to answer. Every time you stop, say which stage the run is at and what comes next. ${nextHelp}
`,
  };
}

export function generateCommandFiles(
  tools: CommandTool[],
  groups: string[],
): { path: string; content: string }[] {
  const installed = stages.filter((stage) => groups.includes(stage.group));
  if (installed.length === 0) return [];

  const harness = groups.includes("harness");
  const commands = [
    ...installed.map((_, position) => stageCommand(installed, position)),
    nextCommand(installed, harness),
    ...(harness ? [runCommand()] : []),
  ];
  return tools.flatMap((tool) => commands.map(tool.commandFile));
}

async function exists(filePath: string): Promise<boolean> {
  try {
    await access(filePath);
    return true;
  } catch {
    return false;
  }
}

export async function detectCommandTools(projectDirectory: string): Promise<CommandTool[]> {
  const detected: CommandTool[] = [];
  for (const tool of commandTools) {
    const found = await Promise.all(tool.markers.map((marker) => exists(path.join(projectDirectory, marker))));
    if (found.some(Boolean)) detected.push(tool);
  }
  return detected;
}
