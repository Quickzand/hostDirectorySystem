#!/bin/bash
# Takes a screenshot of every project in Sites that has an index.html.
# Run it again whenever you want fresh pictures: ./makePreviews.sh
# To redo only some of them: ./makePreviews.sh GizmoSite animatedBG2
cd "$(dirname "$0")" || exit 1
chrome="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
[ -x "$chrome" ] || { echo "Google Chrome is needed to take screenshots."; exit 1; }
mkdir -p previews
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT

if [ $# -eq 0 ]; then
	for folder in ../*/; do set -- "$@" "$(basename "$folder")"; done
fi

for name in "$@"; do
	[ "$name" = "hostDirectory" ] && continue
	[ -f "../$name/index.html" ] || continue
	url="http://localhost/$(/usr/bin/python3 -c 'import sys, urllib.parse; print(urllib.parse.quote(sys.argv[1]))' "$name")/"
	rm -f "$work/shot.png"
	# perl's alarm stops Chrome if a page never finishes loading.
	perl -e 'alarm 25; exec @ARGV' "$chrome" --headless --disable-gpu --mute-audio --hide-scrollbars \
		--no-first-run --user-data-dir="$work/profile" --window-size=1280,800 \
		--virtual-time-budget=5000 --screenshot="$work/shot.png" "$url" >/dev/null 2>&1
	if [ -s "$work/shot.png" ] && sips -s format jpeg -Z 640 "$work/shot.png" --out "previews/$name.jpg" >/dev/null 2>&1; then
		echo "Saved   $name"
	else
		echo "Skipped $name (no screenshot)"
	fi
done
