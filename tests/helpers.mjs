// Test helpers: each test gets a throwaway project with installed copies of
// the templates it needs, so scripts that locate the project from their own
// path (harness/gate.mjs, guards/guard.mjs) run exactly as installed.

import { spawnSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readdirSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

export const repoDirectory = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const templateDirectory = path.join(repoDirectory, "templates");

const created = [];

// The kit installs its files under docs/skills-code-kit/. Tests name a kit file
// by its template path (`harness/gate.mjs`); this gives its installed path.
export const kitDirectory = "docs/skills-code-kit";
const kitFolders = new Set(readdirSync(templateDirectory).filter((name) => name !== "docs" && !name.startsWith(".")));
export function kitPath(file) {
  return kitFolders.has(file.split("/")[0]) ? path.posix.join(kitDirectory, file) : file;
}

export function makeProject(templateFolders = []) {
  const project = realpathSync(mkdtempSync(path.join(os.tmpdir(), "skills-code-kit-test-")));
  created.push(project);
  for (const folder of templateFolders) {
    cpSync(path.join(templateDirectory, folder), path.join(project, kitPath(folder)), { recursive: true });
  }
  return project;
}

export function write(project, file, content) {
  const target = path.join(project, kitPath(file));
  mkdirSync(path.dirname(target), { recursive: true });
  writeFileSync(target, content);
  return target;
}

export function importFrom(project, file) {
  return import(`${pathToFileURL(path.join(project, kitPath(file))).href}?t=${Date.now()}-${Math.random()}`);
}

export function run(project, script, args = [], input = "", env = {}) {
  const result = spawnSync(process.execPath, [path.join(project, kitPath(script)), ...args], {
    cwd: project,
    input,
    encoding: "utf8",
    env: { ...process.env, HARNESS_GATE: "", ...env },
  });
  return { code: result.status, stdout: result.stdout, stderr: result.stderr };
}

export function git(project, ...args) {
  const result = spawnSync("git", args, { cwd: project, encoding: "utf8" });
  if (result.status !== 0) throw new Error(result.stderr);
  return result.stdout.trim();
}

export function cleanUp() {
  for (const project of created.splice(0)) rmSync(project, { recursive: true, force: true });
}
