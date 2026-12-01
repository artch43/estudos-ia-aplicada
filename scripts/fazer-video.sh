#!/usr/bin/env bash
# Pipeline completo de um vídeo de tópico (skill video-lesson + motor genérico):
#   narração (Kokoro pm_alex) → scenes.tsx a partir do spec.json → revisão automática → render → publicação no tópico.
# uso: scripts/fazer-video.sh <slug> <conteudo/.../topico.md>
# Precisa de lessons/<slug>/script.json e lessons/<slug>/spec.json. Para na primeira falha.
set -euo pipefail
cd "$(dirname "$0")/.."
slug="$1"; topico="$2"; L="lessons/$slug"; SK="$HOME/.claude/skills/video-lesson/scripts"
n=$(python3 -c "import json,sys;print(sum(len(l['text']) for l in json.load(open(sys.argv[1]))['lines']))" "$L/script.json")
[ "$n" -ge 3000 ] || { echo "✗ roteiro curto: $n caracteres (mínimo 3000, ~3:20)"; exit 1; }
[ -f "$L/words.json" ] && [ "$L/words.json" -nt "$L/script.json" ] || bash "$SK/voice.sh" "$L" --voice pm_alex 2>&1 | grep "^ok" || { echo "✗ narração"; exit 1; }
python3 scripts/gerar-cena.py "$L"
out=$(bash "$SK/review.sh" "$L" 2>&1 || true)
echo "$out" | grep -E "OVERFLOW|blinks:|✓|✗|error" | head -6
echo "$out" | grep -q "✓ automatic checks ok" || { echo "✗ revisão: $slug"; exit 1; }
bash "$SK/render.sh" "$L" 2>&1 | tail -1
scripts/publicar-video.sh "$L" "$topico"
