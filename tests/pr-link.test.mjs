import assert from "node:assert/strict";
import { after, describe, it } from "node:test";
import { cleanUp, git, importFrom, makeProject, run } from "./helpers.mjs";

after(cleanUp);

// tools/pr-link.mjs reads a pull request link from any common code host, so the
// rebase workflow starts the same way on GitHub, GitLab, Azure DevOps,
// Bitbucket, and Gitea, cloud or self-hosted.

const project = makeProject(["tools"]);
const { parseLink, matchRemote } = await importFrom(project, "tools/pr-link.mjs");

describe("pull request links", () => {
  const cases = [
    ["https://github.com/acme/shop/pull/88", "github", "acme/shop", 88, "pull/88/head"],
    ["https://github.acme.io/acme/shop/pull/88/files?w=1", "github", "acme/shop", 88, "pull/88/head"],
    ["https://gitlab.com/acme/platform/api/-/merge_requests/14", "gitlab", "acme/platform/api", 14, "merge-requests/14/head"],
    ["https://dev.azure.com/contoso/Shop/_git/web/pullrequest/120", "azure-devops", "contoso/Shop/web", 120, null],
    ["https://contoso.visualstudio.com/Shop/_git/web/pullrequest/120", "azure-devops", "contoso/Shop/web", 120, null],
    ["https://tfs.contoso.local/tfs/DefaultCollection/Shop/_git/web/pullrequest/9", "azure-devops", "DefaultCollection/Shop/web", 9, null],
    ["https://bitbucket.org/acme/api/pull-requests/5", "bitbucket", "acme/api", 5, null],
    ["https://git.acme.io/projects/API/repos/core/pull-requests/12/overview", "bitbucket-server", "API/core", 12, "pull-requests/12/from"],
    ["https://codeberg.org/forgejo/forgejo/pulls/3", "gitea", "forgejo/forgejo", 3, "pull/3/head"],
  ];
  for (const [link, kind, repository, number, headRef] of cases) {
    it(`reads ${link}`, () => {
      const parsed = parseLink(link);
      assert.equal(parsed.kind, kind);
      assert.equal(parsed.repository, repository);
      assert.equal(parsed.number, number);
      assert.equal(parsed.headRef, headRef);
      assert.ok(parsed.branchesCommand.includes(String(number)));
    });
  }

  it("names the host's own command for the branches", () => {
    assert.match(parseLink(cases[0][0]).branchesCommand, /^gh pr view 88 --repo github\.com\/acme\/shop/);
    assert.match(parseLink(cases[2][0]).branchesCommand, /^glab mr view 14 /);
    assert.match(parseLink(cases[3][0]).branchesCommand, /^az repos pr show --id 120 --org https:\/\/dev\.azure\.com\/contoso /);
    assert.match(parseLink(cases[4][0]).branchesCommand, /--org https:\/\/contoso\.visualstudio\.com /);
  });

  it("refuses what is not a pull request link", () => {
    for (const link of ["https://github.com/acme/shop/issues/3", "https://github.com/acme/shop", "git@github.com:acme/shop.git", "pull 42"]) {
      assert.equal(parseLink(link), null, link);
    }
  });
});

describe("matching the link to a git remote", () => {
  const remotes = [
    { name: "upstream", url: "git@github.com:acme/shop.git" },
    { name: "azure", url: "git@ssh.dev.azure.com:v3/contoso/Shop/web" },
    { name: "legacy", url: "https://contoso.visualstudio.com/Shop/_git/web" },
    { name: "gitlab", url: "https://gitlab.com/acme/platform/api.git" },
    { name: "bitbucket", url: "ssh://git@git.acme.io:7999/api/core.git" },
  ];
  const remoteFor = (link, list = remotes) => matchRemote(parseLink(link).identity, list);

  it("finds the remote over SSH, HTTPS, and each host's URL style", () => {
    assert.equal(remoteFor("https://github.com/acme/shop/pull/88"), "upstream");
    assert.equal(remoteFor("https://dev.azure.com/contoso/Shop/_git/web/pullrequest/120"), "azure");
    assert.equal(remoteFor("https://contoso.visualstudio.com/Shop/_git/web/pullrequest/1", remotes.slice(2)), "legacy");
    assert.equal(remoteFor("https://gitlab.com/acme/platform/api/-/merge_requests/14"), "gitlab");
    assert.equal(remoteFor("https://git.acme.io/projects/API/repos/core/pull-requests/12"), "bitbucket");
  });

  it("finds none when no remote is that repository", () => {
    assert.equal(remoteFor("https://github.com/acme/other/pull/1"), null);
    assert.equal(remoteFor("https://gitlab.com/platform/api/-/merge_requests/1"), "gitlab", "a shorter path still ends the same");
  });
});

describe("the command line", () => {
  it("reports the remote of a real repository and exits 0", () => {
    const repo = makeProject(["tools"]);
    git(repo, "init", "-q");
    git(repo, "remote", "add", "origin", "https://github.com/acme/shop.git");
    const { code, stdout } = run(repo, "tools/pr-link.mjs", ["https://github.com/acme/shop/pull/88"]);
    assert.equal(code, 0);
    assert.match(stdout, /Remote: +origin/);
    assert.match(stdout, /git fetch origin pull\/88\/head/);
  });

  it("exits 1 for a link that is not a pull request, with JSON on request", () => {
    const { code, stdout } = run(project, "tools/pr-link.mjs", ["https://github.com/acme/shop/issues/3", "--json"]);
    assert.equal(code, 1);
    assert.deepEqual(JSON.parse(stdout), { pullRequest: null });
  });
});
