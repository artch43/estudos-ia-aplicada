#!/usr/bin/env bash
# Resumo compacto de um tópico para escrever o roteiro do vídeo: parágrafo, títulos e "Resumo para fixar".
f="$1"
awk '/^## Em um parágrafo/{p=1;next} /^## /{p=0} p' "$f" | tr -s '\n' | cut -c1-500
echo "-- seções:"; grep -E "^#{2,4} " "$f" | grep -vE "Vídeos|Fontes|Conecta|Como estudar|Para ir além" | tr '\n' '|'
echo; echo "-- resumo:"; awk '/^## Resumo para fixar/{p=1;next} /^## /{p=0} p' "$f" | grep -v "^$" | cut -c1-260
