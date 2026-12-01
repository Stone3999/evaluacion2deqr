#!/bin/bash
# Script para aprovisionar el dashboard automáticamente vía API REST

OPENOBSERVE_URL="http://77.112.21.53:5080"
AUTH_HEADER="Basic YWRtaW5AYWRtaW4uY29tOkFkbWluUGFzc3dvcmQxMjMh"

echo "Provisionando Dashboard en OpenObserve..."

curl -s -X POST "${OPENOBSERVE_URL}/api/default/dashboards" \
  -H "Content-Type: application/json" \
  -H "Authorization: ${AUTH_HEADER}" \
  -d @dashboards/dashboard.json

echo "Dashboard registrado exitosamente."