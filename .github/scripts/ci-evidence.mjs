import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

// Release skips re-verification only when CI already passed the pull request
// that produced the pushed commit: branch protection keeps `main` strictly up
// to date and rejects non-fast-forward pushes, so a push carries exactly the
// commit GitHub created for that pull request and the merged tree is the tree
// CI tested. Anything unproven fails closed and keeps the full release
// verification.
//
// Evidence is identified by workflow file, not display name: two definitions may
// share a `name:` value, and only `ci.yml` owns the required gates.
const CI_WORKFLOW_PATH = '.github/workflows/ci.yml';
const RELEASE_BRANCH = 'main';

// The pushed commit must be the commit GitHub recorded as landing a pull request
// on `main` — its merge, squash or rebase result. Commits merely associated with
// a pull request (its branch commits, or the same pull request seen from another
// branch) do not qualify.
export function mergedPull(pulls, headSha) {
  // Both sides must be real commit identifiers first, so a record that lost its
  // `merge_commit_sha` can never match a lookup that lost its SHA.
  if (!Array.isArray(pulls) || typeof headSha !== 'string' || headSha.length === 0) {
    return undefined;
  }
  return pulls.find(
    (pull) =>
      pull?.merged_at &&
      pull?.base?.ref === RELEASE_BRANCH &&
      typeof pull?.merge_commit_sha === 'string' &&
      pull.merge_commit_sha === headSha &&
      typeof pull?.head?.sha === 'string' &&
      pull.head.sha.length > 0,
  );
}

// CI must have completed successfully on the pull request head that landed, so
// the browser matrix and quality gates ran on the tree this commit contains.
export function verifiedByCi(pull, runs) {
  if (!pull || !Array.isArray(runs)) return false;
  const headSha = pull.head?.sha;
  if (typeof headSha !== 'string' || headSha.length === 0) return false;
  return runs.some(
    (run) =>
      run?.path === CI_WORKFLOW_PATH &&
      run?.event === 'pull_request' &&
      run?.head_sha === headSha &&
      run?.status === 'completed' &&
      run?.conclusion === 'success',
  );
}

const PUBLICATION_JOBS = [
  'Validate metadata (Linux)',
  'Validate release quality (Linux)',
  'Verify workspace (Linux)',
  'Verify workspace (Windows)',
  'Glass optical smoke (Linux)',
  ...[1, 2, 3, 4].map((shard) => `Browser checks (Linux, desktop ${shard}/4)`),
  ...[1, 2].map((shard) => `Browser checks (Linux, mobile ${shard}/2)`),
  ...[1, 2].map((shard) => `Browser checks (Windows, shard ${shard}/2)`),
].map((name) => `Verify workspace / ${name}`);

export function verifiedPublicationRun(pull, run, jobs, repository, tree) {
  if (
    !repository ||
    !/^[0-9a-f]{40}$/.test(tree ?? '') ||
    pull?.head?.repo?.full_name !== repository ||
    run?.head_repository?.full_name !== repository ||
    !verifiedByCi(pull, [run]) ||
    !Array.isArray(jobs)
  ) {
    return false;
  }
  const quality = jobs.find(
    (job) => job?.name === 'Verify workspace / Validate release quality (Linux)',
  );
  if (
    !Array.isArray(quality?.steps) ||
    !quality.steps.some(
      (step) =>
        step?.name === `Verified source tree ${tree}` &&
        step.status === 'completed' &&
        step.conclusion === 'success',
    )
  ) {
    return false;
  }
  return PUBLICATION_JOBS.every((name) => {
    const matches = jobs.filter((job) => job?.name === name);
    return (
      matches.length === 1 &&
      matches[0].status === 'completed' &&
      matches[0].conclusion === 'success'
    );
  });
}

// A version PR's synthetic merge tests the same tree when its head is directly
// based on the first parent GitHub merged into. Reject stale bases, squash/rebase
// landings and changed merge trees rather than relying on SHA association alone.
export function samePublicationTree(landed, candidate, mergedHead) {
  return (
    landed?.parents?.length === 2 &&
    landed.parents[1] === mergedHead &&
    candidate?.parents?.length === 1 &&
    candidate.parents[0] === landed.parents[0] &&
    typeof landed.tree === 'string' &&
    landed.tree.length > 0 &&
    landed.tree === candidate.tree
  );
}

function gitCommit(sha) {
  const [tree, ...parents] = execFileSync('git', ['show', '-s', '--format=%T %P', sha], {
    encoding: 'utf8',
  })
    .trim()
    .split(' ');
  return { tree, parents };
}

function ghApi(path) {
  return JSON.parse(execFileSync('gh', ['api', path], { encoding: 'utf8' }));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const headSha = process.argv[2];
  const { GITHUB_REPOSITORY: repository } = process.env;
  let verified = false;
  let publicationVerified = false;
  try {
    if (!headSha || !repository) throw new Error('Expected a commit SHA and GITHUB_REPOSITORY');
    const pull = mergedPull(ghApi(`repos/${repository}/commits/${headSha}/pulls`), headSha);
    if (pull) {
      const runs = ghApi(
        `repos/${repository}/actions/runs?event=pull_request&head_sha=${pull.head.sha}&per_page=100`,
      ).workflow_runs;
      verified = verifiedByCi(pull, runs ?? []);
      const landed = verified ? gitCommit(headSha) : undefined;
      if (landed && samePublicationTree(landed, gitCommit(pull.head.sha), pull.head.sha)) {
        for (const run of runs) {
          if (!verifiedByCi(pull, [run]) || run.head_repository?.full_name !== repository) continue;
          const jobs = ghApi(
            `repos/${repository}/actions/runs/${run.id}/jobs?filter=latest&per_page=100`,
          ).jobs;
          if (verifiedPublicationRun(pull, run, jobs, repository, landed.tree)) {
            publicationVerified = true;
            console.error(
              `Reusing publication checks from CI run ${run.id} for tree ${landed.tree}.`,
            );
            break;
          }
        }
      }
    }
  } catch (error) {
    console.error(`CI evidence lookup failed: ${error instanceof Error ? error.message : error}`);
    publicationVerified = false;
  }
  process.stdout.write(`ci-verified=${verified}\npublication-ci-verified=${publicationVerified}\n`);
}
