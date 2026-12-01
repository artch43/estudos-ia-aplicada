/**
 * Tokens — o que o modelo realmente lê (Kokoro pm_alex, ~3:36). Cena contínua:
 *   Contrato → API: três problemas (grande demais, cortada, fatura alta) → recolhem no contrato
 *   Contrato vira a pergunta → Programa (tokenizador) corta em 6 pedaços → pedaços viram IDs → Modelo
 *   Pedaços viram letras (h u g p u n) → BPE junta ug, un, hug; o vocabulário ganha linhas
 *   Pergunta vira emoji → bytes
 *   Tudo recolhe no box Tokens; os três problemas renascem dele como Limite, Corte e Preço
 *   Três correções numeradas, cada uma acendendo o problema que remove
 */
import React from 'react';
import {AbsoluteFill} from 'remotion';
import {Ban, BookOpen, FileText, Languages, Receipt, Scissors} from 'lucide-react';
import {Cue, D, makePoster, makeStage, measure, Reveal, revealCues, Scene, useFontsReady, useT, W} from '../ds';
import {BLUE, Box, env, G, Glyphs, kf, LogoSvg, makeAt, mix, Obj, Roll, Sig, useK, Wire, lay} from '../kit';
import A from './current.anchors.json';
import WORDS from './current.words.json';

const a = A as Record<string, number>;
const at = makeAt(WORDS as any);
const RED = '#E5736B', GREEN = '#7ED3A0';
const END = a.end;
const sig = (x: number, c?: string, back?: boolean): Sig => ({at: x, c, back});

const prog = at('programa que corta');
const T = {
  contract: at('contrato de quarenta'), refuse: at('recusa'), cut: at('para no meio'), bill: at('fatura do mês'),
  one: at('causa é uma só'), think: at('Você pensou'), see: at('Veja o que'), q: at('como cancelo minha'), toModel: at('ao modelo'), prog,
  w: [at('Como.', prog), at('Canc.'), at('Elo.'), at('Minha.', prog), at('Assinatura.', prog), at('ponto de interrogação')],
  six: at('Seis pedaços'), split: at('cancelo foi partido'), space: at('o espaço antes'), num: at('trocado por um número'), sees: at('só enxerga'),
  en: at('em inglês dá'), name: at('têm nome'), tokens: at('tokens.', at('têm nome')), tkz: at('tokenizador.', at('têm nome')),
  why: at('Mas por que'), why2: at('assinatura virou'), dict: at('dicionário de pedaços'), vocab: at('vocabulário.', at('dicionário de pedaços')),
  toy: at('Um exemplo de brinquedo'), letters: at('só com letras'),
  ug: at('O par u'), ugN: at('ug.'), un: at('u, n aparece'), unN: at('un.'), hug: at('h com'), hugN: at('hug.'),
  common: at('palavras comuns'), rare: at('Palavras raras'), emoji: at('como um emoji'), bytes: at('bytes'), twoTok: at('Ou dois'),
  back: at('volte ao contrato'), all: at('medido em tokens'), lim: at('O limite'), corte: at('O corte'), hits: at('Se a resposta bate'),
  price: at('E o preço'), eg: at('Por exemplo: dois'), less: at('custam menos'), mult: at('multiplique'), diff: at('faz diferença'),
  how: at('como evitar'), f1: at('Primeiro:'), own: at('cada modelo tem'), p30: at('trinta por cento'), novo: at('modelo novo'), surpr: at('tira a surpresa'), count: at('contar os tokens'),
  f2: at('Segundo:'), json: at('JSON, código'), jsonEx: at('trecho de JSON'), j32: at('trinta e dois'), prosa: at('mesma quantidade de prosa'), p16: at('dezesseis.', at('mesma quantidade de prosa')),
  f3: at('Terceiro:'), budget: at('dividem o mesmo'), think2: at('pensa antes'), tight: at('teto apertado'), empty: at('resposta vazia'), reserve: at('Reserve o'),
  noStop: at('não para no meio'), fin: at('Resumindo'),
};

