import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  mergedPull,
  samePublicationTree,
  verifiedByCi,
  verifiedPublicationRun,
} from './ci-evidence.mjs';

const headSha = 'a'.repeat(40);
const mergeCommit = 'f'.repeat(40);

function pull(overrides = {}) {
  return {
    number: 42,
    merged_at: '2026-11-05T00:00:00Z',
    merge_commit_sha: mergeCommit,
    base: { ref: 'main' },
    head: { sha: headSha },
    ...overrides,
  };
}

function run(overrides = {}) {
  return {
    name: 'CI',
    path: '.github/workflows/ci.yml',
    event: 'pull_request',
    head_sha: headSha,
    status: 'completed',
    conclusion: 'success',
    ...overrides,
  };
}

test('the merge commit of a main pull request carries CI evidence', () => {
  const found = mergedPull([pull()], mergeCommit);
  assert.equal(found?.number, 42);
  assert.equal(verifiedByCi(found, [run()]), true);
});

test('commits only associated with a pull request are not its merge commit', () => {
  // A branch commit inside the pull request reports the same pull, but it is
  // not what GitHub landed on main.
  assert.equal(mergedPull([pull()], headSha), undefined);
  // The same pull request seen from another branch reports the same merge commit
  // but a different base; only the merge into main counts.
  assert.equal(mergedPull([pull({ base: { ref: 'dev' } })], mergeCommit), undefined);
  assert.equal(mergedPull([pull({ merged_at: null })], mergeCommit), undefined);
  assert.equal(mergedPull([pull({ head: {} })], mergeCommit), undefined);
  assert.equal(mergedPull([], mergeCommit), undefined);
  assert.equal(verifiedByCi(undefined, [run()]), false);
});

test('only a completed successful CI pull-request run for that head counts', () => {
  const found = mergedPull([pull()], mergeCommit);
  assert.equal(verifiedByCi(found, []), false);
  assert.equal(
    verifiedByCi(found, [run({ path: '.github/workflows/cross-browser-smoke.yml' })]),
    false,
  );
  assert.equal(verifiedByCi(found, [run({ event: 'push' })]), false);
  assert.equal(verifiedByCi(found, [run({ status: 'in_progress', conclusion: null })]), false);
  assert.equal(verifiedByCi(found, [run({ conclusion: 'failure' })]), false);
  assert.equal(verifiedByCi(found, [run({ head_sha: 'b'.repeat(40) })]), false);
});

test('a failed run elsewhere in the list cannot erase a passing run', () => {
  const found = mergedPull([pull()], mergeCommit);
  assert.equal(verifiedByCi(found, [run(), run({ conclusion: 'failure' })]), true);
});

test('an unrelated pull request in the list is ignored when a merged one exists', () => {
  assert.equal(mergedPull([pull({ merged_at: null }), pull()], mergeCommit)?.number, 42);
});

test('only the workflow file that owns the required gates is evidence', () => {
  const found = mergedPull([pull()], mergeCommit);
  // Two workflow definitions may share a `name:` value. Only `ci.yml` carries
  // the required gates, so a same-named run must not satisfy release evidence.
  assert.equal(verifiedByCi(found, [run({ path: '.github/workflows/release.yml' })]), false);
  // A run without a resolvable workflow path is unproven and fails closed.
  assert.equal(verifiedByCi(found, [run({ path: undefined })]), false);
});

test('a malformed head SHA cannot match a malformed run record', () => {
  // Without the guard, an empty head SHA compares equal to a run that also
  // lacks `head_sha`, which would report evidence for an unknown commit.
  assert.equal(
    verifiedByCi({ head: {} }, [
      { event: 'pull_request', status: 'completed', conclusion: 'success' },
    ]),
    false,
  );
  assert.equal(verifiedByCi({ head: { sha: '' } }, [run({ head_sha: '' })]), false);
});

test('a pull request record without a merge commit is not a merged commit', () => {
  assert.equal(mergedPull([pull({ merge_commit_sha: undefined })], undefined), undefined);
  assert.equal(mergedPull([pull({ merge_commit_sha: null })], null), undefined);
});

test('non-array API payloads fail closed', () => {
  assert.equal(mergedPull(null, mergeCommit), undefined);
  assert.equal(mergedPull({}, mergeCommit), undefined);
  assert.equal(verifiedByCi(pull(), null), false);
  assert.equal(verifiedByCi(pull(), {}), false);
});

