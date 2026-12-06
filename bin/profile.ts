// The project profile: what the project is built with, detected from its
// manifest and configuration files only (ADR-0002). It reads files; it never
// runs project code, a package manager, or the network. Every fact carries the
// file that proved it, and a fact without evidence is not reported.
//
// All detection rules are the one table below: a dependency name or a file
// name mapped to a fact. Adding a tool is adding a row.

import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { rawHash } from "./lock.js";
import { candidateFolders } from "./languages.js";

export type Category =
  | "framework"
  | "database access"
  | "test runner"
  | "linter"
  | "formatter"
  | "type checker"
  | "package manager"
  | "continuous integration";

export type Fact = { category: Category; name: string; folder: string; evidence: string };
export type Profile = { facts: Fact[]; warnings: string[] };
export type SuggestedCheck = { name: string; command: string; when?: string[] };

type Rule = {
  category: Category;
  name: string;
  // package.json dependencies, devDependencies, or peerDependencies.
  packages?: string[];
  // Dependency names in pyproject.toml, requirements.txt, Pipfile, or setup.py.
  python?: string[];
  // Text inside those Python files that is not a dependency name.
  pythonText?: string[];
  // Text inside pom.xml, build.gradle, or build.gradle.kts.
  java?: string[];
  // File names in the module folder; "*" matches within one name, and a name
  // with folders (".github/workflows/*") is looked up from the module folder.
  files?: string[];
};

const rules: Rule[] = [
  { category: "framework", name: "Next.js", packages: ["next"], files: ["next.config.*"] },
  { category: "framework", name: "React", packages: ["react"] },
  { category: "framework", name: "Express", packages: ["express"] },
  { category: "framework", name: "NestJS", packages: ["@nestjs/core"] },
  { category: "framework", name: "Django", python: ["django"] },
  { category: "framework", name: "FastAPI", python: ["fastapi"] },
  { category: "framework", name: "Flask", python: ["flask"] },
  { category: "framework", name: "Spring Boot", java: ["spring-boot"] },

  { category: "database access", name: "Prisma", packages: ["prisma", "@prisma/client"], files: ["prisma/schema.prisma"] },
  { category: "database access", name: "Drizzle", packages: ["drizzle-orm", "drizzle-kit"], files: ["drizzle.config.*"] },
  { category: "database access", name: "SQLAlchemy", python: ["sqlalchemy"] },
  { category: "database access", name: "Hibernate", java: ["hibernate"] },

  { category: "test runner", name: "Jest", packages: ["jest"], files: ["jest.config.*"] },
  { category: "test runner", name: "Vitest", packages: ["vitest"], files: ["vitest.config.*"] },
  { category: "test runner", name: "pytest", python: ["pytest"], files: ["pytest.ini"] },
  { category: "test runner", name: "JUnit", java: ["junit"] },

  { category: "linter", name: "ESLint", packages: ["eslint"], files: ["eslint.config.*", ".eslintrc*"] },
  { category: "linter", name: "Biome", packages: ["@biomejs/biome"], files: ["biome.json", "biome.jsonc"] },
  { category: "linter", name: "Ruff", python: ["ruff"], files: ["ruff.toml", ".ruff.toml"] },
  { category: "linter", name: "Checkstyle", java: ["checkstyle"], files: ["checkstyle.xml"] },

  { category: "formatter", name: "Prettier", packages: ["prettier"], files: [".prettierrc*", "prettier.config.*"] },
  { category: "formatter", name: "Black", python: ["black"] },

  { category: "type checker", name: "TypeScript", packages: ["typescript"], files: ["tsconfig.json"] },
  { category: "type checker", name: "mypy", python: ["mypy"], files: ["mypy.ini"] },

  { category: "package manager", name: "npm", files: ["package-lock.json"] },
  { category: "package manager", name: "pnpm", files: ["pnpm-lock.yaml"] },
  { category: "package manager", name: "yarn", files: ["yarn.lock"] },
  { category: "package manager", name: "pip", files: ["requirements.txt"] },
  { category: "package manager", name: "Poetry", pythonText: ["[tool.poetry]"], files: ["poetry.lock"] },
  { category: "package manager", name: "uv", files: ["uv.lock"] },
  { category: "package manager", name: "Maven", files: ["pom.xml"] },
  { category: "package manager", name: "Gradle", files: ["build.gradle", "build.gradle.kts"] },

  { category: "continuous integration", name: "GitHub Actions", files: [".github/workflows/*"] },
  { category: "continuous integration", name: "GitLab CI", files: [".gitlab-ci.yml"] },
  { category: "continuous integration", name: "CircleCI", files: [".circleci/config.yml"] },
];

