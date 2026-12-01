#!/usr/bin/env bash
# Mostra, para cada tópico de uma pasta de etapa, o arquivo, o título e o "Resumo para fixar".
# uso: scripts/resumos-etapa.sh conteudo/02-rag
for f in "$1"/[0-9][0-9]-*.md; do
  case "$f" in */00-*) continue;; esac
  echo "== $(basename "$f") · $(grep -m1 '^titulo:\|^title:' "$f" | cut -d: -f2- | tr -d '"')"
  awk '/^## Resumo para fixar/{p=1;next} /^## /{p=0} p' "$f" | grep -v '^$' | cut -c1-260
done
