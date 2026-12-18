#!/usr/bin/env bash
# Faux « gh » de tests/ci-tests-serveur-cibles.test.mjs (la publication,
# rejouée). Il lit ses réponses dans $GH_DONNEES, note chaque appel, et sa
# branche site-en-ligne refuse de reculer, comme GitHub.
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
ancetre() { git -C "$GH_DEPOT" merge-base --is-ancestor "$1" "$2"; }
[ -f "$GH_DONNEES/panne" ] && { echo "gh: Server Error (HTTP 500)" >&2; exit 1; }
case "$methode $chemin" in
  "GET repos/"*"/actions/workflows/verifications.yml/runs?head_sha="*)
    sha=${chemin#*head_sha=}; sha=${sha%%&*}
    f="$GH_DONNEES/runs.json"
    # Une liste « en retard », servie une seule fois.
    if [ -f "$GH_DONNEES/retard.json" ]; then f="$GH_DONNEES/retard-servi.json"; mv "$GH_DONNEES/retard.json" "$f"; fi
    jq --arg s "$sha" '{workflow_runs: [.workflow_runs[] | select(.head_sha == $s)]}' "$f" | jq -r "$filtre" ;;
  "GET repos/"*"/git/ref/heads/site-en-ligne")
    [ -f "$GH_DONNEES/ref" ] || { echo "{\"message\":\"Not Found\",\"status\":\"404\"}"; echo "gh: Not Found (HTTP 404)" >&2; exit 1; }
    jq -n --arg s "$(cat "$GH_DONNEES/ref")" '{object: {sha: $s}}' | jq -r "$filtre" ;;
  "GET repos/"*"/compare/"*)
    paire=${chemin##*/compare/}; base=${paire%%...*}; tete=${paire##*...}
    if [ "$base" = "$tete" ]; then etat=identical
    elif ancetre "$base" "$tete"; then etat=ahead
    elif ancetre "$tete" "$base"; then etat=behind
    else etat=diverged; fi
    # Une course : la branche a bougé entre la comparaison et la mise à jour.
    [ -f "$GH_DONNEES/course" ] && etat=behind
    jq -n --arg e "$etat" '{status: $e}' | jq -r "$filtre" ;;
  "POST repos/"*"/git/refs")
    [ -f "$GH_DONNEES/ref" ] && { echo "gh: Reference already exists (HTTP 422)" >&2; exit 1; }
    valeur sha > "$GH_DONNEES/ref" ;;
  "PATCH repos/"*"/git/refs/heads/site-en-ligne")
    [ -f "$GH_DONNEES/patch-refuse" ] && { echo "gh: Validation Failed (HTTP 422)" >&2; exit 1; }
    nouveau=$(valeur sha)
    [ "$(valeur force)" = "true" ] || ancetre "$(cat "$GH_DONNEES/ref")" "$nouveau" \
      || { echo "gh: Update is not a fast forward (HTTP 422)" >&2; exit 1; }
    echo "$nouveau" > "$GH_DONNEES/ref" ;;
  *) echo "faux gh : appel inattendu $methode $chemin" >&2; exit 3 ;;
esac
