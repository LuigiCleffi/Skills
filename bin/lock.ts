// The install lock: docs/skills-code-kit/lock.json records the sha256 of every
// file the installer wrote. With it, a rerun updates the files nobody changed
// without asking, asks only about the files someone edited, and
// `skills-code-kit verify` reports installed files that changed since.

import { createHash } from "node:crypto";
import { readFile, mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

export const lockFile = "docs/skills-code-kit/lock.json";

// groups: the instruction groups installed so far, so a rerun with fewer
// groups keeps the others in AGENTS.md. Locks written before 1.3.1 lack it.
// hooks: the Claude Code hooks the installer added, so `doctor` checks only
// those and not hooks the developer declined.
export type RecordedHook = { event: string; command: string };
// answers: what the developer chose at install, keyed by option name, so
// `update` repeats the install without asking (ADR-0003).
export type Answers = Record<string, unknown>;
export type Lock = { version: string; groups?: string[]; hooks?: RecordedHook[]; answers?: Answers; files: Record<string, string> };

// new: not in the project · same: already what would be installed ·
// untouched: unchanged since the last install, safe to update ·
// modified: changed by someone, or installed before the lock existed.
export type FileState = "new" | "same" | "untouched" | "modified";

export function rawHash(content: Buffer | string): string {
  return createHash("sha256").update(content).digest("hex");
}

// The detected-project block in AGENTS.md is the developer's to edit, so the
// lock ignores what is inside its markers: an edit there is not a conflict.
const profileBlockPattern = /<!-- skills-code-kit:profile:start -->[\s\S]*?<!-- skills-code-kit:profile:end -->/;

export function hashContent(content: Buffer | string): string {
  const text = Buffer.isBuffer(content) ? content.toString("utf8") : content;
  return rawHash(profileBlockPattern.test(text) ? text.replace(profileBlockPattern, "<profile block>") : content);
}

export async function hashFile(file: string): Promise<string | null> {
  try {
    return hashContent(await readFile(file));
  } catch {
    return null;
  }
}

export async function readLock(projectDirectory: string): Promise<Lock | null> {
  try {
    const lock = JSON.parse(await readFile(path.join(projectDirectory, lockFile), "utf8")) as Lock;
    return lock && typeof lock.files === "object" ? lock : null;
  } catch {
    return null;
  }
}

const sortedKeys = (values: Answers): Answers => Object.fromEntries(Object.entries(values).sort(([a], [b]) => a.localeCompare(b)));

export async function writeLock(projectDirectory: string, lock: Lock): Promise<void> {
  const sorted = Object.fromEntries(Object.entries(lock.files).sort(([a], [b]) => a.localeCompare(b)));
  await mkdir(path.join(projectDirectory, path.dirname(lockFile)), { recursive: true });
  await writeFile(
    path.join(projectDirectory, lockFile),
    `${JSON.stringify({ version: lock.version, groups: lock.groups ? [...lock.groups].sort() : undefined, hooks: lock.hooks, answers: lock.answers ? sortedKeys(lock.answers) : undefined, files: sorted }, null, 2)}\n`,
    "utf8",
  );
}

export function classify(current: string | null, locked: string | undefined, incoming: string): FileState {
  if (current === null) return "new";
  if (current === incoming) return "same";
  if (locked !== undefined && current === locked) return "untouched";
  return "modified";
}

export type VerifyReport = { missing: string[]; modified: string[]; outdated: string[]; checked: number };

// Compares the project with its lock and, where a template exists, with what
// the running package version would install there.
export async function verifyProject(
  projectDirectory: string,
  installedTemplate: (file: string) => Promise<Buffer | null>,
): Promise<VerifyReport | null> {
  const lock = await readLock(projectDirectory);
  if (!lock) return null;

  const report: VerifyReport = { missing: [], modified: [], outdated: [], checked: 0 };

  for (const [file, locked] of Object.entries(lock.files)) {
    report.checked += 1;
    const current = await hashFile(path.join(projectDirectory, file));
    if (current === null) {
      report.missing.push(file);
      continue;
    }
    if (current !== locked) report.modified.push(file);
    const template = await installedTemplate(file);
    if (template !== null && hashContent(template) !== locked) report.outdated.push(file);
  }

  return report;
}

// Remembers a hook the installer added or found already in place.
export async function recordHook(projectDirectory: string, hook: RecordedHook): Promise<void> {
  const lock = await readLock(projectDirectory);
  if (!lock) return;
  const hooks = lock.hooks ?? [];
  if (hooks.some((known) => known.event === hook.event && known.command === hook.command)) return;
  await writeLock(projectDirectory, { ...lock, hooks: [...hooks, hook] });
}

// Remembers the answers this run resolved, keeping those it did not ask again.
export async function recordAnswers(projectDirectory: string, answers: Answers): Promise<void> {
  const lock = await readLock(projectDirectory);
  if (!lock) return;
  await writeLock(projectDirectory, { ...lock, answers: { ...lock.answers, ...answers } });
}
