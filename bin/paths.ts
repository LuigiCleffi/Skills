// Where the kit's files live in a project. Everything the kit installs goes
// under docs/skills-code-kit/, so the project root keeps only the project.
// Template files under templates/docs/ are seeds for the project's own
// records (docs/design-system/, docs/qa/), and those under .claude/ and
// .github/ are read there by the tools, so all of them keep their path.
//
// Templates name each other by their template path (`actions/dev.md`,
// `harness/gate.mjs`). Installed Markdown names them by their installed path
// (`docs/skills-code-kit/actions/dev.md`), so an agent reading it from the
// project root finds the file at the path it reads.

import path from "node:path";

export const kitDirectory = "docs/skills-code-kit";

// The root layout before 1.18.0, which `update` moves into kitDirectory.
export const legacyKitStateDirectory = ".skills-code-kit";
export const legacyDesignDirectory = "docs/design";
export const designSystemDirectory = "docs/design-system";

export function kitPath(relative: string): string {
  return path.posix.join(kitDirectory, relative);
}

export function installedPath(templateFile: string): string {
  return templateFile.startsWith("docs/") || templateFile.startsWith(".") ? templateFile : kitPath(templateFile);
}

// A path-like word: segments joined by "/", not preceded by a character that
// would make it part of a longer path, URL, or relative link (`../`, `./`).
const pathWord = /(?<![\w@./-])((?:[A-Za-z0-9_][\w.-]*\/)+[\w-]*(?:\.[\w-]+)*\/?)/g;

// Rewrites each template path in the text to its installed path. Only exact
// template files and folders are rewritten, so `actions/checkout@v4` (GitHub
// Actions) or `BDD/DDD` stay as written.
export function withInstalledPaths(text: string, templateFiles: ReadonlySet<string>): string {
  const templateFolders = new Set<string>();
  for (const file of templateFiles) {
    for (let folder = path.posix.dirname(file); folder !== "."; folder = path.posix.dirname(folder)) templateFolders.add(folder);
  }

  return text.replace(pathWord, (word) => {
    const bare = word.endsWith("/") ? word.slice(0, -1) : word;
    if (bare.startsWith("docs/")) return word;
    if (templateFiles.has(bare) || templateFolders.has(bare)) return kitPath(bare) + (word.endsWith("/") ? "/" : "");
    return word;
  });
}
