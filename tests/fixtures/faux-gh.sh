#!/usr/bin/env bash
set -u
methode=GET; chemin=""; filtre="."; champs=()
shift
while [ $# -gt 0 ]; do
  case "$1" in
    -X) methode=$2; shift 2 ;;
    --jq) filtre=$2; shift 2 ;;
    -f|-F) champs+=("$2"); shift 2 ;;
    --silent) shift ;;
    *) chemin=$1; shift ;;
  esac
done
echo "$methode $chemin" >> "$GH_DONNEES/journal"
valeur() { for c in "${champs[@]}"; do [ "${c%%=*}" = "$1" ] && echo "${c#*=}"; done; }
[ -f "$GH_DONNEES/panne" ] && { echo "gh: Server Error (HTTP 500)" >&2; exit 1; }
case "$methode $chemin" in
  "GET repos/"*"/actions/workflows/verifications.yml/runs?"*)
    page=${chemin##*page=}
    f="$GH_DONNEES/runs-$page.json"; [ -f "$f" ] || f="$GH_DONNEES/vide.json"
    jq -r "$filtre" "$f" ;;
  "GET repos/"*"/actions/runs/"*)
    jq -r "$filtre" "$GH_DONNEES/passage.json" ;;
  "GET repos/"*"/git/ref/heads/site-en-ligne")
    [ -f "$GH_DONNEES/ref" ] || { echo "gh: Not Found (HTTP 404)" >&2; exit 1; }
    jq -n --arg s "$(cat "$GH_DONNEES/ref")" '{object: {sha: $s}}' | jq -r "$filtre" ;;
  "POST repos/"*"/git/refs")
    [ -f "$GH_DONNEES/ref" ] && { echo "gh: Reference already exists (HTTP 422)" >&2; exit 1; }
    valeur sha > "$GH_DONNEES/ref" ;;
  "PATCH repos/"*"/git/refs/heads/site-en-ligne")
    nouveau=$(valeur sha)
    [ "$(valeur force)" = "true" ] \
      || git -C "$GH_DEPOT" merge-base --is-ancestor "$(cat "$GH_DONNEES/ref")" "$nouveau" \
      || { echo "gh: Update is not a fast forward (HTTP 422)" >&2; exit 1; }
    echo "$nouveau" > "$GH_DONNEES/ref" ;;
  *) echo "faux gh : appel inattendu $methode $chemin" >&2; exit 3 ;;
esac