const pythonManifests = ["pyproject.toml", "requirements.txt", "Pipfile", "setup.py"];
const javaManifests = ["pom.xml", "build.gradle", "build.gradle.kts"];
const categoryOrder: Category[] = [
  "framework",
  "database access",
  "test runner",
  "linter",
  "formatter",
  "type checker",
  "package manager",
  "continuous integration",
];

async function readText(file: string): Promise<string | null> {
  try {
    return await readFile(file, "utf8");
  } catch {
    return null;
  }
}

async function namesIn(folder: string): Promise<string[]> {
  try {
    return (await readdir(folder)).sort();
  } catch {
    return [];
  }
}

function globMatches(pattern: string, name: string): boolean {
  const source = pattern.split("*").map((part) => part.replace(/[.+?^${}()|[\]\\]/g, "\\$&")).join("[^/]*");
  return new RegExp(`^${source}$`).test(name);
}

// The first file below the module folder that the pattern names, or null.
async function findFile(folder: string, pattern: string): Promise<string | null> {
  const directory = path.posix.dirname(pattern);
  const names = await namesIn(directory === "." ? folder : path.join(folder, directory));
  const match = names.find((name) => globMatches(path.posix.basename(pattern), name));
  return match === undefined ? null : path.posix.join(directory, match);
}

