// Harness runs as actions/harness.md describes them: open a run, settle its
// stages, close it. Readiness rules come from the project's own
// harness/gate.mjs, so the MCP tools and the hook can never disagree.

import { existsSync } from "node:fs";
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { kitPath } from "./paths.js";

type HarnessConfig = {
  modes?: Record<string, unknown>;
  state?: string;
  triggers?: Record<string, { description?: string; paths?: string[] }>;
};
type RunEvaluation = { ready: boolean; summary: string; problems: string[] };

type Gate = {
  loadConfig: () => HarnessConfig;
  statePath: (config: HarnessConfig) => string;
  stageProblem: (stage: string, value: unknown, record?: string, config?: HarnessConfig) => string | null;
  requiredStages?: (config: HarnessConfig, mode: string, triggers?: string[]) => string[] | null;
  evaluateRun: (config: HarnessConfig, touched?: string[]) => RunEvaluation;
};

type RunState = {
  run: string;
  mode: string;
  triggers?: string[];
  escaped?: { from: string };
  stages: Record<string, string>;
  records: Record<string, string>;
};

export type StageStatus = "pending" | "done" | "skipped" | "n/a";

const postCodeStages = ["dev", "review", "qa", "code-review"];

async function loadGate(projectDirectory: string): Promise<Gate> {
  const gateFile = path.join(projectDirectory, kitPath("harness/gate.mjs"));
  if (!existsSync(gateFile)) {
    throw new Error("The harness is not installed in this project (docs/skills-code-kit/harness/gate.mjs is missing).");
  }
  return (await import(pathToFileURL(gateFile).href)) as Gate;
}

async function readState(gate: Gate, config: HarnessConfig): Promise<RunState> {
  try {
    return JSON.parse(await readFile(gate.statePath(config), "utf8")) as RunState;
  } catch {
    throw new Error("No active harness run. Open one with harness_open_run.");
  }
}

async function writeState(gate: Gate, config: HarnessConfig, state: RunState): Promise<void> {
  await writeFile(gate.statePath(config), `${JSON.stringify(state, null, 2)}\n`, "utf8");
}

// Pre-code stages from the gate; older gates only know a list per mode.
function preCodeStages(gate: Gate, config: HarnessConfig, mode: string, triggers: string[]): string[] | null {
  if (gate.requiredStages) return gate.requiredStages(config, mode, triggers);
  const stages = config.modes?.[mode];
  return Array.isArray(stages) ? (stages as string[]) : null;
}

function unknownTriggers(config: HarnessConfig, triggers: string[]): string[] {
  return triggers.filter((trigger) => !(trigger in (config.triggers ?? {})));
}

function triggerLine(config: HarnessConfig, triggers: string[]): string {
  if (triggers.length === 0) return "none";
  return triggers.map((trigger) => `${trigger} (${config.triggers?.[trigger]?.description ?? trigger})`).join("; ");
}

function stagesFor(mode: string, preCode: string[]): string[] {
  // A chore changes no behavior: nothing for qa to prove, no spec for code-review's Spec axis.
  const post = mode === "chore" ? postCodeStages.filter((stage) => stage !== "code-review" && stage !== "qa") : postCodeStages;
  return [...preCode, ...post];
}

function stageRow(stage: string, status: string, record = "", notes = ""): string {
  return `| ${stage} | ${status} | ${record} | ${notes} |`;
}

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

export async function harnessStatus(projectDirectory: string): Promise<string> {
  const gate = await loadGate(projectDirectory);
  const run = gate.evaluateRun(gate.loadConfig());
  const lines = [run.summary, run.ready ? "Ready: guarded code may change." : "Not ready:"];
  return [...lines, ...run.problems.map((problem) => `  - ${problem}`)].join("\n");
}

