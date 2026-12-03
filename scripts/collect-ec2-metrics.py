import base64
import json
import os
import time
import urllib.error
import urllib.request
from datetime import datetime, timezone
from pathlib import Path


HOST_PROC = Path(os.environ.get("HOST_PROC", "/host/proc"))
OPENOBSERVE_URL = os.environ.get("OPENOBSERVE_URL", "").rstrip("/")
OPENOBSERVE_AUTH = os.environ.get("OPENOBSERVE_AUTH", "")
HOST_NAME = os.environ.get("EC2_HOST_NAME", "crud-ec2")
COLLECTION_INTERVAL_SECONDS = 30


def read_cpu_snapshot():
    with (HOST_PROC / "stat").open(encoding="ascii") as proc_stat:
        cpu_line = next((line for line in proc_stat if line.startswith("cpu ")), None)
    if cpu_line is None:
        raise RuntimeError("Host CPU counters were not found in /proc/stat")

    counters = [int(value) for value in cpu_line.split()[1:]]
    if len(counters) < 5:
        raise RuntimeError("Host CPU counters in /proc/stat are incomplete")
    return sum(counters[:8]), counters[3] + counters[4]


def read_memory():
    values = {}
    with (HOST_PROC / "meminfo").open(encoding="ascii") as meminfo:
        for line in meminfo:
            key, value = line.split(":", 1)
            if key in {"MemTotal", "MemAvailable"}:
                values[key] = int(value.strip().split()[0]) * 1024

    if "MemTotal" not in values or "MemAvailable" not in values:
        raise RuntimeError("Host memory totals were not found in /proc/meminfo")

    total_bytes = values["MemTotal"]
    available_bytes = values["MemAvailable"]
    return total_bytes - available_bytes, available_bytes, total_bytes


def send_metrics(cpu_percent):
    used_bytes, available_bytes, total_bytes = read_memory()
    event = {
        "_timestamp": datetime.now(timezone.utc).isoformat(timespec="milliseconds"),
        "host": HOST_NAME,
        "service": "crud-cicd-app",
        "cpu_percent": round(cpu_percent, 2),
        "memory_used_bytes": used_bytes,
        "memory_available_bytes": available_bytes,
        "memory_total_bytes": total_bytes,
        "memory_percent": round(used_bytes * 100 / total_bytes, 2),
    }
    request = urllib.request.Request(
        f"{OPENOBSERVE_URL}/api/default/ec2_metrics/_json",
        data=json.dumps([event]).encode("utf-8"),
        headers={
            "Authorization": f"Basic {base64.b64encode(OPENOBSERVE_AUTH.encode()).decode()}",
            "Content-Type": "application/json",
        },
        method="POST",
    )
    with urllib.request.urlopen(request, timeout=10) as response:
        if response.status < 200 or response.status >= 300:
            raise RuntimeError(f"OpenObserve rejected EC2 metrics with HTTP {response.status}")


def main():
    if not OPENOBSERVE_URL or not OPENOBSERVE_AUTH:
        print("EC2 metrics disabled; configure OPENOBSERVE_URL and OPENOBSERVE_AUTH.")
        return

    previous_total, previous_idle = read_cpu_snapshot()
    while True:
        time.sleep(COLLECTION_INTERVAL_SECONDS)
        current_total, current_idle = read_cpu_snapshot()
        total_delta = current_total - previous_total
        idle_delta = current_idle - previous_idle
        previous_total, previous_idle = current_total, current_idle

        if total_delta <= 0:
            print("EC2 metrics skipped; host CPU counters did not advance.")
            continue

        cpu_percent = max(0, min(100, (total_delta - idle_delta) * 100 / total_delta))
        try:
            send_metrics(cpu_percent)
        except (urllib.error.URLError, TimeoutError, RuntimeError) as error:
            print(f"Failed to send EC2 metrics to OpenObserve: {error}")
        else:
            print(f"Sent EC2 CPU and memory metrics for {HOST_NAME}.")


if __name__ == "__main__":
    main()