function mentions(text: string, name: string): boolean {
  const escaped = name.replace(/[.+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(^|[^\\w.-])${escaped}($|[^\\w-])`, "i").test(text);
}

type Manifest = { packages: Set<string>; python: Map<string, string>; java: Map<string, string> };

async function readManifests(folder: string, relative: (file: string) => string, warnings: string[]): Promise<Manifest> {
  const manifest: Manifest = { packages: new Set(), python: new Map(), java: new Map() };
  const names = await namesIn(folder);

  if (names.includes("package.json")) {
    try {
      const parsed = JSON.parse(await readFile(path.join(folder, "package.json"), "utf8"));
      for (const group of ["dependencies", "devDependencies", "peerDependencies"]) {
        for (const name of Object.keys(parsed?.[group] ?? {})) manifest.packages.add(name);
      }
    } catch {
      warnings.push(`${relative("package.json")} could not be read, so it contributed no facts.`);
    }
  }
  for (const [files, texts] of [[pythonManifests, manifest.python], [javaManifests, manifest.java]] as const) {
    for (const file of files.filter((name) => names.includes(name))) {
      const text = await readText(path.join(folder, file));
      if (text === null) warnings.push(`${relative(file)} could not be read, so it contributed no facts.`);
      else texts.set(file, text.toLowerCase());
    }
  }
  return manifest;
}

// The file that proves the rule in this module folder, or null.
async function evidenceFor(rule: Rule, folder: string, manifest: Manifest): Promise<string | null> {
  if (manifest.packages.size > 0 && rule.packages?.some((name) => manifest.packages.has(name))) return "package.json";
  for (const [file, text] of manifest.python) {
    if (rule.python?.some((name) => mentions(text, name)) || rule.pythonText?.some((part) => text.includes(part))) return file;
  }
  for (const [file, text] of manifest.java) {
    if (rule.java?.some((part) => text.includes(part))) return file;
  }
  for (const pattern of rule.files ?? []) {
    const found = await findFile(folder, pattern);
    if (found !== null) return found;
  }
  return null;
}

export async function detectProfile(projectDirectory: string): Promise<Profile> {
  const facts: Fact[] = [];
  const warnings: string[] = [];

  for (const moduleFolder of await candidateFolders(projectDirectory)) {
    const folder = path.join(projectDirectory, moduleFolder);
    const relative = (file: string) => (moduleFolder === "." ? file : path.posix.join(moduleFolder, file));
    const manifest = await readManifests(folder, relative, warnings);
    for (const rule of rules) {
      const evidence = await evidenceFor(rule, folder, manifest);
      if (evidence !== null) facts.push({ category: rule.category, name: rule.name, folder: moduleFolder, evidence: relative(evidence) });
    }
  }
  return { facts, warnings };
}

export const profileStart = "<!-- skills-code-kit:profile:start -->";
export const profileEnd = "<!-- skills-code-kit:profile:end -->";

// The block that goes into AGENTS.md, between markers, with no trailing newline.
export function profileBlock(profile: Profile): string {
  const lead = "Detected from the project's manifest and configuration files when the kit was installed. Each line names the file that shows it.";
  const body =
    profile.facts.length === 0
      ? `Nothing was detected when the kit was installed. Ask the engineer what the project is built with, then list it here.`
      : [...profile.facts]
          .sort((a, b) => categoryOrder.indexOf(a.category) - categoryOrder.indexOf(b.category))
          .map((fact) => `- **${fact.name}** (${fact.category}): \`${fact.evidence}\``)
          .join("\n");
  const tail = "Follow these choices instead of introducing an alternative. If a line is wrong or something is missing, edit this block: the kit keeps your edit when it is run again.";
  return `${profileStart}\n## Detected Project\n\n${lead}\n\n${body}\n\n${tail}\n${profileEnd}`;
}

export function extractBlock(content: string): string | null {
  const start = content.indexOf(profileStart);
  const end = content.indexOf(profileEnd);
  return start === -1 || end === -1 || end < start ? null : content.slice(start, end + profileEnd.length);
}

export const profileFile = ".skills-code-kit/profile.json";

type StoredProfile = { facts?: Fact[]; blockSha256?: string };

export async function readStoredProfile(projectDirectory: string): Promise<StoredProfile | null> {
  const text = await readText(path.join(projectDirectory, profileFile));
  try {
    return text === null ? null : (JSON.parse(text) as StoredProfile);
  } catch {
    return null;
  }
}

// The block to put in AGENTS.md: the one on disk when someone edited it since
// the kit generated it (FR-007), otherwise the freshly generated one. Passing
// null as `keepAgainst` (--overwrite) always takes the fresh block.
export async function blockToWrite(
  projectDirectory: string,
  keepAgainst: string | null,
  fresh: string,
): Promise<{ block: string; kept: boolean }> {
  const existing = extractBlock((await readText(path.join(projectDirectory, "AGENTS.md"))) ?? "");
  if (keepAgainst === null || existing === null || existing === fresh) return { block: fresh, kept: false };
  const stored = await readStoredProfile(projectDirectory);
  return stored?.blockSha256 === rawHash(existing)
    ? { block: fresh, kept: false }
    : { block: existing, kept: true };
}

// Written after the install: the facts for tools, and the hash of the block the
// kit generated, so the next run can tell an edit from its own output.
export function profileJson(profile: Profile, writtenBlock: string | null, previousHash?: string): string {
  const blockSha256 = writtenBlock === null ? previousHash : rawHash(writtenBlock);
  return `${JSON.stringify({ version: 1, facts: profile.facts, blockSha256 }, null, 2)}\n`;
}

const placeholderTest = /no test specified|^\s*echo\b/i;

async function scriptsOf(folder: string): Promise<Record<string, string>> {
  try {
    const parsed = JSON.parse((await readText(path.join(folder, "package.json"))) ?? "");
    return typeof parsed?.scripts === "object" && parsed.scripts !== null ? parsed.scripts : {};
  } catch {
    return {};
  }
}

// Test, lint, and type-check commands the project's own files already define,
// to offer for checks/config.json. Nothing is guessed that no file shows.
export async function suggestChecks(projectDirectory: string, profile: Profile): Promise<SuggestedCheck[]> {
  const suggestions: SuggestedCheck[] = [];

  for (const moduleFolder of await candidateFolders(projectDirectory)) {
    const root = moduleFolder === ".";
    const label = (name: string) => (root ? name : `${name} (${moduleFolder})`);
    const has = (name: string) => profile.facts.some((fact) => fact.folder === moduleFolder && fact.name === name);
    const add = (name: string, command: string) =>
      suggestions.push({ name: label(name), command, ...(root ? {} : { when: [`${moduleFolder}/**`] }) });
    const npm = (script: string) => {
      const run = script === "test" ? "test" : `run ${script}`;
      return root ? `npm ${run}` : `npm --prefix ${moduleFolder} ${run}`;
    };
    const inFolder = (command: string) => (root ? command : `cd ${moduleFolder} && ${command}`);

    const scripts = await scriptsOf(path.join(projectDirectory, moduleFolder));
    if (typeof scripts.test === "string" && !placeholderTest.test(scripts.test)) add("tests", npm("test"));
    if (typeof scripts.lint === "string") add("lint", npm("lint"));
    if (typeof scripts.typecheck === "string") add("typecheck", npm("typecheck"));

    if (has("pytest")) add("tests", inFolder("pytest"));
    if (has("Ruff")) add("lint", inFolder("ruff check"));
    if (has("mypy")) add("typecheck", inFolder("mypy ."));

    if (has("Maven")) add("tests", root ? "mvn test" : `mvn -f ${moduleFolder}/pom.xml test`);
    else if (has("Gradle")) add("tests", root ? "./gradlew test" : `./gradlew -p ${moduleFolder} test`);
  }
  return suggestions;
}
