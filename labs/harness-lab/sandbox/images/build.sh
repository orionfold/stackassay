#!/bin/sh
# Build the locally made harness images with exactly the tags harnesses.ts runs. The localhost/ prefix
# cannot resolve on Docker Hub, and the sandbox runs these with --pull=never.
set -eu
cd "$(dirname "$0")"
docker build -t localhost/harness-lab/ori:0.17.0 ori
docker build -t localhost/harness-lab/claude-code:2.1.326 claude-code
docker build -t localhost/harness-lab/mini-swe-agent:2.4.6 mini-swe-agent
