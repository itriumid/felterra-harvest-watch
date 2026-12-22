#!/bin/sh
# Draws frame.html to frame-desktop.png and frame-phone.png with Chrome, in a throwaway profile.
cd "$(dirname "$0")" || exit 1
shot() { "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --disable-gpu --allow-file-access-from-files --user-data-dir="$(mktemp -d)" --hide-scrollbars --virtual-time-budget=2000 --window-size="$2" --screenshot="$PWD/$1.png" "file://$(pwd | sed 's/ /%20/g')/frame.html$3" 2>&1 | grep -i "error:" ; }
shot frame-desktop 1600,900 "" & shot frame-phone 780,1688 "?phone" & wait
