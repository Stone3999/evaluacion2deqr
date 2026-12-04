const stage = process.env.PIPELINE_STAGE;
const status = process.env.PIPELINE_STATUS;
const observeUrl = process.env.OPENOBSERVE_URL?.replace(/\/+$/, '');
const observeAuth = process.env.OPENOBSERVE_AUTH;

function getFailureReason() {
  if (status !== 'failure') return null;

  const suppliedReason = process.env.PIPELINE_FAILURE_REASON?.trim();
  if (stage === 'deploy' && suppliedReason) {
    const marker = suppliedReason
      .split(/\r?\n/)
      .map((line) => line.trim())
      .find((line) => line.startsWith('FAILURE_REASON:'));
    if (marker) return marker.slice('FAILURE_REASON:'.length).trim().slice(0, 1500);
    return suppliedReason.replace(/\s+/g, ' ').slice(0, 1500);
  }

  if (suppliedReason) return suppliedReason.replace(/\s+/g, ' ').slice(0, 1500);
  return `${stage} stage failed before a detailed reason was captured; inspect the GitHub Actions logs.`;
}

async function report() {
  if (!stage || !status) {
    throw new Error('PIPELINE_STAGE and PIPELINE_STATUS are required');
  }
  if (!observeUrl || !observeAuth) {
    console.warn('::warning::OpenObserve reporting skipped; configure OPENOBSERVE_URL and OPENOBSERVE_AUTH repository secrets.');
    return;
  }

  const startedAt = Number(process.env[`${stage.toUpperCase()}_STARTED_AT`]);
  const durationSeconds = Number.isFinite(startedAt)
    ? Math.max(0, Math.round(Date.now() / 1000 - startedAt))
    : null;
  const event = {
    _timestamp: new Date().toISOString(),
    event: 'pipeline_stage',
    repository: process.env.GITHUB_REPOSITORY,
    workflow: process.env.GITHUB_WORKFLOW,
    run_id: process.env.GITHUB_RUN_ID,
    run_number: Number(process.env.GITHUB_RUN_NUMBER),
    stage,
    status,
    failure_step: status === 'failure' ? process.env.PIPELINE_FAILURE_STEP || stage : null,
    failure_reason: getFailureReason(),
    synthetic: false,
    commit: process.env.GITHUB_SHA,
    short_commit: process.env.GITHUB_SHA?.slice(0, 7),
    commit_message: process.env.COMMIT_MESSAGE || '',
    branch: process.env.GITHUB_REF_NAME,
    author: process.env.GITHUB_ACTOR,
    duration_seconds: durationSeconds,
  };
  const response = await fetch(`${observeUrl}/api/default/pipeline_events/_json`, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${Buffer.from(observeAuth).toString('base64')}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify([event]),
  });
  const responseBody = await response.text();
  if (!response.ok) {
    throw new Error(`OpenObserve rejected pipeline event (${response.status}): ${responseBody}`);
  }
}

report().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
