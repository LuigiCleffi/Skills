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

type CheckKind = "tests" | "lint" | "typecheck";

type Rule = {
  category: Category;
  name: string;
  // package.json dependencies, devDependencies, or peerDependencies.
  packages?: string[];
  // A package of this name in pyproject.toml, requirements.txt, Pipfile, or
  // setup.py: a dependency, a dependency table key, or a [tool.<name>] section.
  python?: string[];
  // Part of an artifact id or coordinate in pom.xml, build.gradle, or
  // build.gradle.kts, outside comments.
  java?: string[];
  // File names in the module folder; "*" matches within one name, and a name
  // with folders (".github/workflows/*") is looked up from the module folder.
  files?: string[];
  // The command that proves a change with this tool; `folder` is "." at the root.
  check?: { kind: CheckKind; command: (folder: string) => string };
};

const inFolder = (command: string) => (folder: string) => (folder === "." ? command : `cd ${folder} && ${command}`);

const rules: Rule[] = [
  { category: "framework", name: "Next.js", packages: ["next"], files: ["next.config.*"] },
  { category: "framework", name: "React", packages: ["react"] },
  { category: "framework", name: "Express", packages: ["express"] },
  { category: "framework", name: "NestJS", packages: ["@nestjs/core"] },
  { category: "framework", name: "Django", python: ["django"] },
  { category: "framework", name: "FastAPI", python: ["fastapi"] },
  { category: "framework", name: "Flask", python: ["flask"] },
  { category: "framework", name: "Spring Boot", java: ["spring-boot", "springframework.boot"] },

  { category: "database access", name: "Prisma", packages: ["prisma", "@prisma/client"], files: ["prisma/schema.prisma"] },
  { category: "database access", name: "Drizzle", packages: ["drizzle-orm", "drizzle-kit"], files: ["drizzle.config.*"] },
  { category: "database access", name: "SQLAlchemy", python: ["sqlalchemy"] },
  { category: "database access", name: "Hibernate", java: ["hibernate"] },

  { category: "test runner", name: "Jest", packages: ["jest"], files: ["jest.config.*"] },
  { category: "test runner", name: "Vitest", packages: ["vitest"], files: ["vitest.config.*"] },
  { category: "test runner", name: "pytest", python: ["pytest"], files: ["pytest.ini"], check: { kind: "tests", command: inFolder("pytest") } },
  { category: "test runner", name: "JUnit", java: ["junit"] },

  { category: "linter", name: "ESLint", packages: ["eslint"], files: ["eslint.config.*", ".eslintrc*"] },
  { category: "linter", name: "Biome", packages: ["@biomejs/biome"], files: ["biome.json", "biome.jsonc"] },
  { category: "linter", name: "Ruff", python: ["ruff"], files: ["ruff.toml", ".ruff.toml"], check: { kind: "lint", command: inFolder("ruff check") } },
  { category: "linter", name: "Checkstyle", java: ["checkstyle"], files: ["checkstyle.xml"] },

  { category: "formatter", name: "Prettier", packages: ["prettier"], files: [".prettierrc*", "prettier.config.*"] },
  { category: "formatter", name: "Black", python: ["black"] },

  { category: "type checker", name: "TypeScript", packages: ["typescript"], files: ["tsconfig.json"] },
  { category: "type checker", name: "mypy", python: ["mypy"], files: ["mypy.ini"], check: { kind: "typecheck", command: inFolder("mypy .") } },

  { category: "package manager", name: "npm", files: ["package-lock.json"] },
  { category: "package manager", name: "pnpm", files: ["pnpm-lock.yaml"] },
  { category: "package manager", name: "yarn", files: ["yarn.lock"] },
  { category: "package manager", name: "pip", files: ["requirements.txt"] },
  { category: "package manager", name: "Poetry", python: ["poetry"], files: ["poetry.lock"] },
  { category: "package manager", name: "uv", files: ["uv.lock"] },
  { category: "package manager", name: "Maven", files: ["pom.xml"], check: { kind: "tests", command: (folder) => (folder === "." ? "mvn test" : `mvn -f ${folder}/pom.xml test`) } },
  { category: "package manager", name: "Gradle", files: ["build.gradle", "build.gradle.kts"], check: { kind: "tests", command: (folder) => (folder === "." ? "./gradlew test" : `./gradlew -p ${folder} test`) } },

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

// A folder or file name that is safe to print in AGENTS.md and to put in a
// shell command: a repository can hold any name, and these end up in both.
// A name that starts with "-" would be read as an option.
const safeName = /^(?!-)[\w.@+-]+$/;
export const isSafeFolder = (folder: string) => folder.split("/").every((part) => safeName.test(part));

function globMatches(pattern: string, name: string): boolean {
  const source = pattern.split("*").map((part) => part.replace(/[.+?^${}()|[\]\\]/g, "\\$&")).join("[^/]*");
  return new RegExp(`^${source}$`).test(name);
}

// The first file below the module folder that the pattern names, or null.
async function findFile(folder: string, pattern: string): Promise<string | null> {
  const directory = path.posix.dirname(pattern);
  const names = await namesIn(directory === "." ? folder : path.join(folder, directory));
  const match = names.find((name) => safeName.test(name) && globMatches(path.posix.basename(pattern), name));
  return match === undefined ? null : path.posix.join(directory, match);
}

const escapeRegex = (text: string) => text.replace(/[.+?^${}()|[\]\\]/g, "\\$&");

// Comments are not dependencies. A "#" starts a comment unless it is inside quotes.
function withoutHashComments(text: string): string {
  return text
    .split("\n")
    .map((line) => {
      let quote = "";
      for (let index = 0; index < line.length; index += 1) {
        const char = line[index];
        if (quote) quote = char === quote ? "" : quote;
        else if (char === '"' || char === "'") quote = char;
        else if (char === "#") return line.slice(0, index);
      }
      return line;
    })
    .join("\n");
}

const dependencyKeys = "dependencies|requires|install_requires|tests_require|setup_requires|extras_require|dev-dependencies";

// The text from an opening bracket to its closing one; brackets inside quotes
// ("uvicorn[standard]") do not count.
function balancedSpan(text: string, start: number): string {
  let depth = 0;
  let quote = "";
  for (let index = start; index < text.length; index += 1) {
    const char = text[index];
    if (quote) quote = char === quote ? "" : quote;
    else if (char === '"' || char === "'") quote = char;
    else if (char === "[" || char === "{") depth += 1;
    else if ((char === "]" || char === "}") && (depth -= 1) === 0) return text.slice(start, index + 1);
  }
  return text.slice(start);
}

// The lines of tables whose header names dependencies, and the bracketed values
// of dependency keys (`dependencies = [...]`, `install_requires=[...]`).
function dependencyText(body: string): { sections: string[]; arrays: string } {
  const sections: string[] = [];
  let inSection = false;
  for (const line of body.split("\n")) {
    if (/^\s*\[+[^\]"']+\]+\s*$/.test(line)) inSection = /dependenc|packages|requires/i.test(line);
    else if (inSection) sections.push(line);
  }
  const arrays: string[] = [];
  for (const match of body.matchAll(new RegExp(`(?:^|[^\\w-])(?:${dependencyKeys})["']?\\s*[=:(]\\s*`, "gim"))) {
    const start = (match.index ?? 0) + match[0].length;
    if (body[start] === "[" || body[start] === "{") arrays.push(balancedSpan(body, start));
  }
  return { sections, arrays: arrays.join("\n") };
}

// Whether a Python manifest declares the package: a quoted requirement that
// starts with its name ("pytest>=8", "ruff") inside a dependency list, a
// requirements.txt line, a key in a dependencies table, or a [tool.<name>]
// section. A name in a description, a project name, keywords, or a longer
// package name ("flask-cors") is not a declaration.
function declaresPython(file: string, text: string, name: string): boolean {
  const body = withoutHashComments(text);
  const escaped = escapeRegex(name);
  const requirement = `${escaped}(\\[[^\\]]*\\])?\\s*([<>=!~;@].*)?`;
  if (file === "requirements.txt") return new RegExp(`^\\s*${requirement}$`, "im").test(body);
  if (new RegExp(`^\\s*\\[tool\\.${escaped}[.\\]]`, "im").test(body)) return true;
  const { sections, arrays } = dependencyText(body);
  const quoted = new RegExp(`["']\\s*${requirement}["']`, "i");
  if (quoted.test(arrays) || sections.some((line) => quoted.test(line))) return true;
  return sections.some((line) => new RegExp(`^\\s*["']?${escaped}["']?\\s*=`, "i").test(line));
}

// What comes before a quoted Gradle coordinate or plugin id: a dependency
// configuration (implementation, testImplementation, compileOnly, ...), `id`,
// `classpath`, `platform`, or `apply plugin:`, then "(", a space, or ":". An
// assignment such as `description = '...'` has "=" there, so it never matches.
const gradleDeclaration =
  "(?:^|[\\s{;])(?:id|classpath|platform|plugin|[a-z]\\w*(?:Implementation|Api|Only|Runtime|Processor)|api|implementation)(?:\\s*\\(\\s*|:\\s*|\\s+)";

// Whether a Java build file declares a dependency or plugin whose coordinate
// holds the part: inside an artifactId, or a quoted Gradle coordinate or plugin id.
function declaresJava(file: string, text: string, part: string): boolean {
  const escaped = escapeRegex(part);
  if (file === "pom.xml") {
    return new RegExp(`<artifactId>[^<]*${escaped}[^<]*</artifactId>`, "i").test(text.replace(/<!--[\s\S]*?-->/g, ""));
  }
  const body = text.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
  const quoted = `["'][^"']*${escaped}[^"']*["']`;
  return new RegExp(`${gradleDeclaration}${quoted}|^\\s*${escaped}\\s*$`, "im").test(body);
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
      else texts.set(file, text);
    }
  }
  return manifest;
}

// The file that proves the rule in this module folder, or null.
async function evidenceFor(rule: Rule, folder: string, manifest: Manifest): Promise<string | null> {
  if (manifest.packages.size > 0 && rule.packages?.some((name) => manifest.packages.has(name))) return "package.json";
  for (const [file, text] of manifest.python) {
    if (rule.python?.some((name) => declaresPython(file, text, name))) return file;
  }
  for (const [file, text] of manifest.java) {
    if (rule.java?.some((part) => declaresJava(file, text, part))) return file;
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
    if (!isSafeFolder(moduleFolder)) {
      warnings.push(`${moduleFolder} was skipped: its name has characters that are not safe in a command or in AGENTS.md.`);
      continue;
    }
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

// Detection must never stop an install: on an unexpected error the install goes
// on without a profile and says so. `detect` is a parameter so a test can make it fail.
export async function detectProfileSafely(
  projectDirectory: string,
  detect: (projectDirectory: string) => Promise<Profile> = detectProfile,
): Promise<{ profile: Profile | null; messages: string[] }> {
  try {
    const profile = await detect(projectDirectory);
    return { profile, messages: profile.warnings };
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    return { profile: null, messages: [`The project could not be profiled (${reason}), so AGENTS.md has no Detected Project block.`] };
  }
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

export const profileFile = "docs/skills-code-kit/profile.json";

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
): Promise<{ block: string; kept: boolean; unverified?: boolean }> {
  const existing = extractBlock((await readText(path.join(projectDirectory, "AGENTS.md"))) ?? "");
  if (keepAgainst === null || existing === null || existing === fresh) return { block: fresh, kept: false };
  const stored = await readStoredProfile(projectDirectory);
  if (stored?.blockSha256 === rawHash(existing)) return { block: fresh, kept: false };
  // Without a recorded hash the kit cannot tell its own older output from an edit.
  return { block: existing, kept: true, unverified: stored?.blockSha256 === undefined };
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

type Suggestion = { kind: CheckKind; tool: string; command: string };

// Test, lint, and type-check commands the project's own files already define,
// to offer for checks/config.json. Nothing is guessed that no file shows.
export async function suggestChecks(projectDirectory: string, profile: Profile): Promise<SuggestedCheck[]> {
  const suggestions: SuggestedCheck[] = [];

  for (const moduleFolder of await candidateFolders(projectDirectory)) {
    if (!isSafeFolder(moduleFolder)) continue;
    const root = moduleFolder === ".";
    const npm = (script: string) => {
      const run = script === "test" ? "test" : `run ${script}`;
      return root ? `npm ${run}` : `npm --prefix ${moduleFolder} ${run}`;
    };

    const found: Suggestion[] = [];
    const scripts = await scriptsOf(path.join(projectDirectory, moduleFolder));
    if (typeof scripts.test === "string" && !placeholderTest.test(scripts.test)) found.push({ kind: "tests", tool: "npm", command: npm("test") });
    if (typeof scripts.lint === "string") found.push({ kind: "lint", tool: "npm", command: npm("lint") });
    if (typeof scripts.typecheck === "string") found.push({ kind: "typecheck", tool: "npm", command: npm("typecheck") });

    for (const rule of rules) {
      if (rule.check && profile.facts.some((fact) => fact.folder === moduleFolder && fact.name === rule.name)) {
        found.push({ kind: rule.check.kind, tool: rule.name, command: rule.check.command(moduleFolder) });
      }
    }

    for (const { kind, tool, command } of found) {
      const sameKind = found.filter((other) => other.kind === kind).length > 1;
      const qualifiers = [sameKind ? tool : null, root ? null : moduleFolder].filter(Boolean);
      suggestions.push({
        name: qualifiers.length > 0 ? `${kind} (${qualifiers.join(", ")})` : kind,
        command,
        ...(root ? {} : { when: [`${moduleFolder}/**`] }),
      });
    }
  }
  return suggestions;
}