export async function openRun(
  projectDirectory: string,
  input: {
    request: string;
    mode: string;
    reason: string;
    slug: string;
    triggers?: string[];
    escapedFrom?: string;
  },
): Promise<string> {
  const gate = await loadGate(projectDirectory);
  const config = gate.loadConfig();
  const triggers = [...new Set(input.triggers ?? [])];
  const unknown = unknownTriggers(config, triggers);

  if (unknown.length > 0) {
    throw new Error(
      `Unknown trigger(s): ${unknown.join(", ")}. Defined in docs/skills-code-kit/harness/config.json: ${Object.keys(config.triggers ?? {}).join(", ") || "none"}.`,
    );
  }

  const escapedFrom = input.escapedFrom?.trim();
  if (escapedFrom && input.mode !== "fix") {
    throw new Error("Only a fix run records an escaped defect.");
  }

  const preCode = preCodeStages(gate, config, input.mode, triggers);
  if (!preCode) {
    throw new Error(`Mode "${input.mode}" is not defined in harness/config.json.`);
  }
  if (existsSync(gate.statePath(config))) {
    throw new Error("A run is already active. Close or abandon it first, or continue it.");
  }

  const slug = input.slug.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  const runFile = `docs/harness/runs/${today()}-${slug}.md`;
  const stages = stagesFor(input.mode, preCode);
  const mode = input.mode[0].toUpperCase() + input.mode.slice(1);

  const record = `# Run: ${input.request}

**Mode:** ${mode} — ${input.reason}
**Triggers:** ${triggerLine(config, triggers)}
${escapedFrom ? `**Escaped:** yes — introduced by ${escapedFrom}; battery case: pending\n` : ""}**Opened:** ${today()}   **Closed:**
**Status:** Open

| Stage | Status | Record | Notes |
|---|---|---|---|
${stages.map((stage) => stageRow(stage, "pending")).join("\n")}

## Approvals

## Result
`;

  await mkdir(path.join(projectDirectory, "docs/harness/runs"), { recursive: true });
  await writeFile(path.join(projectDirectory, runFile), record, "utf8");
  await writeState(gate, config, {
    run: runFile,
    mode: input.mode,
    triggers,
    ...(escapedFrom ? { escaped: { from: escapedFrom } } : {}),
    stages: Object.fromEntries(stages.map((stage) => [stage, "pending"])),
    records: {},
  });

  return `Opened ${runFile} in mode ${input.mode} with triggers: ${triggers.join(", ") || "none"}; stages: ${stages.join(", ")}.`;
}

async function updateRunRecord(
  projectDirectory: string,
  runFile: string,
  edit: (document: string) => string,
): Promise<void> {
  const file = path.join(projectDirectory, runFile);
  const document = await readFile(file, "utf8").catch(() => null);
  if (document !== null) await writeFile(file, edit(document), "utf8");
}

export async function setStage(
  projectDirectory: string,
  input: { stage: string; status: StageStatus; reason?: string; record?: string },
): Promise<string> {
  const gate = await loadGate(projectDirectory);
  const config = gate.loadConfig();
  const state = await readState(gate, config);

  if (!(input.stage in state.stages)) {
    throw new Error(`Stage "${input.stage}" is not in this run. Stages: ${Object.keys(state.stages).join(", ")}.`);
  }

  const reason = input.reason?.trim() ?? "";
  const value =
    input.status === "skipped" || input.status === "n/a" ? `${input.status}: ${reason}` : input.status;
  const problem = gate.stageProblem(input.stage, value, input.record, config);
  if (input.status !== "pending" && problem !== null) throw new Error(problem);

  state.stages[input.stage] = value;
  if (input.record) state.records[input.stage] = input.record;
  else delete state.records[input.stage];
  await writeState(gate, config, state);

  const row = stageRow(input.stage, value, input.record ?? "", input.status === "done" ? reason : "");
  await updateRunRecord(projectDirectory, state.run, (document) =>
    document.replace(new RegExp(`^\\| ${input.stage} \\|.*$`, "m"), row),
  );

  return `${input.stage}: ${value}\n\n${await harnessStatus(projectDirectory)}`;
}