/* fio reto entre objetos fora da mesma linha, com sinais (como no exemplo aprovado) */
const CWire: React.FC<{a: Obj; b: Obj; draw: number; undraw?: number; sigs?: Sig[]}> = ({a, b, draw, undraw = 0, sigs = []}) => {
  const t = useT();
  const edge = (q: Obj, dx: number, dy: number) => { const s = Math.min(q.w / 2 / Math.abs(dx || 1e-6), q.h / 2 / Math.abs(dy || 1e-6)); return [q.x + dx * s, q.y + dy * s]; };
  const dx = b.x - a.x, dy = b.y - a.y; const [x1, y1] = edge(a, dx, dy), [x2, y2] = edge(b, -dx, -dy);
  const L = Math.max(0, draw - undraw); if (L < 0.005) return null;
  return <svg style={{position: 'absolute', left: 0, top: 0, overflow: 'visible'}} width={W} height={1080}>
    <line x1={x1} y1={y1} x2={mix(x1, x2, L)} y2={mix(y1, y2, L)} stroke={G.g4} strokeWidth={2} />
    {L > 0.99 && sigs.map((g, i) => { const h = Math.min(1, Math.max(0, (t - g.at) / 0.5)), tl = Math.min(1, Math.max(0, (t - g.at - 0.35) / 0.45));
      if (h <= 0 || tl >= 1) return null; const [f0, f1] = g.back ? [1 - h, 1 - tl] : [tl, h];
      return <line key={i} x1={mix(x1, x2, f0)} y1={mix(y1, y2, f0)} x2={mix(x1, x2, f1)} y2={mix(y1, y2, f1)} stroke={g.c ?? BLUE} strokeWidth={4} strokeLinecap="round" />; })}
  </svg>;
};

const ICON = 34, PAD = 36, LS = 34, CS = 30;
const Ic: React.FC<{I: React.FC<any>}> = ({I}) => <I size={ICON} color={G.g1} strokeWidth={1.6} style={{flexShrink: 0}} />;

