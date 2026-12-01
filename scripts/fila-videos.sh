#!/usr/bin/env bash
# Executor único e sequencial dos vídeos: lê pares "slug caminho-do-tópico" (um por linha) de um arquivo
# e roda scripts/fazer-video.sh para cada um, pulando os que já têm vídeo publicado.
# Um lock (diretório) impede duas cópias ao mesmo tempo. Não usa pgrep (que casaria consigo mesmo).
# uso: nohup scripts/fila-videos.sh lista.txt > fila.log 2>&1 &
cd "$(dirname "$0")/.."
LOCK=/tmp/fila-videos.lock
mkdir "$LOCK" 2>/dev/null || { echo "já existe uma fila rodando ($LOCK)"; exit 1; }
trap 'rmdir "$LOCK"' EXIT
while read -r slug topico; do
  [ -z "$slug" ] && continue
  rel="${topico#conteudo/}"; nome="$(basename "$rel" .md)"; nome="${nome#[0-9][0-9]-}"
  if [ -f "public/videos/$(dirname "$rel")/$nome.mp4" ] && grep -q '^video:' "$topico"; then echo "= já publicado: $slug"; continue; fi
  echo "▶ $(date +%H:%M) $slug"
  scripts/fazer-video.sh "$slug" "$topico" < /dev/null 2>&1 | grep -E "ok: public|✗|OVERFLOW|frase|Error" || echo "✗ falhou: $slug"
done < "$1"
echo "■ fim $(date +%H:%M)"
