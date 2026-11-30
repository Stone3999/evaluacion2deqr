const { NodeSDK } = require('@opentelemetry/sdk-node');
const { getNodeAutoInstrumentations } = require('@opentelemetry/auto-instrumentations-node');
const { OTLPTraceExporter } = require('@opentelemetry/exporter-trace-otlp-http');
const { OTLPLogExporter } = require('@opentelemetry/exporter-logs-otlp-http');
const { Resource } = require('@opentelemetry/resources');
const { SEMRESATTRS_SERVICE_NAME } = require('@opentelemetry/semantic-conventions');

const EC2_IP = '77.112.21.53';

const sdk = new NodeSDK({
  resource: new Resource({
    [SEMRESATTRS_SERVICE_NAME]: 'crud-cicd-app',
  }),
  traceExporter: new OTLPTraceExporter({
    url: `http://${EC2_IP}:5080/api/default/v1/traces`,
    headers: {
      Authorization: 'Basic YWRtaW5AYWRtaW4uY29tOkFkbWluUGFzc3dvcmQxMjMh',
    },
  }),
  logRecordProcessor: new OTLPLogExporter({
    url: `http://${EC2_IP}:5080/api/default/v1/logs`,
    headers: {
      Authorization: 'Basic YWRtaW5AYWRtaW4uY29tOkFkbWluUGFzc3dvcmQxMjMh',
    },
  }),
  instrumentations: [getNodeAutoInstrumentations()],
});

sdk.start();