const Main = () => {
  useFontsReady();
  const t = useT(); const k = useK();
  const X = (f: [number, number][]) => kf(t, f);
  /* largura de um Roll que cabe nos dois lados da troca: alarga antes, encolhe só depois que o novo entrou */
  const rw = (steps: [number, string][], size: number) => {
    let j = 0; for (let i = 0; i < steps.length; i++) if (t >= steps[i][0] - 0.4) j = i;
    const e = (x: string) => measure(x, size, 600);
    const [tj, cur] = steps[j]; if (j === 0) return e(cur);
    const prev = steps[j - 1][1], big = Math.max(e(prev), e(cur));
    return t < tj ? mix(e(prev), big, k(tj - 0.4, 0.4)) : mix(big, e(cur), k(tj + 0.4 + cur.length * 0.03, 0.4));
  };
  const bw = (steps: [number, string][], size = LS) => 2 * PAD + ICON + 18 + rw(steps, size);
  const grow = (o: Obj, s: number): Obj => ({...o, w: o.w * Math.max(s, 0.001), h: o.h * Math.max(s, 0.001), o: s > 0.02 ? (o.o ?? 1) : 0});

  /* ── pergunta / contrato: UM objeto a aula inteira ── */
  const qSteps: [number, string][] = [[0, 'Contrato · 40 páginas'], [T.q, 'Como cancelo minha assinatura?'], [T.emoji + 0.3, 'Emoji'], [T.bytes, 'F0 9F 98 80'],
    [T.twoTok, '1 ou 2 tokens'], [T.back, 'Contrato · 40 páginas'], [T.jsonEx + 0.3, 'JSON · 80 caracteres'], [T.prosa + 0.3, 'Prosa · 77 caracteres']];
  const toB = X([[T.think, 0], [T.think + 1.0, 1]]);
  const qS = k(T.contract - 0.3, 0.5);
  const toD = X([[T.all + 0.2, 0], [T.all + 1.1, 1]]);
  const Q0: Obj = {x: mix(mix(620, 960, toB), 470, toD), y: mix(mix(400, 250, toB), 440, toD), w: bw(qSteps), h: 100};
  Q0.hot = Math.max(env(t, T.bytes + 0.2, T.bytes + 1.4), env(t, T.jsonEx + 0.4, T.jsonEx + 1.6), env(t, T.prosa + 0.4, T.prosa + 1.6)); Q0.hc = BLUE;
  const Q = grow(Q0, qS);

  /* ── API → Modelo ── */
  const toM1 = X([[T.see, 0], [T.see + 1.0, 1]]), toM2 = toD;
  const mSteps: [number, string][] = [[0, 'API'], [T.toModel, 'Modelo'], [T.novo, 'Modelo novo']];
  const M0: Obj = {x: mix(mix(1300, 960, toM1), 1450, toM2), y: mix(mix(400, 820, toM1), 440, toM2), w: 2 * PAD + 40 + 18 + rw(mSteps, LS), h: 100};
  M0.hot = Math.max(env(t, T.sees + 0.4, T.sees + 1.4), env(t, T.sees + 1.6, T.sees + 2.6), env(t, T.novo, T.novo + 1.4)); M0.hc = T.novo < t ? BLUE : D.sand;
  const mS = k(T.contract + 0.2, 0.5);
  const M = grow(M0, mS);

  /* ── tokenizador e vocabulário ── */
  const kSteps: [number, string][] = [[0, 'Programa'], [T.tkz + 0.2, 'Tokenizador']];
  const tuckK = X([[T.all, 0], [T.all + 0.6, 1]]), tuckV = X([[T.all - 0.4, 0], [T.all + 0.2, 1]]);
  const K0: Obj = {x: 960, y: mix(420, 440, tuckK), w: bw(kSteps), h: 100, o: tuckK < 0.999 ? 1 : 0};
  K0.hot = Math.max(env(t, T.prog + 0.6, T.w[0]), env(t, T.tkz, T.tkz + 1.2), env(t, T.bytes + 0.5, T.bytes + 1.5)); K0.hc = BLUE;
  const K = grow(K0, k(T.prog, 0.5));
  const vRows = [k(T.ugN, 0.4), k(T.unN, 0.4), k(T.hugN, 0.4)];
  const vH = 100 + vRows.reduce((s, r) => s + r * 52, 0);
  const V0: Obj = {x: mix(1440, K0.x, tuckV), y: mix(420 + (vH - 100) / 2, K0.y, tuckV), w: mix(2 * PAD + ICON + 18 + 230, K0.w, tuckV), h: mix(vH, 100, tuckV), o: tuckV < 0.999 ? 1 : 0};
  V0.hot = Math.max(env(t, T.vocab, T.vocab + 1.2), env(t, T.ugN, T.ugN + 1), env(t, T.unN, T.unN + 1), env(t, T.hugN, T.hugN + 1), env(t, T.bytes + 1.0, T.bytes + 2.2));
  const V = grow(V0, k(T.dict + 0.2, 0.5));

  /* ── os pedaços: 6 chips, sempre os mesmos elementos (palavras → IDs → letras → BPE → Tokens) ── */
  const nm = (i: number) => T.num + i * 0.12, lt = (i: number) => T.letters + i * 0.1;
  const tokSteps: [number, string][] = [[T.all + 0.6, 'Tokens'], [T.p30, '+30% tokens'], [T.count, 'count_tokens'], [T.j32, '32 tokens'], [T.p16, '16 tokens'], [T.budget, 'Entrada + saída']];
  const cSteps: [number, string][][] = [
    [[0, 'Como'], [nm(0), '25418'], [lt(0), 'h'], [T.hugN, 'hug'], ...tokSteps],
    [[0, 'canc'], [nm(1), '81021'], [lt(1), 'u'], [T.ugN, 'ug']],
    [[0, 'elo'], [nm(2), '4299'], [lt(2), 'g']],
    [[0, 'minha'], [T.space + 0.3, '_minha'], [nm(3), '20427'], [lt(3), 'p']],
    [[0, 'assinatura'], [nm(4), '152389'], [lt(4), 'u'], [T.unN, 'un']],
    [[0, '?'], [nm(5), '30'], [lt(5), 'n']],
  ];
  // quem se funde em quem, e quando (o de índice maior desliza por baixo do menor)
  const into: [number, number, number][] = [[2, 1, T.ugN - 0.2], [5, 4, T.unN - 0.2], [1, 0, T.hugN - 0.2], [3, 0, T.all], [4, 0, T.all + 0.12]];
  const mf = cSteps.map((_, i) => { const m = into.find(([j]) => j === i); return m ? {to: m[1], f: X([[m[2], 0], [m[2] + 0.5, 1]])} : null; });
  const cS = cSteps.map((_, i) => k(T.w[i] - 0.1, 0.4));
  const cw = cSteps.map((s) => 2 * 26 + rw(s, CS));
  const effW = cw.map((w, i) => w * (1 - (mf[i]?.f ?? 0)));
  const xs = lay(960, effW, effW.slice(1).map((_, i) => 28 * (1 - (mf[i + 1]?.f ?? 0))));
  const toTok = X([[T.all + 0.2, 0], [T.all + 1.0, 1]]);
  const posOf = (i: number): number => { const m = mf[i]; return m ? mix(xs[i], posOf(m.to), m.f) : xs[i]; };
  const chips: Obj[] = cSteps.map((_, i) => {
    const m = mf[i];
    let x = posOf(i), y = 600, h = 76;
    if (i === 0) { x = mix(xs[0], 960, toTok); y = mix(600, 440, toTok); h = mix(76, 100, toTok); }
    return {x, y, w: cw[i], h, o: m && m.f >= 0.999 ? 0 : 1};
  });
  // depois da fusão final, os chips que ainda viajam seguem o chip 0
  [3, 4].forEach((j) => { const m = mf[j]!; if (m.f > 0) { chips[j].x = mix(xs[j], chips[0].x, m.f); chips[j].y = mix(600, chips[0].y, m.f); } });
  const cHot = cSteps.map((_, i) => {
    const said = env(t, T.w[i], T.w[i] + 0.8);
    const blue = Math.max(i === 1 || i === 2 ? env(t, T.split, T.split + 1.4) : 0, i === 3 ? env(t, T.space, T.space + 2.2) : 0,
      i === 1 || i === 2 ? env(t, T.why, T.why2) : 0, i === 4 ? env(t, T.why2, T.why2 + 1.2) : 0,
      i === 1 || i === 2 ? env(t, T.ug, T.ugN) : 0, i === 4 || i === 5 ? env(t, T.un, T.unN) : 0, i === 0 || i === 1 ? env(t, T.hug, T.hugN) : 0,
      i === 3 || i === 4 ? env(t, T.rare, T.rare + 1.6) : 0);
    const sand = Math.max(said, i === 0 ? env(t, T.common, T.rare) : 0, i === 0 ? env(t, T.all + 0.8, T.all + 1.8) : 0,
      i === 0 ? env(t, T.count + 0.6, T.count + 1.6) : 0, i === 0 ? env(t, T.j32, T.j32 + 1.4) : 0, i === 0 ? env(t, T.p16, T.p16 + 1.4) : 0, i === 0 ? env(t, T.budget, T.budget + 1.6) : 0);
    return blue > sand ? {hot: blue, hc: BLUE} : {hot: sand, hc: D.sand};
  });
  const live = chips.map((c, i) => grow({...c, ...cHot[i]}, cS[i]));
  const vis = cSteps.map((_, i) => (mf[i]?.f ?? 0) < 0.999);
  const ls = vis.map((v, i) => (v ? [chips[i].x - cw[i] / 2, chips[i].x + cw[i] / 2] : null)).filter(Boolean) as number[][];
  const row: Obj = ls.length ? {x: (Math.min(...ls.map((l) => l[0])) + Math.max(...ls.map((l) => l[1]))) / 2, y: 600, w: Math.max(...ls.map((l) => l[1])) - Math.min(...ls.map((l) => l[0])), h: 76} : {x: 960, y: 600, w: 10, h: 76};

  /* ── os três problemas: nascem sob o contrato, recolhem nele, renascem do box Tokens ── */
  const pSteps: [number, string][][] = [
    [[0, 'Grande demais'], [T.lim, 'Limite · janela']],
    [[0, 'Cortada'], [T.corte, 'Corte · max_tokens'], [T.tight, 'Teto apertado'], [T.empty, 'Resposta vazia'], [T.reserve + 0.5, 'Com folga']],
    [[0, 'Fatura alta'], [T.price, 'Preço · por MTok'], [T.less, 'US$ 0,00045'], [T.mult, '× 1 milhão'], [T.diff + 0.6, 'Preço · por MTok']],
  ];
  const pBorn = [T.refuse, T.cut, T.bill];
  const pIcon = [Ban, Scissors, Receipt];
  const pw = pSteps.map((s) => bw(s));
  const rowA = lay(960, pw, [60, 60]);
  const P: Obj[] = pSteps.map((_, i) => {
    const s = k(pBorn[i] - 0.1, 0.5);
    const tuck = X([[T.think + i * 0.1, 0], [T.think + 0.6 + i * 0.1, 1]]);
    const out = X([[T.all + 0.5 + i * 0.15, 0], [T.all + 1.3 + i * 0.15, 1]]);
    const base = t < T.back ? {x: mix(rowA[i], Q0.x, tuck), y: mix(680, Q0.y, tuck)} : {x: mix(chips[0].x, rowA[i], out), y: mix(chips[0].y, 760, out)};
    const shown = t < T.back ? (tuck < 0.999 ? 1 : 0) : (out > 0.001 ? 1 : 0);
    const sz = t < T.back ? s * mix(1, 0.3, tuck) : mix(0.3, 1, out);
    const red = i === 0 ? env(t, T.refuse + 0.3, T.one) : i === 1 ? Math.max(env(t, T.cut + 0.3, T.one), env(t, T.tight, T.reserve + 0.4)) : env(t, T.bill + 0.3, T.one);
    const named = env(t, [T.lim, T.corte, T.price][i], [T.lim, T.corte, T.price][i] + 1.6);
    const sand = Math.max(env(t, T.one, T.think), named, i === 1 ? env(t, T.hits, T.hits + 1.6) : 0, i === 2 ? env(t, T.less, T.diff + 1.2) : 0, env(t, T.fin + 0.8, END));
    const fix = i === 0 ? env(t, T.surpr, T.f2 - 0.3) : i === 2 ? Math.max(env(t, T.surpr, T.f2 - 0.3), env(t, T.json + 0.8, T.f3 - 0.3)) : env(t, T.reserve + 0.5, T.fin - 0.2);
    const top = Math.max(red, sand, fix);
    const o: Obj = {...base, w: pw[i], h: 100, o: shown, hot: top, hc: top === red ? RED : top === fix ? GREEN : D.sand};
    return grow(o, sz);
  });
  const pContent = (i: number) => (t < T.back ? k(pBorn[i] - 0.1, 0.5) > 0.98 && X([[T.think + i * 0.1, 0], [T.think + 0.2 + i * 0.1, 1]]) < 0.5 : X([[T.all + 0.5 + i * 0.15, 0], [T.all + 1.3 + i * 0.15, 1]]) > 0.98);

  /* ── inglês: 7 ── */
  const enS = k(T.en, 0.5) * (1 - k(T.name - 0.6, 0.4));
  const EN = grow({x: 1560, y: 250, w: bw([[0, 'Inglês · 7']]), h: 100, hot: env(t, T.en + 0.6, T.en + 2.2), hc: BLUE}, enS);

  /* ── contagens do BPE sobre os pares ── */
  const cnt = [{at: T.ug + 0.4, out: T.ugN, i: [1, 2], s: '20×'}, {at: T.un + 0.4, out: T.unN, i: [4, 5], s: '16×'}, {at: T.hug + 0.6, out: T.hugN, i: [0, 1], s: '15×'}];

  const showC = (i: number) => cS[i] > 0.98;
  const bg = (from: number, to: number, off = 0, c = BLUE): Sig[] => { const r: Sig[] = []; for (let x = from + off; x < to; x += 2.4) r.push(sig(x, c)); return r; };
  return (<AbsoluteFill>
    {/* fios */}
    <Wire a={Q} b={M} draw={k(T.contract + 0.6, 0.5)} undraw={k(T.think - 0.2, 0.3)}
      sigs={[sig(T.refuse - 0.6, BLUE), sig(T.refuse, RED, true), sig(T.cut - 0.6, BLUE), sig(T.cut, D.sand, true), sig(T.bill - 0.6, BLUE), sig(T.bill, D.sand, true)]} />
    <CWire a={Q} b={K} draw={k(T.prog + 0.4, 0.4)} undraw={k(T.all - 0.6, 0.3)} sigs={[sig(T.prog + 0.9, BLUE), sig(T.emoji + 0.4, BLUE), sig(T.bytes - 0.1, BLUE), ...bg(T.en + 2.5, T.why), ...bg(T.common, T.emoji - 0.5)]} />
    <CWire a={K} b={row} draw={k(T.w[0] - 0.5, 0.4)} undraw={k(T.all - 0.6, 0.3)} sigs={[sig(T.w[0] - 0.3, BLUE), sig(T.letters - 0.3, BLUE)]} />
    <Wire a={K} b={V} draw={k(T.vocab, 0.4)} undraw={k(T.all - 0.8, 0.3)}
      sigs={[sig(T.ugN - 0.5, BLUE), sig(T.unN - 0.5, BLUE), sig(T.hugN - 0.5, BLUE), sig(T.bytes + 0.4, BLUE), sig(T.bytes + 1.0, D.sand, true)]} />
    <CWire a={row} b={M} draw={k(T.sees - 0.4, 0.4)} undraw={k(T.toy, 0.3)} sigs={[sig(T.sees, BLUE), sig(T.sees + 1.2, BLUE), sig(T.en + 0.3, BLUE)]} />
    <Wire a={Q} b={live[0]} draw={k(T.all + 1.1, 0.4)} sigs={[sig(T.jsonEx + 0.5, BLUE), sig(T.prosa + 0.5, BLUE), ...bg(T.all + 2.0, T.jsonEx - 0.5), ...bg(T.f3, END - 1)]} />
    <Wire a={live[0]} b={M} draw={k(T.all + 1.1, 0.4)} sigs={[sig(T.f1 + 0.6, BLUE), sig(T.own + 0.4, BLUE), sig(T.p30 + 0.2, D.sand, true), sig(T.count + 0.2, BLUE), sig(T.think2 + 0.2, BLUE), ...bg(T.all + 2.6, T.f1), ...bg(T.surpr + 1.5, T.count - 0.5), ...bg(T.f2, END - 1, 0.6)]} />
    {P.map((p, i) => <CWire key={i} a={live[0]} b={p} draw={t > T.back ? k(T.all + 1.3 + i * 0.15, 0.4) : 0}
      sigs={[sig([T.lim, T.corte, T.price][i] - 0.2, BLUE), sig(i === 1 ? T.hits + 0.3 : i === 2 ? T.eg + 0.4 : T.lim + 2.4, BLUE), sig(i === 1 ? T.tight : i === 2 ? T.mult : T.surpr, BLUE), ...(i === 1 ? [sig(T.empty, RED)] : [])]} />)}

    {/* pergunta / contrato */}
    <Box s={Q} name="pergunta">{qS > 0.98 && <><Ic I={FileText} /><Roll size={LS} steps={qSteps} /></>}</Box>
    <Box s={EN} name="ingles">{enS > 0.98 && <><Ic I={Languages} /><Glyphs text="Inglês · 7" at={T.en + 0.2} size={LS} /></>}</Box>

    {/* vocabulário (atrás do tokenizador, para deslizar por baixo) */}
    <Box s={V} name="vocab">{k(T.dict + 0.2, 0.5) > 0.98 && tuckV < 0.3 && <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 0}}>
      <div style={{display: 'flex', alignItems: 'center', gap: 18, height: 60}}><Ic I={BookOpen} /><Glyphs text="Vocabulário" at={T.vocab} size={32} /></div>
      {['ug', 'un', 'hug'].map((s, i) => vRows[i] > 0.02 && <div key={s} style={{height: 52 * vRows[i], overflow: 'hidden', fontFamily: '"M PLUS 1 Code", monospace', fontSize: 30, color: D.sand, opacity: vRows[i]}}>{s}</div>)}
    </div>}</Box>
    <Box s={K} name="tokenizador">{k(T.prog, 0.5) > 0.98 && tuckK < 0.3 && <><Ic I={Scissors} /><Roll size={LS} steps={kSteps} /></>}</Box>

    {/* pedaços (maior índice primeiro: desliza por baixo do menor) */}
    {[5, 4, 3, 2, 1, 0].map((i) => vis[i] && <Box key={i} s={live[i]} name={`chip${i}`}>{showC(i) && (mf[i]?.f ?? 0) < 0.3 &&
      <Roll size={CS} steps={cSteps[i]} color={t > T.num && t < T.letters ? G.g1 : D.text} />}</Box>)}

    {/* contagens */}
    {cnt.map((c) => { const x = (chips[c.i[0]].x + chips[c.i[1]].x) / 2;
      return t > c.at - 0.2 && t < c.out + 1 && <div key={c.s} style={{position: 'absolute', left: x - 80, width: 160, top: 508, textAlign: 'center'}}>
        <Glyphs text={c.s} at={c.at} out={c.out} size={28} mono color={BLUE} weight={500} /></div>; })}

    {/* modelo */}
    <Box s={M} name="modelo">{mS > 0.98 && <><LogoSvg n="claude" s={40} /><Roll size={LS} steps={mSteps} /></>}</Box>

    {/* três problemas */}
    {P.map((p, i) => { const I = pIcon[i]; return <Box key={i} s={p} name={`p${i}`}>{pContent(i) && <><Ic I={I} /><Roll size={LS} steps={pSteps[i]} /></>}</Box>; })}

    {/* título */}
    <div style={{position: 'absolute', left: 0, width: W, top: 96, textAlign: 'center',
      opacity: Math.max(k(T.six, 0.3) * (1 - k(T.space - 0.4, 0.3)), k(T.toy, 0.3) * (1 - k(T.emoji - 0.4, 0.3)), k(T.f1 - 0.1, 0.3))}}>
      <Roll size={52} steps={[[T.six, '6 pedaços'], [T.toy, 'Exemplo de brinquedo'], [T.f1 - 0.1, '1. Conte tokens'], [T.f2, '2. JSON gasta mais'], [T.f3, '3. Reserve folga'], [T.fin, 'Cobra, limita e corta: por token.']]}
        colorAt={[T.fin, D.sand]} />
    </div>

    <Reveal at={T.tokens} dur={2.0} term="Tokens" def="os pedaços de texto que o modelo lê e escreve" />
  </AbsoluteFill>);
};

export const SCENES: Scene[] = [{from: 0, to: END, C: Main, cues: [...revealCues(T.tokens)] as Cue[]}];
export const DUR = END;
export const Stage = makeStage('current.mp3', SCENES);
export const Poster = makePoster('AULA', 'Tokens', 'O que o modelo realmente lê');
