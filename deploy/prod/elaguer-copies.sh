#!/usr/bin/env bash
# Les copies des sauvegardes sur le Mac (make prod-sauvegardes) gardées 6 mois au plus, comme sur
# le serveur (backend/src/jobbot/backup.py, KEEP_MONTHS = 6 mois de 31 jours ; décision de Kevin
# du 2.12.2026, docs/decisions/2026-12-02-1635-suppression-compte.md, point 1).
#
#   elaguer-copies.sh DOSSIER [AUJOURDHUI]      AUJOURDHUI : AAAA-MM-JJ (pour les tests)
#
# Efface les sauvegardes « jobA1-AAAA-MM-JJ-HHMM….jobA1backup » de plus de 186 jours ; la plus
# récente reste toujours, même plus vieille (comme sur le serveur). Ne touche à rien d'autre
# (suppressions.json reste). Signale une copie qui ne commence pas par l'en-tête chiffré.
set -euo pipefail

dossier="${1:?usage : elaguer-copies.sh DOSSIER [AAAA-MM-JJ]}"
aujourdhui="${2:-$(date +%Y-%m-%d)}"
JOURS=186

# GNU date (Linux) ou BSD date (macOS).
limite="$(date -d "$aujourdhui - $JOURS days" +%Y-%m-%d 2>/dev/null \
  || date -j -v-"$JOURS"d -f %Y-%m-%d "$aujourdhui" +%Y-%m-%d)"

copies=()
while IFS= read -r nom; do
  copies+=("$nom")
done < <(find "$dossier" -maxdepth 1 -type f -name 'jobA1-*.jobA1backup' -exec basename {} \; \
  | grep -E '^jobA1-[0-9]{4}-[0-9]{2}-[0-9]{2}-[0-9]{4}' | sort)

[ "${#copies[@]}" -gt 0 ] || exit 0
plus_recente="${copies[${#copies[@]}-1]}"

effacees=0
for nom in "${copies[@]}"; do
  if [ "$(head -c 8 "$dossier/$nom")" != "JOBA1SV1" ]; then
    echo "⚠ $nom ne commence pas par l'en-tête chiffré de jobA1 : à vérifier." >&2
  fi
  jour="${nom:6:10}"
  if [ "$nom" != "$plus_recente" ] && [[ "$jour" < "$limite" ]]; then
    rm -f "$dossier/$nom"
    effacees=$((effacees + 1))
  fi
done
echo "✓ Copies de plus de 6 mois effacées : $effacees"
