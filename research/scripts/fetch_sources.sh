#!/usr/bin/env bash
# Resumable, rate-limit-friendly downloader. Skips files that are already complete PDFs.
# A file of exactly 1048576 bytes is a truncated Wayback capture and is re-tried with other captures.
# Usage: bash research/scripts/fetch_sources.sh   (from repo root)
cd "$(dirname "$0")/../sources" && mkdir -p upsc
ok() { [ -f "$1" ] && [ "$(head -c 5 "$1")" = "%PDF-" ] && [ "$(stat -c %s "$1")" -ne 1048576 ] && tail -c 1100 "$1" | grep -q '%%EOF'; }
grep -v '^#' urls.txt | while read -r name url; do
  [ -z "$name" ] && continue
  f="upsc/$name"; ok "$f" && { echo "have  $name"; continue; }
  curl -sL --max-time 300 -A "Mozilla/5.0" -o "$f" "$url"; ok "$f" && { echo "live  $name"; continue; }
  # all Wayback captures of this URL, newest first
  caps=$(curl -s --max-time 120 "http://web.archive.org/cdx/search/cdx?url=${url#*://}&fl=timestamp,length&filter=statuscode:200" | sort -r | awk '{print $1}')
  for ts in $caps; do
    sleep 15
    curl -sL --max-time 300 -A "Mozilla/5.0" -o "$f" "https://web.archive.org/web/${ts}id_/$url"
    ok "$f" && { echo "wb$ts $name"; break; }
  done
  ok "$f" || echo "FAIL  $name ($(stat -c %s "$f" 2>/dev/null) bytes)"
  sleep 10
done
( cd upsc && sha256sum *.pdf > ../SHA256SUMS )
echo DONE
