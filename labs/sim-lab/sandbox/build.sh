#!/bin/sh
# Build the τ²-bench image with exactly the tag sim/tau2.ts runs (localhost/ never resolves on a registry).
set -eu
cd "$(dirname "$0")"
docker build -t localhost/sim-lab/tau2:2.0.0 tau2
