// `skills-code-kit doctor`: kit health. It checks that the kit installed in this
// project still works: the lock, the installed files, the hooks the install
// added, the configuration files, and the kit version. It only reads, and it
// never uses the network. (tools/doctor.mjs, installed in projects, checks the
// machine; this checks the kit.)

import { readFile } from "node:fs/promises";
import path from "node:path";
import { hashFile, lockFile, readLock, type Lock } from "./lock.js";

export type HealthCheck = { name: string; ok: boolean; skipped?: boolean; detail: string; fix?: string };

const settingsFile = ".claude/settings.json";

export function compareVersions(a: string, b: string): number {
  const parse = (version: string) => version.split("-")[0].split(".").map((part) => Number(part) || 0);
  const [left, right] = [parse(a), parse(b)];
  for (let index = 0; index < Math.max(left.length, right.length); index += 1) {
    const difference = (left[index] ?? 0) - (right[index] ?? 0);
    if (difference !== 0) return Math.sign(difference);
  }
  return 0;
}

function installCommand(lock: Lock): string {
  return lock.groups?.length ? "npx skills-code-kit update" : "npx skills-code-kit install";
}

async function missingFiles(projectDirectory: string, lock: Lock): Promise<string[]> {
  const missing: string[] = [];
  for (const file of Object.keys(lock.files)) {
    if ((await hashFile(path.join(projectDirectory, file))) === null) missing.push(file);
  }
  return missing;
}

type Settings = { hooks?: Record<string, { hooks?: { command?: string }[] }[]> };

async function readSettings(projectDirectory: string): Promise<Settings | "invalid" | null> {
  let text: string;
  try {
    text = await readFile(path.join(projectDirectory, settingsFile), "utf8");
  } catch {
    return null;
  }
  try {
    return JSON.parse(text) as Settings;
  } catch {
    return "invalid";
  }
}

function hookCheck(lock: Lock, settings: Settings | "invalid" | null): HealthCheck {
  const name = "Hooks the install added";
  if (lock.hooks === undefined) {
    return { name, ok: true, skipped: true, detail: "skipped: this install did not record its hooks; rerun the install to record them" };
  }
  if (lock.hooks.length === 0) return { name, ok: true, detail: "none were added" };
  if (settings === "invalid") {
    return { name, ok: false, detail: `${settingsFile} is not valid JSON`, fix: `fix the JSON syntax in ${settingsFile}, then run \`npx skills-code-kit doctor\` again` };
  }
  const missing = lock.hooks.filter(
    (hook) => !settings?.hooks?.[hook.event]?.some((entry) => entry.hooks?.some((candidate) => candidate.command === hook.command)),
  );
  if (missing.length === 0) return { name, ok: true, detail: `${lock.hooks.length} present in ${settingsFile}` };
  return {
    name,
    ok: false,
    detail: `missing from ${settingsFile}: ${missing.map((hook) => `${hook.event} ${hook.command}`).join("; ")}`,
    fix: `${installCommand(lock)} (it adds again the hooks you accepted at install)`,
  };
}

async function unparsableConfigs(projectDirectory: string, lock: Lock): Promise<string[]> {
  const broken: string[] = [];
  for (const file of Object.keys(lock.files).filter((name) => name.endsWith(".json"))) {
    try {
      JSON.parse(await readFile(path.join(projectDirectory, file), "utf8"));
    } catch (error) {
      // A missing file is reported by the files check, not here.
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") broken.push(file);
    }
  }
  return broken;
}

export async function kitHealth(projectDirectory: string, runningVersion: string): Promise<HealthCheck[] | null> {
  const lock = await readLock(projectDirectory);
  if (!lock) return null;

  const checks: HealthCheck[] = [{ name: "Install lock", ok: true, detail: `${lockFile}, ${Object.keys(lock.files).length} files` }];

  const missing = await missingFiles(projectDirectory, lock);
  checks.push(
    missing.length === 0
      ? { name: "Installed files", ok: true, detail: "all present" }
      : { name: "Installed files", ok: false, detail: `missing: ${missing.join(", ")}`, fix: installCommand(lock) },
  );

  checks.push(hookCheck(lock, await readSettings(projectDirectory)));

  const broken = await unparsableConfigs(projectDirectory, lock);
  checks.push(
    broken.length === 0
      ? { name: "Configuration files", ok: true, detail: "all parse" }
      : { name: "Configuration files", ok: false, detail: `not valid JSON: ${broken.join(", ")}`, fix: `fix the JSON syntax, or restore the file with ${installCommand(lock)} --overwrite` },
  );

  checks.push(
    compareVersions(lock.version, runningVersion) < 0
      ? { name: "Kit version", ok: true, detail: `installed ${lock.version}, running ${runningVersion}`, fix: `${installCommand(lock)} updates the files nobody changed` }
      : { name: "Kit version", ok: true, detail: `installed ${lock.version}, running ${runningVersion}` },
  );
  return checks;
}

// One line per check, and one more under a failed check for its fix.
export function healthLines(checks: HealthCheck[]): string[] {
  return checks.flatMap((check) => [
    `${check.skipped ? "–" : check.ok ? "✓" : "✗"} ${check.name}: ${check.detail}`,
    ...(check.fix ? [`    fix: ${check.fix}`] : []),
  ]);
}

// Prints the report and returns the exit code: 0 healthy, 1 a check failed,
// 2 when there is no install to check.
export async function runKitHealth(projectDirectory: string, runningVersion: string, json: boolean): Promise<number> {
  const checks = await kitHealth(projectDirectory, runningVersion);
  if (checks === null) {
    console.error(`doctor: no install found (${lockFile}). Run \`npx skills-code-kit\` to install the kit.`);
    return 2;
  }

  if (json) {
    console.log(JSON.stringify({ kit: runningVersion, checks }, null, 2));
  } else {
    console.log(`Kit health (skills-code-kit ${runningVersion})\n`);
    for (const line of healthLines(checks)) console.log(line);
  }
  return checks.every((check) => check.ok) ? 0 : 1;
}
