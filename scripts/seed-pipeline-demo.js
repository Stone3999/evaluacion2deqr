const DEMO_EVENT_COUNT = 24;
const HOUR_MS = 60 * 60 * 1000;

const demoFailures = [
  'DEMO: una aserción de Playwright no coincidió con el resultado esperado.',
  'DEMO: el endpoint de prueba excedió el tiempo de respuesta simulado.',
  'DEMO: la validación del estado HTTP falló en el ejemplo.',
  'DEMO: el health check de despliegue no respondió en el ejemplo.',
  'DEMO: la verificación de compilación falló en el ejemplo.',
];

function createDemoEvents({
  now = new Date(),
  runId = 'local-demo',
  repository = 'local/demo',
  workflowRunId = 'demo',
  commit = 'demo',
  actor = 'demo',
} = {}) {
  return Array.from({ length: DEMO_EVENT_COUNT }, (_, index) => {
    const stage = index % 2 === 0 ? 'tests' : 'deploy';
    const failed = index % 5 === 2;
    const timestamp = new Date(now.getTime() - (DEMO_EVENT_COUNT - index - 1) * HOUR_MS);

    return {
      _timestamp: timestamp.toISOString(),
      event: 'pipeline_stage',
      repository,
      workflow: 'Prueba de datos simulados (no ejecuta pipelines)',
      run_id: `${runId}-${index + 1}`,
      run_number: 9000 + index,
      stage,
      status: failed ? 'failure' : 'success',
      failure_step: failed ? `${stage === 'tests' ? 'Playwright' : 'Deploy EC2'} (demo)` : null,
      failure_reason: failed ? demoFailures[Math.floor(index / 5) % demoFailures.length] : null,
      commit,
      short_commit: commit.slice(0, 7),
      commit_message: `[DEMO SINTÉTICO ${index + 1}/${DEMO_EVENT_COUNT}] Ejecución simulada`,
      branch: 'demo-data',
      author: actor,
      duration_seconds: 12 + ((index * 17) % 180),
      synthetic: true,
      demo_workflow_run_id: workflowRunId,
    };
  });
}

async function seedDemoEvents() {
  const observeUrl = process.env.OPENOBSERVE_URL?.replace(/\/+$/, '');
  const observeAuth = process.env.OPENOBSERVE_AUTH;
  if (!observeUrl || !observeAuth) {
    throw new Error('OPENOBSERVE_URL and OPENOBSERVE_AUTH are required to seed demo events');
  }

  const events = createDemoEvents({
    runId: process.env.GITHUB_RUN_ID,
    repository: process.env.GITHUB_REPOSITORY,
    workflowRunId: process.env.GITHUB_RUN_ID,
    commit: process.env.GITHUB_SHA,
    actor: process.env.GITHUB_ACTOR,
  });
  const response = await fetch(`${observeUrl}/api/default/pipeline_events/_json`, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${Buffer.from(observeAuth).toString('base64')}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(events),
  });
  const responseBody = await response.text();
  if (!response.ok) {
    throw new Error(`OpenObserve rejected demo pipeline events (${response.status}): ${responseBody}`);
  }

  console.log(`OpenObserve accepted ${events.length} synthetic pipeline events spanning the last 23 hours.`);
}

if (require.main === module) {
  seedDemoEvents().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}

module.exports = { createDemoEvents, seedDemoEvents };
