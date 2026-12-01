#!/usr/bin/env bash
# Publica o vídeo de uma aula (skill video-lesson) num tópico do site.
# uso: scripts/publicar-video.sh <pasta-da-aula> <arquivo-do-topico.md>
#   ex.: scripts/publicar-video.sh lessons/tokens conteudo/01-fundamentos/01-tokens.md
# Comprime (H.264 CRF 30: as cenas são quase todas fundo preto, ~4 MB por 3–4 min),
# copia vídeo e pôster para public/videos/<pasta-do-topico>/ e grava `video:` no frontmatter.
set -euo pipefail
cd "$(dirname "$0")/.."
aula="$1"; topico="$2"
[ -f "$aula/video.mp4" ] || { echo "falta $aula/video.mp4 (rode render.sh)"; exit 1; }
[ -f "$topico" ] || { echo "tópico não encontrado: $topico"; exit 1; }
rel="${topico#conteudo/}"; pasta="$(dirname "$rel")"; nome="$(basename "$rel" .md)"; nome="${nome#[0-9][0-9]-}"
dest="public/videos/$pasta"; mkdir -p "$dest"
ffmpeg -v error -y -i "$aula/video.mp4" -c:v libx264 -crf 30 -preset slow -tune animation -pix_fmt yuv420p \
  -c:a aac -b:a 96k -movflags +faststart "$dest/$nome.mp4"
cp "$aula/poster.jpg" "$dest/$nome.jpg"
campo="video: videos/$pasta/$nome.mp4"
if grep -q '^video:' "$topico"; then sed -i '' "s|^video:.*|$campo|" "$topico"
else awk -v c="$campo" 'NR>1 && !feito && /^---$/ {print c; feito=1} {print}' "$topico" > "$topico.tmp" && mv "$topico.tmp" "$topico"; fi
echo "ok: $dest/$nome.mp4 ($(du -h "$dest/$nome.mp4" | cut -f1)) → $topico"
