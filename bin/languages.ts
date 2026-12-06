// Detects the programming languages a project is written in, from the build
// and package files each ecosystem keeps at the root of a module. The result
// goes into the generated AGENTS.md, so agents write every example in the
// project's own language instead of the language a library chapter uses.

import { readdir, readFile } from "node:fs/promises";
import path from "node:path";

export type DetectedLanguage = { language: string; folders: string[] };

type Marker = { language: string; matches: (files: string[], folder: string) => Promise<boolean> | boolean };

const has = (...names: string[]) => (files: string[]) => names.some((name) => files.includes(name));
const hasSuffix = (...suffixes: string[]) => (files: string[]) =>
  files.some((file) => suffixes.some((suffix) => file.endsWith(suffix)));

async function packageUsesTypeScript(folder: string): Promise<boolean> {
  try {
    const manifest = JSON.parse(await readFile(path.join(folder, "package.json"), "utf8"));
    return Boolean(manifest.dependencies?.typescript || manifest.devDependencies?.typescript);
  } catch {
    return false;
  }
}

// Checked in this order; JavaScript only when TypeScript did not match.
const markers: Marker[] = [
  {
    language: "TypeScript",
    matches: async (files, folder) =>
      files.includes("tsconfig.json") || (files.includes("package.json") && (await packageUsesTypeScript(folder))),
  },
  { language: "JavaScript", matches: has("package.json") },
  { language: "Java", matches: has("pom.xml", "build.gradle") },
  { language: "Kotlin", matches: has("build.gradle.kts") },
  { language: "C#", matches: hasSuffix(".csproj", ".sln") },
  { language: "Go", matches: has("go.mod") },
  { language: "Python", matches: has("pyproject.toml", "requirements.txt", "setup.py", "Pipfile") },
  { language: "Ruby", matches: has("Gemfile") },
  { language: "Rust", matches: has("Cargo.toml") },
  { language: "PHP", matches: has("composer.json") },
  { language: "Dart", matches: has("pubspec.yaml") },
  { language: "Swift", matches: has("Package.swift") },
  { language: "Elixir", matches: has("mix.exs") },
];

// Folders that hold the modules of a monorepo, searched one level down.
const workspaceFolders = ["apps", "packages", "services", "libs", "modules"];
// Folders that are a module themselves in a split client and server layout.
const moduleFolders = ["client", "server", "frontend", "backend", "api", "web", "mobile"];

async function entries(folder: string): Promise<{ files: string[]; folders: string[] }> {
  try {
    const list = await readdir(folder, { withFileTypes: true });
    return {
      files: list.filter((entry) => entry.isFile()).map((entry) => entry.name),
      folders: list.filter((entry) => entry.isDirectory()).map((entry) => entry.name),
    };
  } catch {
    return { files: [], folders: [] };
  }
}

async function languagesOf(folder: string): Promise<string[]> {
  const { files } = await entries(folder);
  const found: string[] = [];
  for (const marker of markers) {
    if (marker.language === "JavaScript" && found.includes("TypeScript")) continue;
    if (await marker.matches(files, folder)) found.push(marker.language);
  }
  return found;
}

export async function candidateFolders(projectDirectory: string): Promise<string[]> {
  const { folders } = await entries(projectDirectory);
  const candidates = ["."];
  for (const name of folders) {
    if (moduleFolders.includes(name)) candidates.push(name);
    if (workspaceFolders.includes(name)) {
      const nested = await entries(path.join(projectDirectory, name));
      candidates.push(...nested.folders.map((child) => `${name}/${child}`));
    }
  }
  return candidates;
}

export async function detectLanguages(projectDirectory: string): Promise<DetectedLanguage[]> {
  const byLanguage = new Map<string, string[]>();
  for (const folder of await candidateFolders(projectDirectory)) {
    for (const language of await languagesOf(path.join(projectDirectory, folder))) {
      byLanguage.set(language, [...(byLanguage.get(language) ?? []), folder]);
    }
  }
  // A JavaScript root that only holds workspace tooling is not the project's
  // language when its modules are TypeScript.
  if (byLanguage.has("TypeScript") && byLanguage.get("JavaScript")?.every((folder) => folder === ".")) {
    byLanguage.delete("JavaScript");
  }
  return [...byLanguage].map(([language, folders]) => ({ language, folders }));
}

// Long monorepos list the first few modules, so the section stays short.
function folderList(folders: string[]): string {
  const shown = folders.slice(0, 6).map((folder) => `\`${folder}\``).join(", ");
  return folders.length > 6 ? `${shown}, and ${folders.length - 6} more` : shown;
}

export function languagesSection(detected: DetectedLanguage[]): string {
  const rules = `Write every code example in the language of the code it is about: in
code, tests, step definitions, and in the records the workflows write
(specs, ADRs, task lists, scenarios, QA reports, review comments). The
instruction libraries show examples in the language of the book each one
comes from (Python, Java, and others). Treat them as illustrations:
translate an example into the project's language and its idioms before
using it, and never copy one in another language into the project.`;

  if (detected.length === 0) {
    return `## Project Languages

No language was detected when the kit was installed. Until the stack is
chosen (in \`actions/architecture.md\` when it is installed), ask the
engineer which language to use before writing any code example, then list
it here.

${rules}

`;
  }

  const list = detected
    .map(({ language, folders }) => `- **${language}:** ${folderList(folders)}`)
    .join("\n");
  return `## Project Languages

Detected from the project's build files when the kit was installed:

${list}

${rules} When the project adds a language or a module, update this list.

`;
}
