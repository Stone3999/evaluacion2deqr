const { NodeSDK } = require('@opentelemetry/sdk-node');
const { getNodeAutoInstrumentations } = require('@opentelemetry/auto-instrumentations-node');
const { OTLPTraceExporter } = require('@opentelemetry/exporter-trace-otlp-http');
const { Resource } = require('@opentelemetry/resources');
const { SEMRESATTRS_SERVICE_NAME } = require('@opentelemetry/semantic-conventions');

const openObserveUrl = process.env.OPENOBSERVE_URL?.replace(/\/+$/, '');
const openObserveAuth = process.env.OPENOBSERVE_AUTH;

if (openObserveUrl && openObserveAuth) {
  const authorization = `Basic ${Buffer.from(openObserveAuth).toString('base64')}`;
  const sdk = new NodeSDK({
    resource: new Resource({
      [SEMRESATTRS_SERVICE_NAME]: 'crud-cicd-app',
    }),
    traceExporter: new OTLPTraceExporter({
      url: `${openObserveUrl}/api/default/v1/traces`,
      headers: { Authorization: authorization },
    }),
    instrumentations: [getNodeAutoInstrumentations()],
  });

  sdk.start();
} else {
  console.info('[observability] Tracing disabled; configure OPENOBSERVE_URL and OPENOBSERVE_AUTH');
}