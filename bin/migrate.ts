// Moves an install made before 1.18.0, which put the kit's folders at the
// project root (actions/, harness/, tools/, ...) and its records in
// .skills-code-kit/, into docs/skills-code-kit/. The design rules move from
// docs/design/ to docs/design-system/.
//
// Every file the lock names is moved, edited or not, and keeps its hash under
// its new path: the update that follows then replaces the untouched ones and
// keeps the edited ones, as it does for any install.

import { existsSync } from "node:fs";
import { mkdir, readdir, readFile, rename, rm, rmdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { lockFile, type Lock } from "./lock.js";
import { designSystemDirectory, installedPath, kitDirectory, legacyDesignDirectory, legacyKitStateDirectory } from "./paths.js";

export type Move = { from: string; to: string };
export type LayoutMove = { moves: Move[]; kept: string[]; hooks: number };

const legacyLockFile = path.posix.join(legacyKitStateDirectory, "lock.json");
const legacyProfileFile = path.posix.join(legacyKitStateDirectory, "profile.json");
// A hook command names the project as "$CLAUDE_PROJECT_DIR"; inside the JSON
// of .claude/settings.json its quotes are escaped.
const legacyHookPath = /(\$CLAUDE_PROJECT_DIR\\?"\/)(harness|guards|tools|checks)\//g;

export function hasRootLayout(projectDirectory: string): boolean {
  return existsSync(path.join(projectDirectory, legacyLockFile)) && !existsSync(path.join(projectDirectory, lockFile));
}

// Where a file of the root layout goes in the new one. Generated files at the
// root (AGENTS.md) or in a tool's folder (.claude/) stay.
export function newLocation(file: string): string {
  if (!file.includes("/")) return file;
  if (file === legacyDesignDirectory || file.startsWith(`${legacyDesignDirectory}/`)) {
    return designSystemDirectory + file.slice(legacyDesignDirectory.length);
  }
  return installedPath(file);
}

// The moves the root layout needs, without making them. A file whose new
// path is already taken stays where it is and is listed as kept.
export async function planLayoutMove(projectDirectory: string): Promise<LayoutMove | null> {
  if (!hasRootLayout(projectDirectory)) return null;
  const lock = JSON.parse(await readFile(path.join(projectDirectory, legacyLockFile), "utf8")) as Lock;
  const moves: Move[] = [];
  const kept: string[] = [];
  const planned = new Set<string>();
  const consider = (from: string) => {
    const to = newLocation(from);
    if (to === from || planned.has(from) || !existsSync(path.join(projectDirectory, from))) return;
    planned.add(from);
    if (existsSync(path.join(projectDirectory, to))) kept.push(from);
    else moves.push({ from, to });
  };
  for (const file of Object.keys(lock.files ?? {})) consider(file);
  // The project's own files in docs/design/ (BEHAVIOR.md, mockups) move too.
  for (const file of await listFiles(projectDirectory, legacyDesignDirectory)) consider(file);
  const settings = await readSettings(projectDirectory);
  const hooks = settings?.match(legacyHookPath)?.length ?? 0;
  return { moves, kept, hooks };
}

export async function moveRootLayout(projectDirectory: string): Promise<LayoutMove | null> {
  const plan = await planLayoutMove(projectDirectory);
  if (!plan) return null;
  const lock = JSON.parse(await readFile(path.join(projectDirectory, legacyLockFile), "utf8")) as Lock;

  for (const { from, to } of plan.moves) {
    await mkdir(path.dirname(path.join(projectDirectory, to)), { recursive: true });
    await rename(path.join(projectDirectory, from), path.join(projectDirectory, to));
  }

  const files: Record<string, string> = {};
  for (const [file, hash] of Object.entries(lock.files ?? {})) {
    files[plan.kept.includes(file) ? file : newLocation(file)] = hash;
  }
  const hooks = lock.hooks?.map((hook) => ({ ...hook, command: hook.command.replace(legacyHookPath, `$1${kitDirectory}/$2/`) }));
  await mkdir(path.join(projectDirectory, kitDirectory), { recursive: true });
  await writeFile(path.join(projectDirectory, lockFile), `${JSON.stringify({ ...lock, files, ...(hooks ? { hooks } : {}) }, null, 2)}\n`);
  await rm(path.join(projectDirectory, legacyLockFile));
  await moveIfPresent(projectDirectory, legacyProfileFile, path.posix.join(kitDirectory, "profile.json"));

  const settings = await readSettings(projectDirectory);
  if (settings && plan.hooks > 0) {
    await writeFile(path.join(projectDirectory, ".claude", "settings.json"), settings.replace(legacyHookPath, `$1${kitDirectory}/$2/`));
  }

  await removeEmptyFolders(projectDirectory, [...plan.moves.map((move) => move.from), legacyLockFile]);
  return plan;
}

async function listFiles(projectDirectory: string, folder: string): Promise<string[]> {
  let entries;
  try {
    entries = await readdir(path.join(projectDirectory, folder), { withFileTypes: true });
  } catch {
    return [];
  }
  const files: string[] = [];
  for (const entry of entries) {
    const relative = path.posix.join(folder, entry.name);
    if (entry.isDirectory()) files.push(...(await listFiles(projectDirectory, relative)));
    else files.push(relative);
  }
  return files;
}

async function readSettings(projectDirectory: string): Promise<string | null> {
  try {
    return await readFile(path.join(projectDirectory, ".claude", "settings.json"), "utf8");
  } catch {
    return null;
  }
}

async function moveIfPresent(projectDirectory: string, from: string, to: string): Promise<void> {
  if (!existsSync(path.join(projectDirectory, from)) || existsSync(path.join(projectDirectory, to))) return;
  await rename(path.join(projectDirectory, from), path.join(projectDirectory, to));
}

// Removes each folder a moved file left behind, and its parents, while they
// are empty. A folder that still holds something stays.
async function removeEmptyFolders(projectDirectory: string, movedFiles: string[]): Promise<void> {
  const folders = new Set<string>();
  for (const file of movedFiles) {
    for (let folder = path.posix.dirname(file); folder !== "." && folder !== "docs"; folder = path.posix.dirname(folder)) folders.add(folder);
  }
  for (const folder of [...folders].sort((a, b) => b.split("/").length - a.split("/").length)) {
    try {
      await rmdir(path.join(projectDirectory, folder));
    } catch {
      // Not empty, or already gone.
    }
  }
}
