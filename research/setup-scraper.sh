#!/bin/sh
set -eu
revision=c376c34efc5e90dc4c76c56cfaab26aefad85d92
repo=work/threads-scraper
mkdir -p work
if [ ! -d "$repo" ]; then
  git clone --no-checkout https://github.com/omkarcloud/threads-scraper.git "$repo"
  git -C "$repo" checkout --detach "$revision"
fi
test "$(git -C "$repo" rev-parse HEAD)" = "$revision" || { echo "Unexpected scraper revision" >&2; exit 1; }
python3 -m venv work/scraper-env
work/scraper-env/bin/python -m pip install curl_cffi==0.13.0 marshmallow==4.0.1
