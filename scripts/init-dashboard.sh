#!/usr/bin/env bash
set -euo pipefail

if [[ -z "${OPENOBSERVE_URL:-}" || -z "${OPENOBSERVE_AUTH:-}" ]]; then
  echo "::warning::Dashboard provisioning skipped; configure OPENOBSERVE_URL and OPENOBSERVE_AUTH repository secrets."
  exit 0
fi

command -v curl >/dev/null
command -v jq >/dev/null

api_url="${OPENOBSERVE_URL%/}/api/default/dashboards"
dashboard_list="$(curl --fail-with-body --silent --show-error \
  --user "$OPENOBSERVE_AUTH" "$api_url?folder=default")"

for dashboard_file in dashboards/pipeline-runs.json dashboards/http-requests.json dashboards/ec2-resources.json; do
  title="$(jq -er '.title' "$dashboard_file")"
  existing="$(jq -r --arg title "$title" \
    '[.dashboards[]? | select(.title == $title)] | first // empty | [.dashboard_id, .hash] | @tsv' \
    <<<"$dashboard_list")"

  if [[ -n "$existing" ]]; then
    IFS=$'\t' read -r dashboard_id dashboard_hash <<<"$existing"
    payload="$(jq --arg id "$dashboard_id" '.dashboardId = $id' "$dashboard_file")"
    curl --fail-with-body --silent --show-error --user "$OPENOBSERVE_AUTH" \
      --request PUT \
      --header "Content-Type: application/json" \
      --data "$payload" \
      "$api_url/$dashboard_id?folder=default&hash=$dashboard_hash" >/dev/null
    echo "Updated dashboard: $title"
  else
    curl --fail-with-body --silent --show-error --user "$OPENOBSERVE_AUTH" \
      --request POST \
      --header "Content-Type: application/json" \
      --data-binary "@$dashboard_file" \
      "$api_url?folder=default" >/dev/null
    echo "Created dashboard: $title"
  fi
done