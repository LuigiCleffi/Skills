// `skills-code-kit audit`: where the project stands. What it is built with, which
// gates are on and how they are configured, whether the kit is healthy, and where
// to measure the startup context. It only reads files: it never writes, never uses
// the network, and never runs project code, including the installed tools
// (ADR-0002). Every line traces to a file the developer can open.

import { access, readFile } from "node:fs/promises";
import path from "node:path";
import { chosenCommands } from "./checksConfig.js";
import { healthLines, kitHealth, type HealthCheck } from "./doctor.js";
import { checksHookCommand, guardsHookCommand, harnessHookCommand } from "./hooks.js";
import { lockFile, readLock, rawHash, type Lock } from "./lock.js";
import { detectProfile, extractBlock, readStoredProfile, type Fact } from "./profile.js";
import { kitPath } from "./paths.js";

type BlockStatus = "matches" | "edited" | "missing" | "unknown";
type GateStatus = "not installed" | "installed, not wired into Claude Code" | "on";
export type Gate = { name: string; status: GateStatus; file: string; configuration: Record<string, unknown>; fix?: string; todo?: string[] };
export type AuditReport = {
  kit: string;
  profile: { facts: Fact[]; warnings: string[]; drift: { added: Fact[]; removed: Fact[] | null }; block: BlockStatus };
  gates: Gate[];
  health: HealthCheck[];
  context: { installed: boolean; command?: string; group?: string };
};

const settingsFile = ".claude/settings.json";
const contextTool = kitPath("tools/context-audit.mjs");
const factKey = (fact: Fact) => `${fact.category}|${fact.name}|${fact.folder}`;
const isFact = (value: unknown): value is Fact => {
  const fact = value as Partial<Fact> | null;
  return typeof fact === "object" && fact !== null && [fact.category, fact.name, fact.folder].every((part) => typeof part === "string");
};

async function readJson(projectDirectory: string, file: string): Promise<Record<string, unknown> | null> {
  try {
    const parsed = JSON.parse(await readFile(path.join(projectDirectory, file), "utf8"));
    return typeof parsed === "object" && parsed !== null ? parsed : null;
  } catch {
    return null;
  }
}

async function fileExists(projectDirectory: string, file: string): Promise<boolean> {
  try {
    await access(path.join(projectDirectory, file));
    return true;
  } catch {
    return false;
  }
}

async function blockStatus(projectDirectory: string, recordedHash: string | undefined): Promise<BlockStatus> {
  let agents: string;
  try {
    agents = await readFile(path.join(projectDirectory, "AGENTS.md"), "utf8");
  } catch {
    return "missing";
  }
  const block = extractBlock(agents);
  if (block === null) return "missing";
  if (recordedHash === undefined) return "unknown";
  return rawHash(block) === recordedHash ? "matches" : "edited";
}

async function profileSection(projectDirectory: string): Promise<AuditReport["profile"]> {
  const detected = await detectProfile(projectDirectory);
  const stored = await readStoredProfile(projectDirectory);
  const recorded = Array.isArray(stored?.facts) ? stored.facts.filter(isFact) : null;
  const recordedKeys = new Set((recorded ?? []).map(factKey));
  const detectedKeys = new Set(detected.facts.map(factKey));
  return {
    facts: detected.facts,
    warnings: detected.warnings,
    drift: {
      added: recorded === null ? [] : detected.facts.filter((fact) => !recordedKeys.has(factKey(fact))),
      removed: recorded === null ? null : recorded.filter((fact) => !detectedKeys.has(factKey(fact))),
    },
    block: await blockStatus(projectDirectory, stored?.blockSha256),
  };
}

type Settings = { hooks?: Record<string, { hooks?: { command?: string }[] }[]> };

function hookIsWired(settings: Settings | null, command: string): boolean {
  return settings?.hooks?.PreToolUse?.some((entry) => entry.hooks?.some((hook) => hook.command === command)) ?? false;
}

function isInstalled(lock: Lock, group: string): boolean {
  return lock.groups?.includes(group) ?? `${group}/config.json` in lock.files;
}

const count = (value: unknown): number => (Array.isArray(value) ? value.length : 0);

type GateSpec = {
  name: string;
  group: string;
  hook: string;
  configFile: string;
  wiredFix: string;
  configure: (config: Record<string, unknown>) => { configuration: Record<string, unknown>; todo: string[] };
};

const gateSpecs: GateSpec[] = [
  {
    name: "harness",
    group: "harness",
    hook: harnessHookCommand,
    configFile: kitPath("harness/config.json"),
    wiredFix: "npx skills-code-kit update --harness warn (or run `node docs/skills-code-kit/harness/gate.mjs check` from a git hook or CI)",
    configure: (config) => ({ configuration: { enforce: typeof config.enforce === "string" ? config.enforce : "not set" }, todo: [] }),
  },
  {
    name: "guards",
    group: "guards",
    hook: guardsHookCommand,
    configFile: kitPath("guards/config.json"),
    wiredFix: "npx skills-code-kit update --guards",
    configure: (config) => {
      const production = (config.production ?? {}) as Record<string, unknown>;
      const configuration = {
        protectedPaths: count(config.protectedPaths),
        protectedBranches: count(config.protectedBranches),
        productionMarkers: count(production.markers),
        worktreeIsolation: config.worktreeIsolation === true,
      };
      const todo = [
        configuration.protectedPaths === 0 ? 'protectedPaths: the folders your tools must own (migrations, generated code)' : "",
        configuration.protectedBranches === 0 ? "protectedBranches: the branches nobody commits to directly" : "",
        configuration.productionMarkers === 0 ? 'production.markers: the words that name your production cloud targets' : "",
      ].filter(Boolean);
      return { configuration, todo };
    },
  },
  {
    name: "checks",
    group: "checks",
    hook: checksHookCommand,
    configFile: kitPath("checks/config.json"),
    wiredFix: "npx skills-code-kit update --checks",
    configure: (config) => {
      const commands = chosenCommands(config);
      const misshapen = config.checks !== undefined && !Array.isArray(config.checks);
      const todo = misshapen ? ["checks must be a list of commands"] : commands === 0 ? ["checks: the commands that prove a change"] : [];
      return { configuration: { commands }, todo };
    },
  },
];

