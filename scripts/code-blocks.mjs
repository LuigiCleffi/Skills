// Finds the fenced code blocks in a Markdown file, following the CommonMark
// rule that a fence opens with an optional info string and closes only on a
// bare fence of the same character. Shared by the code-language test and any
// script that needs the blocks of a template.

const FENCE = /^(\s*)(`{3,}|~{3,})(.*)$/;

export function codeBlocks(markdown) {
  const lines = markdown.split("\n");
  const blocks = [];
  let open = null;
  lines.forEach((line, index) => {
    const match = line.match(FENCE);
    if (!match) {
      if (open) open.body.push(line);
      return;
    }
    const [, , fence, info] = match;
    if (!open) {
      open = { line: index + 1, fence, language: info.trim().split(/\s+/)[0].toLowerCase(), body: [] };
    } else if (fence[0] === open.fence[0] && fence.length >= open.fence.length && info.trim() === "") {
      blocks.push({ line: open.line, language: open.language, code: open.body.join("\n") });
      open = null;
    } else {
      open.body.push(line);
    }
  });
  return blocks;
}
