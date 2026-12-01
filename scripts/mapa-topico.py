#!/usr/bin/env python3
"""Mapa inline de um tópico (padrão da skill lesson, no tema do site): uma fileira de etapas,
as peças-chave em dourado e notas curtas embaixo delas. Gera a mesma marcação do mapa do tópico Tokens.

uso: python3 scripts/mapa-topico.py docs/mapas.json
O JSON é uma lista de {"arquivo", "aria", "passos": [[título, sub, dourado?], ...], "notas": {"i": [linha, ...]}}.
O mapa entra logo antes de "## Por que isso importa". Tópico que já tem <figure class="diagrama"> é pulado; com --refazer, o mapa gerado antes é trocado.
Falha se algum texto não couber na sua caixa (estimativa por largura média de caractere)."""
import html, json, pathlib, re, sys

LARG, GAP, TOPO, ALT = 720, 24, 20, 64
esc = lambda s: html.escape(s, quote=True)
cabe = lambda txt, tam, w: len(txt) * tam * 0.56 <= w - 10  # largura média de um caractere ≈ 0,56 do corpo


def mapa(slug, aria, passos, notas):
    n = len(passos); w = (LARG - GAP * (n - 1)) / n
    nl = max((len(v) for v in notas.values()), default=0)
    h = TOPO + ALT + (18 + 18 * nl if nl else 0) + 4
    p = [f'<figure class="diagrama"><svg viewBox="0 0 {LARG} {h}" role="img" aria-label="{esc(aria)}">',
         f'<defs><marker id="seta-{slug}" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto">'
         '<path d="M0,0 L8,4 L0,8 z" fill="var(--muted)"/></marker></defs>']
    for i, (tit, sub, *ouro) in enumerate(passos):
        x = i * (w + GAP); cx = x + w / 2; dourado = bool(ouro and ouro[0])
        for txt, tam in ((tit, 14), (sub, 11)):
            if not cabe(txt, tam, w): sys.exit(f"{slug}: não cabe em {w:.0f}px: {txt!r}")
        fill, stroke = ("var(--gold-bg)", "var(--gold)") if dourado else ("var(--surface)", "var(--edge-strong)")
        p.append(f'<rect x="{x:.1f}" y="{TOPO}" width="{w:.1f}" height="{ALT}" rx="4" fill="{fill}" stroke="{stroke}"/>')
        p.append(f'<text x="{cx:.1f}" y="{TOPO + 29}" text-anchor="middle" font-size="14" font-weight="600" fill="var(--ink)">{esc(tit)}</text>')
        p.append(f'<text x="{cx:.1f}" y="{TOPO + 47}" text-anchor="middle" font-size="11" fill="{"var(--gold)" if dourado else "var(--muted)"}">{esc(sub)}</text>')
        if i < n - 1:
            p.append(f'<line x1="{x + w + 2:.1f}" y1="{TOPO + ALT / 2}" x2="{x + w + GAP - 2:.1f}" y2="{TOPO + ALT / 2}" '
                     f'stroke="var(--muted)" stroke-width="1.2" marker-end="url(#seta-{slug})"/>')
        linhas = notas.get(str(i), [])
        if linhas:
            p.append(f'<line x1="{cx:.1f}" y1="{TOPO + ALT}" x2="{cx:.1f}" y2="{TOPO + ALT + 18}" stroke="var(--gold)" stroke-dasharray="3 3"/>')
            for j, l in enumerate(linhas):
                lim = w + GAP + (w if i in (0, n - 1) else 0) / 2  # nota pode passar um pouco da caixa
                if not cabe(l, 12, lim): sys.exit(f"{slug}: nota longa demais: {l!r}")
                meia = len(l) * 12 * 0.56 / 2  # centraliza sob a caixa; encosta na borda só se não couber
                anc, tx = ("middle", cx) if cx - meia >= 0 and cx + meia <= LARG else ("start", 0) if i == 0 else ("end", LARG)
                p.append(f'<text x="{tx:.1f}" y="{TOPO + ALT + 36 + 18 * j}" text-anchor="{anc}" font-size="12" fill="var(--gold)">{esc(l)}</text>')
    p.append('</svg></figure>')
    return "".join(p)


def main(spec, refazer=False):
    raiz = pathlib.Path(__file__).resolve().parent.parent
    specs = json.load(open(spec))
    erros = []
    for t in specs:  # valida tudo antes de gravar qualquer arquivo
        try: mapa(pathlib.Path(t["arquivo"]).stem, t["aria"], t["passos"], t.get("notas", {}))
        except SystemExit as e: erros.append(str(e))
    if erros: sys.exit("\n".join(erros))
    for t in specs:
        f = raiz / t["arquivo"]; md = f.read_text()
        if refazer: md = re.sub(r'<figure class="diagrama"><svg[^>]*>(?:(?!</figure>).)*?<marker id="seta-[^"]+"(?:(?!</figure>).)*</figure>\n\n(?=## Por que isso importa)', "", md, count=1, flags=re.S)
        if '<figure class="diagrama"' in md: print("= já tem:", t["arquivo"]); continue
        alvo = re.search(r"^## Por que isso importa", md, re.M)
        if not alvo: sys.exit(f"sem '## Por que isso importa': {t['arquivo']}")
        slug = f.stem.split("-", 1)[1]
        fig = mapa(slug, t["aria"], t["passos"], t.get("notas", {}))
        f.write_text(md[:alvo.start()] + fig + "\n\n" + md[alvo.start():])
        print("ok:", t["arquivo"])


if __name__ == "__main__":
    main(sys.argv[1], '--refazer' in sys.argv)