test('cancelled, skipped and timed-out runs are not evidence', () => {
  const found = mergedPull([pull()], mergeCommit);
  for (const conclusion of [
    'cancelled',
    'skipped',
    'timed_out',
    'neutral',
    'action_required',
    'stale',
  ]) {
    assert.equal(verifiedByCi(found, [run({ conclusion })]), false, conclusion);
  }
});

const repository = 'owner/repo';
const testedTree = 'c'.repeat(40);
const trustedPull = pull({ head: { sha: headSha, repo: { full_name: repository } } });
const trustedRun = run({ head_repository: { full_name: repository } });
const fullJobs = [
  'Validate metadata (Linux)',
  'Validate release quality (Linux)',
  'Verify workspace (Linux)',
  'Verify workspace (Windows)',
  'Glass optical smoke (Linux)',
  'Browser checks (Linux, desktop 1/4)',
  'Browser checks (Linux, desktop 2/4)',
  'Browser checks (Linux, desktop 3/4)',
  'Browser checks (Linux, desktop 4/4)',
  'Browser checks (Linux, mobile 1/2)',
  'Browser checks (Linux, mobile 2/2)',
  'Browser checks (Windows, shard 1/2)',
  'Browser checks (Windows, shard 2/2)',
].map((name) => ({
  name: `Verify workspace / ${name}`,
  status: 'completed',
  conclusion: 'success',
  steps:
    name === 'Validate release quality (Linux)'
      ? [{ name: `Verified source tree ${testedTree}`, status: 'completed', conclusion: 'success' }]
      : [],
}));

test('a publication reuses a complete matching CI run from this repository', () => {
  assert.equal(
    verifiedPublicationRun(trustedPull, trustedRun, fullJobs, repository, testedTree),
    true,
  );
});

test('a green workflow with missing, skipped, failed or ambiguous jobs cannot waive checks', () => {
  const verified = (jobs) =>
    verifiedPublicationRun(trustedPull, trustedRun, jobs, repository, testedTree);
  assert.equal(verified([]), false);
  assert.equal(verified([...fullJobs, fullJobs[0]]), false);
  for (const [index, job] of fullJobs.entries()) {
    const others = fullJobs.filter((_, i) => i !== index);
    assert.equal(verified(others), false, job.name);
    assert.equal(verified([...others, { ...job, conclusion: 'skipped' }]), false, job.name);
    assert.equal(verified([...others, { ...job, conclusion: 'failure' }]), false, job.name);
  }
});

test('a different repository, head or event cannot provide publication evidence', () => {
  for (const other of [
    { ...trustedRun, head_repository: { full_name: 'fork/repo' } },
    { ...trustedRun, head_sha: mergeCommit },
    { ...trustedRun, event: 'workflow_dispatch' },
  ]) {
    assert.equal(
      verifiedPublicationRun(trustedPull, other, fullJobs, repository, testedTree),
      false,
    );
  }
  assert.equal(verifiedPublicationRun(pull(), trustedRun, fullJobs, repository, testedTree), false);
});

test('publication reuse requires the same tree on a merge of the exact version commit', () => {
  const base = 'b'.repeat(40);
  const tree = 'c'.repeat(40);
  const landed = { tree, parents: [base, headSha] };
  const candidate = { tree, parents: [base] };
  assert.equal(samePublicationTree(landed, candidate, headSha), true);
  assert.equal(samePublicationTree({ ...landed, parents: [base] }, candidate, headSha), false);
  assert.equal(samePublicationTree(landed, candidate, mergeCommit), false);
  assert.equal(
    samePublicationTree(landed, { ...candidate, parents: [mergeCommit] }, headSha),
    false,
  );
  assert.equal(samePublicationTree(landed, { ...candidate, tree: mergeCommit }, headSha), false);
  assert.equal(
    samePublicationTree({ parents: [base, headSha] }, { parents: [base] }, headSha),
    false,
  );
});

test('without the matching successful tree marker, a historical run cannot waive tests', () => {
  assert.equal(
    verifiedPublicationRun(trustedPull, trustedRun, fullJobs, repository, mergeCommit),
    false,
  );
  const unmarked = fullJobs.map((job) => ({ ...job, steps: [] }));
  assert.equal(
    verifiedPublicationRun(trustedPull, trustedRun, unmarked, repository, testedTree),
    false,
  );
});