// Declares triggers the run hits, found while working. Their stages join the
// run as pending, and guarded code waits for them again.
export async function declareTriggers(
  projectDirectory: string,
  input: { triggers: string[]; evidence: string },
): Promise<string> {
  const gate = await loadGate(projectDirectory);
  const config = gate.loadConfig();
  const state = await readState(gate, config);
  const unknown = unknownTriggers(config, input.triggers);

  if (unknown.length > 0) {
    throw new Error(`Unknown trigger(s): ${unknown.join(", ")}.`);
  }

  const triggers = [...new Set([...(state.triggers ?? []), ...input.triggers])];
  const preCode = preCodeStages(gate, config, state.mode, triggers) ?? [];
  const added = preCode.filter((stage) => !(stage in state.stages));
  const ordered = stagesFor(state.mode, preCode);

  state.triggers = triggers;
  state.stages = Object.fromEntries(ordered.map((stage) => [stage, state.stages[stage] ?? "pending"]));
  await writeState(gate, config, state);

  await updateRunRecord(projectDirectory, state.run, (document) => {
    let next = document.replace(/^\*\*Triggers:\*\*.*$/m, `**Triggers:** ${triggerLine(config, triggers)}`);
    if (!/^\*\*Triggers:\*\*/m.test(next)) {
      next = next.replace(/^(\*\*Mode:\*\*.*)$/m, `$1\n**Triggers:** ${triggerLine(config, triggers)}`);
    }
    // New pre-code stages go just before the first post-code stage.
    const rows = added.map((stage) => stageRow(stage, "pending")).join("\n");
    if (rows !== "") next = next.replace(/^\| dev \|/m, `${rows}\n| dev |`);
    // The evidence goes in the result, where the run's other findings are.
    return next.replace(/## Result\n?/, `## Result\nTriggers declared ${today()} (${input.triggers.join(", ")}): ${input.evidence}\n`);
  });

  const addedNote = added.length > 0 ? `Added pending stages: ${added.join(", ")}.` : "No stages added.";
  return `Triggers: ${triggers.join(", ")}. ${addedNote}\n\n${await harnessStatus(projectDirectory)}`;
}

export async function closeRun(
  projectDirectory: string,
  input: { status: "Closed" | "Abandoned"; result: string; batteryCase?: string },
): Promise<string> {
  const gate = await loadGate(projectDirectory);
  const config = gate.loadConfig();
  const state = await readState(gate, config);
  const batteryCase = input.batteryCase?.trim();

  // An escaped defect is not fixed until the battery would catch the next one.
  if (input.status === "Closed" && state.escaped && !batteryCase) {
    throw new Error(
      "This fix is for an escaped defect: add its case to docs/qa/edge-cases.md (or name the row that already covers it) and pass it as batteryCase, e.g. \"EC-15\" or \"covered by EC-06\".",
    );
  }

  if (input.status === "Closed") {
    const unsettled = Object.entries(state.stages)
      .map(([stage, value]) => gate.stageProblem(stage, value, state.records[stage], config))
      .filter((problem): problem is string => problem !== null);
    if (unsettled.length > 0) {
      throw new Error(`The run cannot close yet:\n${unsettled.map((p) => `  - ${p}`).join("\n")}`);
    }
  }

  await updateRunRecord(projectDirectory, state.run, (document) =>
    document
      .replace(/^\*\*Opened:\*\*(.*?)\*\*Closed:\*\*.*$/m, `**Opened:**$1**Closed:** ${today()}`)
      .replace(/^\*\*Status:\*\* Open$/m, `**Status:** ${input.status}`)
      .replace(/(^\*\*Escaped:\*\*.*battery case:) pending$/m, `$1 ${batteryCase ?? "pending"}`)
      .replace(/## Result\n?([\s\S]*)$/, (_match, existing: string) => {
        const kept = existing.trim() === "" ? "" : `${existing.trimEnd()}\n\n`;
        return `## Result\n${kept}${input.result}\n`;
      }),
  );
  await unlink(gate.statePath(config));

  return `${state.run} is ${input.status}. docs/harness/active.json was removed.`;
}
