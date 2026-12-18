#!/usr/bin/env sh
# Downloads the project images from the old Lovable site into assets/img/.
# Run once from the repository root: sh fetch-images.sh
set -e
BASE="https://carl-mikael-portfolio.lovable.app"
DIR="assets/img"
mkdir -p "$DIR"

get() { curl -fsSL "$BASE/$1" -o "$DIR/$2" && echo "ok  $2"; }

get "__l5e/assets-v1/b972eef2-9922-42ef-915a-581d3771e087/upbeat-poster.jpg"      upbeat-poster.jpg
get "__l5e/assets-v1/17113541-f007-44a1-a430-b759a620f2f2/upbeat-smart-bench.png" upbeat-smart-bench.png
get "assets/sunbound-CxFqxrbd.jpg"   sunbound.jpg
get "assets/sunbound-1-C3rFSMVq.jpg" sunbound-1.jpg
get "assets/sunbound-3-z4xiuRkS.jpg" sunbound-2.jpg
get "assets/sunbound-5-ZSuMWM6V.jpg" sunbound-3.jpg
get "assets/sunbound-4-C4Zei5Fy.jpg" sunbound-4.jpg
get "assets/sunbound-2-CrFNZpYt.jpg" sunbound-5.jpg
get "assets/sunbound-6-CIbtogTO.jpg" sunbound-6.jpg
get "assets/yumeko-2-wWd8gE.png"     yumeko.png
