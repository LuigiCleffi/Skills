import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import { codeBlocks } from "../scripts/code-blocks.mjs";
import { repoDirectory, templateDirectory } from "./helpers.mjs";

// ROOT-04 in AGENTS.md: every code block in a template names its language.
// An agent translates an example into the project's language (AGENTS.md,
// Project Languages) only when it can tell the example is in another one; an
// unlabeled Python class read as pseudocode ended up in a TypeScript project.

function markdownFiles(folder) {
  return readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(folder, entry.name);
    if (entry.isDirectory()) return markdownFiles(full);
    return entry.name.endsWith(".md") ? [full] : [];
  });
}

describe("every code block in the templates names its language", () => {
  for (const folder of ["templates", "skills"]) {
    it(folder, () => {
      const unlabeled = markdownFiles(path.join(repoDirectory, folder)).flatMap((file) =>
        codeBlocks(readFileSync(file, "utf8"))
          .filter((block) => block.language === "")
          .map((block) => `${path.relative(repoDirectory, file)}:${block.line}`),
      );
      assert.deepEqual(unlabeled, [], "add the language after the opening fence (```python, ```ts, ```text for trees and plain output)");
    });
  }
});

describe("code blocks", () => {
  it("are found the CommonMark way: an inner fence with a language does not close the outer block", () => {
    const blocks = codeBlocks(["```markdown", "```ts", "const a = 1;", "```", "after"].join("\n"));
    assert.deepEqual(blocks, [{ line: 1, language: "markdown", code: "```ts\nconst a = 1;" }]);
  });
});

describe("libraries with examples in other languages", () => {
  for (const library of ["CleanCode", "TDD", "BDD", "DDD", "DevOps", "LLM", "DBA"]) {
    it(`${library} tells the agent to translate them into the project's language`, () => {
      const readme = readFileSync(path.join(templateDirectory, library, "README.md"), "utf8");
      assert.match(readme, /translate it into the project's language/);
    });
  }
});
