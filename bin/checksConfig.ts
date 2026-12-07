// What checks/config.json lists. The file ships with one placeholder command,
// so a list that holds only that command means nobody has chosen the checks yet.

export type CheckEntry = { name?: string; command?: string };

const placeholder: CheckEntry = { name: "tests", command: "npm test" };

const isPlaceholder = (checks: CheckEntry[]) =>
  checks.length === 1 && checks[0].name === placeholder.name && checks[0].command === placeholder.command;

// The number of commands somebody chose: the placeholder alone counts as none.
export function chosenCommands(config: { checks?: unknown }): number {
  const checks = config.checks;
  if (!Array.isArray(checks)) return 0;
  return isPlaceholder(checks) ? 0 : checks.length;
}

export const checksUnconfigured = (config: { checks?: unknown }): boolean => chosenCommands(config) === 0;
