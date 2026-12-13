#!/usr/bin/env node
//
// Pull request link: reads a pull request (or merge request) link from any
// common code host and says which repository, number, and git remote it is,
// and how to find its branches. The rebase workflow (actions/rebase.md) starts
// from it, so a link from GitHub, GitLab, Azure DevOps, Bitbucket, or
// Gitea/Forgejo, cloud or self-hosted, is handled the same way.
//
// Usage:
//   node docs/skills-code-kit/tools/pr-link.mjs <link>          # a plain report
//   node docs/skills-code-kit/tools/pr-link.mjs <link> --json   # machine-readable
// Exit 0 when the link is a pull request link, 1 when it is not one, 2 when it
// cannot run (no link given).
//
// No dependencies beyond Node.js 20.

import { execFileSync } from "node:child_process";
import { realpathSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const scriptFile = fileURLToPath(import.meta.url);
// Installed at <project>/tools/pr-link.mjs.
const // The kit is installed in docs/skills-code-kit/, so the project is three folders up.
projectDirectory = path.resolve(path.dirname(scriptFile), "../../..");

const shellQuote = (text) => (/^[\w@%+=:,./-]+$/.test(text) ? text : `'${text.replaceAll("'", "'\\''")}'`);

// Each host: the path shape of its pull request page, matched on any server
// name so self-hosted installs work too. `identity` is the part of the path
// that names the repository; a git remote whose URL ends with it is this
// repository. Checked in order: the most specific shapes first.
const hosts = [
  {
    kind: "azure-devops",
    name: "Azure DevOps",
    // dev.azure.com/<org>/<project>/_git/<repo>/pullrequest/<n>,
    // <org>.visualstudio.com/<project>/_git/<repo>/pullrequest/<n>, and on-premises
    // servers with a collection: <server>/tfs/<collection>/<project>/_git/<repo>/pullrequest/<n>.
    pattern: /^(?<prefix>(?:[^/]+\/)*?)(?<project>[^/]+)\/_git\/(?<repo>[^/]+)\/pullrequest\/(?<number>\d+)/i,
    parse: (match, server) => {
      const prefix = match.groups.prefix.split("/").filter(Boolean);
      const organization = server.endsWith(".visualstudio.com") ? server.split(".")[0] : prefix[prefix.length - 1];
      // The organization is in the server name on visualstudio.com, so the
      // remote is matched on project and repository only.
      const identity = [match.groups.project, match.groups.repo];
      const orgUrl = server.endsWith(".visualstudio.com") ? `https://${server}` : `https://${server}/${prefix.join("/")}`;
      return {
        repository: [organization, ...identity].filter(Boolean).join("/"),
        identity,
        branches: (number) =>
          `az repos pr show --id ${number} --org ${shellQuote(orgUrl)} --query "{source: sourceRefName, target: targetRefName}"`,
        // Azure keeps only the merge preview, not the pull request's own head.
        headRef: null,
      };
    },
  },
  {
    kind: "gitlab",
    name: "GitLab",
    // <server>/<group>/<subgroups...>/<repo>/-/merge_requests/<n>
    pattern: /^(?<path>.+?)\/-\/merge_requests\/(?<number>\d+)/i,
    parse: (match, server) => ({
      repository: match.groups.path,
      identity: match.groups.path.split("/"),
      branches: (number) =>
        `glab mr view ${number} --repo ${shellQuote(`${server}/${match.groups.path}`)} --output json  # source_branch, target_branch`,
      headRef: (number) => `merge-requests/${number}/head`,
    }),
  },
  {
    kind: "bitbucket-server",
    name: "Bitbucket Data Center",
    // <server>/projects/<KEY>/repos/<repo>/pull-requests/<n>
    pattern: /^(?:.+\/)?(?:projects|users)\/(?<owner>[^/]+)\/repos\/(?<repo>[^/]+)\/pull-requests\/(?<number>\d+)/i,
    parse: (match, server) => ({
      repository: `${match.groups.owner}/${match.groups.repo}`,
      identity: [match.groups.owner, match.groups.repo],
      branches: (number) =>
        `curl -s -H "Authorization: Bearer $BITBUCKET_TOKEN" https://${server}/rest/api/1.0/projects/${match.groups.owner}/repos/${match.groups.repo}/pull-requests/${number}  # fromRef.displayId, toRef.displayId`,
      headRef: (number) => `pull-requests/${number}/from`,
    }),
  },
  {
    kind: "bitbucket",
    name: "Bitbucket",
    // bitbucket.org/<workspace>/<repo>/pull-requests/<n>
    pattern: /^(?<owner>[^/]+)\/(?<repo>[^/]+)\/pull-requests\/(?<number>\d+)/i,
    parse: (match) => ({
      repository: `${match.groups.owner}/${match.groups.repo}`,
      identity: [match.groups.owner, match.groups.repo],
      branches: (number) =>
        `curl -s https://api.bitbucket.org/2.0/repositories/${match.groups.owner}/${match.groups.repo}/pullrequests/${number}  # source.branch.name, destination.branch.name`,
      headRef: null,
    }),
  },
  {
    kind: "github",
    name: "GitHub",
    // github.com or GitHub Enterprise: <server>/<owner>/<repo>/pull/<n>
    pattern: /^(?<owner>[^/]+)\/(?<repo>[^/]+)\/pull\/(?<number>\d+)/i,
    parse: (match, server) => ({
      repository: `${match.groups.owner}/${match.groups.repo}`,
      identity: [match.groups.owner, match.groups.repo],
      branches: (number) =>
        `gh pr view ${number} --repo ${shellQuote(`${server}/${match.groups.owner}/${match.groups.repo}`)} --json headRefName,baseRefName,isCrossRepository`,
      headRef: (number) => `pull/${number}/head`,
    }),
  },
  {
    kind: "gitea",
    name: "Gitea or Forgejo",
    // Gitea, Forgejo, Codeberg: <server>/<owner>/<repo>/pulls/<n>
    pattern: /^(?<owner>[^/]+)\/(?<repo>[^/]+)\/pulls\/(?<number>\d+)/i,
    parse: (match, server) => ({
      repository: `${match.groups.owner}/${match.groups.repo}`,
      identity: [match.groups.owner, match.groups.repo],
      branches: (number) =>
        `curl -s https://${server}/api/v1/repos/${match.groups.owner}/${match.groups.repo}/pulls/${number}  # head.ref, base.ref`,
      headRef: (number) => `pull/${number}/head`,
    }),
  },
];

// Reads a pull request link. Returns null when it is not one.
export function parseLink(link) {
  let url;
  try {
    url = new URL(link.trim());
  } catch {
    return null;
  }
  if (!/^https?:$/.test(url.protocol)) return null;
  const server = url.host.toLowerCase();
  const pagePath = decodeURIComponent(url.pathname).replace(/^\/+/, "");

  for (const host of hosts) {
    const match = host.pattern.exec(pagePath);
    if (!match) continue;
    const number = Number(match.groups.number);
    const parsed = host.parse(match, server);
    return {
      kind: host.kind,
      host: host.name,
      server,
      repository: parsed.repository.replace(/\.git$/i, ""),
      identity: parsed.identity.map((part) => part.replace(/\.git$/i, "")),
      number,
      branchesCommand: parsed.branches(number),
      headRef: parsed.headRef ? parsed.headRef(number) : null,
    };
  }
  return null;
}

// The path segments of a git remote URL, lower-cased, without the parts hosts
// add around the repository (".git", Azure's "v3" and "_git", Bitbucket's "scm").
export function remoteSegments(remoteUrl) {
  const withoutScheme = remoteUrl.trim().replace(/^[a-z+]+:\/\//i, "");
  const scpLike = !/^[a-z+]+:\/\//i.test(remoteUrl.trim()) && /^[^/]+:/.test(withoutScheme);
  const pathPart = scpLike ? withoutScheme.slice(withoutScheme.indexOf(":") + 1) : withoutScheme.slice(withoutScheme.indexOf("/") + 1);
  return pathPart
    .replace(/\.git\/?$/i, "")
    .split("/")
    .filter((segment) => segment && !["v3", "_git", "scm"].includes(segment.toLowerCase()))
    .map((segment) => segment.toLowerCase());
}

// The remote whose URL names the link's repository, or null.
export function matchRemote(identity, remotes) {
  const wanted = identity.map((part) => part.toLowerCase());
  const found = remotes.find(({ url }) => {
    const segments = remoteSegments(url);
    return segments.length >= wanted.length && wanted.every((part, index) => segments[segments.length - wanted.length + index] === part);
  });
  return found ? found.name : null;
}

function gitRemotes() {
  try {
    const output = execFileSync("git", ["remote", "-v"], { cwd: projectDirectory, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
    return output
      .split("\n")
      .map((line) => line.split(/\s+/))
      .filter(([name, url, kind]) => name && url && kind === "(fetch)")
      .map(([name, url]) => ({ name, url }));
  } catch {
    return []; // Outside git, or git missing: the link is still read.
  }
}

function report(pr) {
  const lines = [
    `Pull request ${pr.number} on ${pr.host} (${pr.server})`,
    `Repository: ${pr.repository}`,
    pr.remote
      ? `Remote:     ${pr.remote}`
      : "Remote:     none of this project's git remotes is this repository; add it, or ask which clone to use",
    `Branches:   ${pr.branchesCommand}`,
    pr.headRef && pr.remote
      ? `Read-only:  git fetch ${pr.remote} ${pr.headRef}   (the pull request's commits, without its branch name)`
      : "Read-only:  none; find the branch name with the command above, or ask for it",
  ];
  return lines.join("\n");
}

function main() {
  const args = process.argv.slice(2);
  const json = args.includes("--json");
  const link = args.find((arg) => arg !== "--json");
  if (!link) throw new Error("give a pull request link, for example: node docs/skills-code-kit/tools/pr-link.mjs https://github.com/owner/repo/pull/42");

  const parsed = parseLink(link);
  if (!parsed) {
    console.log(
      json
        ? JSON.stringify({ pullRequest: null })
        : `Not a pull request link this tool knows: ${link}\nAsk for the branch name, or the link to the pull request page itself.`,
    );
    return 1;
  }
  const pr = { ...parsed, remote: matchRemote(parsed.identity, gitRemotes()) };
  delete pr.identity;
  console.log(json ? JSON.stringify(pr, null, 2) : report(pr));
  return 0;
}

function isEntryPoint() {
  try {
    return process.argv[1] !== undefined && realpathSync(process.argv[1]) === realpathSync(scriptFile);
  } catch {
    return false;
  }
}

if (isEntryPoint()) {
  try {
    process.exitCode = main();
  } catch (error) {
    console.error(`pr-link: ${error.message}`);
    process.exitCode = 2; // Exit 1 means the link is not a pull request; 2 means it could not run.
  }
}
