#!/usr/bin/env sh
# Downloads the two UPBEAT images from the old Lovable site into assets/img/.
# Run once from the repository root: sh fetch-images.sh
set -e
BASE="https://carl-mikael-portfolio.lovable.app/__l5e/assets-v1"
DIR="assets/img"
mkdir -p "$DIR"

curl -fsSL "$BASE/b972eef2-9922-42ef-915a-581d3771e087/upbeat-poster.jpg"      -o "$DIR/upbeat-poster.jpg"
curl -fsSL "$BASE/17113541-f007-44a1-a430-b759a620f2f2/upbeat-smart-bench.png" -o "$DIR/upbeat-smart-bench.png"
echo "Downloaded upbeat-poster.jpg and upbeat-smart-bench.png"
