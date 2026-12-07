// The commands the installer puts in .claude/settings.json. The installer adds
// them and `audit` looks for them, so both read them from here.

export const harnessHookCommand = 'node "$CLAUDE_PROJECT_DIR"/harness/gate.mjs';
export const guardsHookCommand = 'node "$CLAUDE_PROJECT_DIR"/guards/guard.mjs';
export const briefHookCommand = 'node "$CLAUDE_PROJECT_DIR"/harness/gate.mjs brief';
export const issueHookCommand = 'node "$CLAUDE_PROJECT_DIR"/harness/gate.mjs issue';
export const updateHookCommand = 'node "$CLAUDE_PROJECT_DIR"/tools/kit-update.mjs';
export const checksHookCommand = 'node "$CLAUDE_PROJECT_DIR"/checks/checks.mjs hook';
// A session must start even outside git or before the config exists.
export const worktreeHookCommand = 'node "$CLAUDE_PROJECT_DIR"/tools/worktree-slot.mjs --hook';
