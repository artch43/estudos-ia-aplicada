#!/usr/bin/env python3
"""Gera lessons/<slug>/scenes.tsx a partir de lessons/<slug>/spec.json usando o motor genérico
lessons/_engine/flow-template.tsx. Valida antes que toda frase referenciada exista na narração
(words.json), para o erro aparecer aqui e não no render.
uso: python3 scripts/gerar-cena.py lessons/<slug>"""
import json, re, sys, unicodedata
from pathlib import Path

raiz = Path(__file__).resolve().parent.parent
aula = Path(sys.argv[1]).resolve()
spec = json.loads((aula / "spec.json").read_text())
words = json.loads((aula / "words.json").read_text())

norm = lambda s: re.sub(r"[^a-z0-9@.-]", "", unicodedata.normalize("NFD", s.lower()).encode("ascii", "ignore").decode()).rstrip(".")
W = [(norm(w["w"]), w["t"]) for w in words]

def acha(frase, depois=0.0):
    ps = [norm(p) for p in frase.split() if norm(p)]
    for i, (w, t) in enumerate(W):
        if t < depois: continue
        if all(i + j < len(W) and W[i + j][0] == p for j, p in enumerate(ps)): return t
    return None

cache = {}
def resolve(ref):
    if ref in cache: return cache[ref]
    s, off = ref.strip(), 0.0
    m = re.search(r"([+-]\d+(\.\d+)?)$", s)
    if m and not re.match(r"^\d", s): off = float(m.group(1)); s = s[: -len(m.group(1))].strip()
    if s in ("0", "", "end"): v = 0.0
    else:
        p, _, after = s.partition("|")
        v = acha(p, resolve(after) if after else 0.0)
        if v is None: sys.exit(f"frase não encontrada na narração: {p!r} (ref {ref!r})")
    cache[ref] = v + off
    return cache[ref]

def refs(o):
    if isinstance(o, dict):
        for k, v in o.items():
            if k in ("born", "gone", "at") and isinstance(v, str): yield v
            else: yield from refs(v)
    elif isinstance(o, list):
        if len(o) >= 2 and isinstance(o[0], str) and isinstance(o[1], (str, int, float)) and not isinstance(o[1], bool):
            yield o[0]
            if len(o) >= 2 and isinstance(o[1], str) and (len(o) == 3 and isinstance(o[2], str) or len(o) == 2 and o[0] != o[1] and False): pass
        for v in o: yield from refs(v)

def todas(o, campo=None):
    """todas as referências de tempo do spec, por posição conhecida"""
    out = []
    for b in o.get("boxes", []):
        out += [b["born"]] + [s[0] for s in b["steps"]] + [h[0] for h in b.get("hot", [])] + [h[1] for h in b.get("hot", [])]
        out += [m[0] for m in b.get("moves", [])] + ([b["gone"]] if b.get("gone") else [])
        for r in b.get("rows", []):
            out += [r["born"]] + [s[0] for s in r["steps"]] + ([r["gone"]] if r.get("gone") else []) + [x for h in r.get("hot", []) for x in h[:2]]
    for w in o.get("wires", []):
        out += [w["born"]] + ([w["gone"]] if w.get("gone") else []) + [s[0] for s in w.get("sigs", [])] + [x for b in w.get("bg", []) for x in b[:2]]
    if o.get("title"): out += [s[0] for s in o["title"]["steps"]] + [x for w in o["title"]["windows"] for x in w]
    if o.get("reveal"): out.append(o["reveal"]["at"])
    return out

for r in todas(spec): resolve(r)
tpl = (raiz / "lessons/_engine/flow-template.tsx").read_text()
corpo = "const SPEC: any = " + json.dumps(spec, ensure_ascii=False, indent=1) + ";"
tsx = re.sub(r"/\*SPEC\*/.*?/\*END\*/", "/*SPEC*/\n" + corpo.replace("\\", "\\\\") + "\n/*END*/", tpl, flags=re.S)
(aula / "scenes.tsx").write_text(tsx)
print(f"ok: {aula.name}/scenes.tsx ({len(spec.get('boxes', []))} caixas, {len(spec.get('wires', []))} fios, {len(cache)} tempos)")
