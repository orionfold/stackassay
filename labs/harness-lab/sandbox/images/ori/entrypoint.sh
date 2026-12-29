#!/bin/sh
# Seed the tmpfs home with the global workspace built into the image, then run ori.
set -e
mkdir -p "$HOME/.ori"
[ -d "$HOME/.ori/global" ] || cp -a /opt/ori-seed/.ori/global "$HOME/.ori/global"
exec ori "$@"
