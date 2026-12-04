const DEMO_EVENT_COUNT = 100;
const HOUR_MS = 60 * 60 * 1000;
const MEMORY_TOTAL_BYTES = 4 * 1024 ** 3;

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
    const timestamp = new Date(
      now.getTime() - ((DEMO_EVENT_COUNT - index - 1) * 23 * HOUR_MS) / (DEMO_EVENT_COUNT - 1),
    );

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

function createDemoMetricEvents({ now = new Date(), runId = 'local-demo' } = {}) {
  return Array.from({ length: DEMO_EVENT_COUNT }, (_, index) => {
    const timestamp = new Date(
      now.getTime() - ((DEMO_EVENT_COUNT - index - 1) * 23 * HOUR_MS) / (DEMO_EVENT_COUNT - 1),
    );
    const cpuPercent = 20 + 55 * (0.5 + 0.5 * Math.sin(index * 0.39));
    const memoryPercent = 42 + 24 * (0.5 + 0.5 * Math.sin(index * 0.13));
    const memoryUsedBytes = Math.round((MEMORY_TOTAL_BYTES * memoryPercent) / 100);

    return {
      _timestamp: timestamp.toISOString(),
      host: 'crud-ec2-demo',
      service: 'crud-cicd-app',
      cpu_percent: Math.round(cpuPercent * 100) / 100,
      memory_used_bytes: memoryUsedBytes,
      memory_available_bytes: MEMORY_TOTAL_BYTES - memoryUsedBytes,
      memory_total_bytes: MEMORY_TOTAL_BYTES,
      memory_percent: Math.round(memoryPercent * 100) / 100,
      synthetic: true,
      data_source: 'demo',
      demo_run_id: runId,
    };
  });
}

async function postEvents(observeUrl, observeAuth, stream, events) {
  const response = await fetch(`${observeUrl}/api/default/${stream}/_json`, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${Buffer.from(observeAuth).toString('base64')}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(events),
  });
  const responseBody = await response.text();
  if (!response.ok) {
    throw new Error(`OpenObserve rejected ${stream} demo events (${response.status}): ${responseBody}`);
  }
}

async function seedDemoData() {
  const observeUrl = process.env.OPENOBSERVE_URL?.replace(/\/+$/, '');
  const observeAuth = process.env.OPENOBSERVE_AUTH;
  if (!observeUrl || !observeAuth) {
    throw new Error('OPENOBSERVE_URL and OPENOBSERVE_AUTH are required to seed demo data');
  }

  const runId = process.env.GITHUB_RUN_ID;
  const pipelineEvents = createDemoEvents({
    runId: process.env.GITHUB_RUN_ID,
    repository: process.env.GITHUB_REPOSITORY,
    workflowRunId: runId,
    commit: process.env.GITHUB_SHA,
    actor: process.env.GITHUB_ACTOR,
  });
  const metricEvents = createDemoMetricEvents({ runId });
  await postEvents(observeUrl, observeAuth, 'pipeline_events', pipelineEvents);
  console.log(`OpenObserve accepted ${pipelineEvents.length} synthetic pipeline events.`);
  await postEvents(observeUrl, observeAuth, 'ec2_metrics_demo', metricEvents);
  console.log(`OpenObserve accepted ${metricEvents.length} synthetic CPU/RAM samples spanning the last 23 hours.`);
}

if (require.main === module) {
  seedDemoData().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}

module.exports = { createDemoEvents, createDemoMetricEvents, seedDemoData };