async function gateSection(projectDirectory: string, lock: Lock): Promise<Gate[]> {
  const settings = (await readJson(projectDirectory, settingsFile)) as Settings | null;
  const gates: Gate[] = [];
  for (const spec of gateSpecs) {
    if (!isInstalled(lock, spec.group)) {
      gates.push({ name: spec.name, status: "not installed", file: spec.configFile, configuration: {}, fix: `npx skills-code-kit install --groups ${spec.group}` });
      continue;
    }
    const config = await readJson(projectDirectory, spec.configFile);
    const read = config === null ? { configuration: { unreadable: `${spec.configFile} could not be read` }, todo: [] } : spec.configure(config);
    const wired = hookIsWired(settings, spec.hook);
    const fix = wired ? undefined : lock.groups?.length ? spec.wiredFix : "npx skills-code-kit install";
    gates.push({
      name: spec.name,
      file: spec.configFile,
      status: wired ? "on" : "installed, not wired into Claude Code",
      configuration: read.configuration,
      ...(fix ? { fix } : {}),
      ...(read.todo.length > 0 ? { todo: read.todo.map((item) => `${spec.configFile} ${item}`) } : {}),
    });
  }
  return gates;
}

export async function buildAudit(projectDirectory: string, runningVersion: string): Promise<AuditReport | null> {
  const lock = await readLock(projectDirectory);
  const health = await kitHealth(projectDirectory, runningVersion);
  if (!lock || !health) return null;
  const installed = await fileExists(projectDirectory, contextTool);
  return {
    kit: runningVersion,
    profile: await profileSection(projectDirectory),
    gates: await gateSection(projectDirectory, lock),
    health,
    context: installed ? { installed, command: `node ${contextTool}` } : { installed, group: "context-audit" },
  };
}

const factLine = (fact: Fact) => `${fact.name} (${fact.category}): ${fact.evidence}`;

const blockText: Record<BlockStatus, string> = {
  matches: "The Detected Project block in AGENTS.md matches what the kit generated.",
  edited: "The Detected Project block in AGENTS.md was edited by you.",
  missing: "The Detected Project block is missing from AGENTS.md.",
  unknown: "The Detected Project block in AGENTS.md exists, but there is no record of what the kit generated to compare it with.",
};

const label = (key: string) => (key === "productionMarkers" ? "production markers" : key);

function gateLines(gate: Gate): string[] {
  const lines = [`  ${gate.status === "on" ? "✓" : "–"} ${gate.name}: ${gate.status}`];
  if (typeof gate.configuration.unreadable === "string") lines.push(`      ${gate.configuration.unreadable}`);
  else if (gate.status !== "not installed") {
    const values = Object.entries(gate.configuration).map(([key, value]) => `${label(key)}: ${String(value)}`);
    lines.push(`      ${values.join(", ")} (${gate.file})`);
  }
  if (gate.fix) lines.push(`      fix: ${gate.fix}`);
  for (const item of gate.todo ?? []) lines.push(`      to configure: ${item}`);
  return lines;
}

export function auditText(report: AuditReport): string[] {
  const { profile } = report;
  const lines = [`Audit (skills-code-kit ${report.kit})`, "", "Project profile"];
  lines.push(...(profile.facts.length === 0 ? ["  Nothing was detected."] : profile.facts.map((fact) => `  ${factLine(fact)}`)));
  for (const warning of profile.warnings) lines.push(`  warning: ${warning}`);
  if (profile.drift.removed === null) {
    lines.push("  There is no record to compare with, so changes since the last install cannot be listed.");
  } else if (profile.drift.added.length + profile.drift.removed.length > 0) {
    if (profile.drift.added.length > 0) lines.push(`  new since install: ${profile.drift.added.map((fact) => fact.name).join(", ")}`);
    if (profile.drift.removed.length > 0) lines.push(`  no longer found: ${profile.drift.removed.map((fact) => fact.name).join(", ")}`);
    lines.push("      fix: npx skills-code-kit update (the kit keeps an AGENTS.md you edited: add the lines yourself, or run npx skills-code-kit update --overwrite)");
  }
  lines.push(`  ${blockText[profile.block]}`, "", "Gates");
  for (const gate of report.gates) lines.push(...gateLines(gate));
  lines.push("", "Kit health", ...healthLines(report.health).map((line) => `  ${line}`), "", "Startup context");
  lines.push(
    report.context.installed
      ? `  Measure it with: ${report.context.command} (audit does not run it).`
      : `  Not installed. Add it with: npx skills-code-kit install --groups ${report.context.group}`,
  );
  return lines;
}

// Prints the report and returns the exit code: 0 when it printed and no health
// check failed, 1 when one failed, 2 when there is no install to audit.
export async function runAudit(projectDirectory: string, runningVersion: string, json: boolean): Promise<number> {
  const report = await buildAudit(projectDirectory, runningVersion);
  if (report === null) {
    console.error(`audit: no install found (${lockFile}). Run \`npx skills-code-kit\` to install the kit.`);
    return 2;
  }
  if (json) console.log(JSON.stringify(report, null, 2));
  else for (const line of auditText(report)) console.log(line);
  return report.health.every((check) => check.ok) ? 0 : 1;
}
