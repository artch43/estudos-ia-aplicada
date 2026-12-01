/**
 * Temperatura e top-p — a roleta do próximo token (Kokoro pm_alex, ~3:15). Cena contínua:
 *   E-mail → Modelo → Cobrança / Suporte (mesmo e-mail, resposta diferente) → categorias recolhem no Modelo
 *   E-mail vira "A capital da França é"; o Modelo dá notas a 4 candidatos (linhas) → viram % → roleta gira
 *   A mesma roleta: T = 0,2 (Paris 100%) → T = 2 (Paris 72%) → mil sorteios
 *   Linhas viram "o gato subiu no" (6 candidatos) → top-p 0,9 corta carro e lua → França: sobra Paris
 *   Correções: um botão por vez · confira o modelo (Sonnet recusa) · T = 0 não basta, use schema
 */
import React from 'react';
import {AbsoluteFill, Easing, interpolate} from 'remotion';
import {Mail, Tag} from 'lucide-react';
import {Cue, D, makePoster, makeStage, measure, MONO, Reveal, revealCues, Scene, useFontsReady, useT, W} from '../ds';
import {BLUE, Box, cl, env, G, kf, LogoSvg, makeAt, mix, Obj, Roll, Sig, useK, Wire, Glyphs} from '../kit';
import A from './current.anchors.json';
import WORDS from './current.words.json';

const a = A as Record<string, number>;
const at = makeAt(WORDS as any);
const RED = '#E5736B', GREEN = '#7ED3A0';
const END = a.end;
const sig = (x: number, c?: string, back?: boolean): Sig => ({at: x, c, back});

const ent = at('Telhado, muro');
const T = {
  sep: at('separar e-mails'), cobr: at('Cobrança.'), sup: at('Suporte.'), why: at('Ela vem do jeito'), nota: at('dá uma nota'),
  frase: at('a capital da França'), paris: at('Paris ganha'), aw: at('A palavra a'), lyon: at('Lyon,'), lond: at('Londres,'),
  pct: at('Essas notas viram'), roleta: at('imagine uma roleta'), gira: at('gira a roleta'), nome: at('amostragem.'),
  saiP: at('sai Paris'), outra: at('sai outra'), cls: at('No seu classificador'), grande: at('Cobrança era grande'), supT: at('Suporte também'),
  giro: at('Um giro diferente'), bot: at('Existem dois botões'), temp: at('O primeiro é a temperatura'), divide: at('Ela divide'),
  t02: at('Temperatura baixa'), afastam: at('se afastam'), t2: at('Temperatura alta'), aprox: at('se aproximam'), mil: at('Em mil sorteios'),
  esc: at('mais sujeita'), rep: at('Repare: a temperatura'), topp: at('O segundo botão'), cauda: at('Ele corta a cauda'), gato: at('o gato subiu'),
  carro: at('Carro, seis'), lua: at('Lua, menos'), com: at('Com top-p de'), soma: at('você soma as fatias'),
  ent, muro: at('muro,', ent), sofa: at('sofá', ent), arm: at('armário', ent), carroCut: at('Carro e lua'), saem: at('saem do sorteio'),
  fr: at('na frase da França'), sozinho: at('Paris sozinho'), sobra: at('Sobra um candidato'), graca: at('Essa é a graça'), cresce: at('grupo cresce'), encolhe: at('encolhe'),
  como: at('como usar isso'), f1: at('Primeiro: mexa'), varias: at('várias execuções'), f2: at('Segundo: confira'), sonnet: at('O Claude Sonnet'),
  erro: at('volta com erro'), haiku: at('No Claude Haiku'), ali: at('Ali, quem controla'), prompt: at('é o prompt'),
  f3: at('Terceiro: temperatura'), garantia: at('não é garantia'), certa: at('resposta certa'), codigo: at('Se o seu código'),
  estr: at('use saída estruturada'), schema: at('um schema'), exist: at('categorias que existem'), fin: at('Resumindo'),
};

/* ── probabilidades da roleta (6 fatias), por fase ── */
const FR = [0.949, 0.029, 0.014, 0.008, 0, 0];
const STATES: [number, number[]][] = [
  [0, FR], [T.grande, [0.7, 0.3, 0, 0, 0, 0]], [T.bot, FR], [T.afastam, [1, 0, 0, 0, 0, 0]], [T.aprox, [0.721, 0.125, 0.088, 0.065, 0, 0]],
  [T.gato + 0.6, [0.322, 0.264, 0.195, 0.145, 0.059, 0.016]], [T.saem, [0.348, 0.285, 0.211, 0.156, 0, 0]], [T.fr, FR], [T.sobra, [1, 0, 0, 0, 0, 0]], [T.como, FR],
  [at('como no classificador'), [0.55, 0.3, 0.1, 0.05, 0, 0]],
];
const ease = Easing.bezier(0.65, 0, 0.35, 1);
const probsAt = (t: number) => {
  let p = STATES[0][1];
  for (const [ts, arr] of STATES.slice(1)) { const f = interpolate(t, [ts, ts + 0.8], [0, 1], {...cl, easing: ease}); if (f <= 0) break; p = p.map((v, i) => mix(v, arr[i], f)); }
  return p;
};
/** ângulo (graus, horário a partir do topo) do meio da fatia i, com a fatia 0 centrada no topo */
const midOf = (p: number[], i: number) => { let c = 0; for (let j = 0; j < i; j++) c += p[j]; return (c + p[i] / 2 - p[0] / 2) * 360; };
const SPINS: {at: number; turns: number; to: number; dur?: number}[] = [
  {at: T.gira, turns: 2, to: 0}, {at: T.saiP - 1.0, turns: 1, to: 0}, {at: T.outra - 0.6, turns: 1, to: 1}, {at: T.giro, turns: 1, to: 1},
  {at: T.temp, turns: 1, to: 0}, {at: T.mil, turns: 4, to: 0, dur: 2.6}, {at: T.gato + 0.9, turns: 1, to: 0},
  {at: T.f1 + 0.2, turns: 1, to: 0, dur: 1.2}, {at: T.varias - 0.6, turns: 1, to: 1, dur: 1.2}, {at: T.varias + 1.0, turns: 1, to: 0, dur: 1.2},
  {at: T.garantia - 0.4, turns: 2, to: 0},
];
const SLICE = [D.sand, BLUE, '#8A8F98', '#5D636D', '#4A505A', '#3A4049'];

const Wheel: React.FC<{cx: number; cy: number; r: number; s: number; rot: number; p: number[]}> = ({cx, cy, r, s, rot, p}) => {
  if (s < 0.02) return null;
  const R = r * s; let acc = -p[0] / 2;
  const arcs = p.map((v, i) => {
    const a0 = acc * 2 * Math.PI, a1 = (acc + v) * 2 * Math.PI; acc += v;
    if (v < 0.0015) return null;
    const P = (q: number) => [cx + R * Math.sin(q), cy - R * Math.cos(q)];
    const [x0, y0] = P(a0), [x1, y1] = P(a1); const big = v > 0.5 ? 1 : 0;
    const d = v > 0.999 ? `M ${cx} ${cy - R} A ${R} ${R} 0 1 1 ${cx - 0.01} ${cy - R} Z` : `M ${cx} ${cy} L ${x0} ${y0} A ${R} ${R} 0 ${big} 1 ${x1} ${y1} Z`;
    return <path key={i} d={d} fill={SLICE[i]} fillOpacity={i === 0 ? 0.85 : 0.75} stroke={D.bg} strokeWidth={3} />;
  });
  return <svg style={{position: 'absolute', left: 0, top: 0, overflow: 'visible'}} width={W} height={1080}>
    <g transform={`rotate(${rot} ${cx} ${cy})`}>{arcs}</g>
    <circle cx={cx} cy={cy} r={R * 0.16} fill={D.bg} stroke={G.g4} strokeWidth={2} />
    <path d={`M ${cx - 16} ${cy - R - 30} L ${cx + 16} ${cy - R - 30} L ${cx} ${cy - R - 6} Z`} fill={G.g1} opacity={s > 0.98 ? 1 : 0} />
  </svg>;
};

const ICON = 34, PAD = 36, LS = 34;
const Ic: React.FC<{I: React.FC<any>}> = ({I}) => <I size={ICON} color={G.g1} strokeWidth={1.6} style={{flexShrink: 0}} />;

const Main = () => {
  useFontsReady();
  const t = useT(); const k = useK();
  const X = (f: [number, number][]) => kf(t, f);
  const rw = (steps: [number, string][], size: number, w = 600, fam?: string) => {
    let j = 0; for (let i = 0; i < steps.length; i++) if (t >= steps[i][0] - 0.4) j = i;
    const e = (x: string) => measure(x, size, w, fam);
    const [tj, cur] = steps[j]; if (j === 0) return e(cur);
    const prev = steps[j - 1][1], big = Math.max(e(prev), e(cur));
    return t < tj ? mix(e(prev), big, k(tj - 0.4, 0.4)) : mix(big, e(cur), k(tj + 0.4 + cur.length * 0.03, 0.4));
  };
  const grow = (o: Obj, s: number): Obj => ({...o, w: o.w * Math.max(s, 0.001), h: o.h * Math.max(s, 0.001), o: s > 0.02 ? (o.o ?? 1) : 0});

  /* ── fase A → B: e-mail e modelo sobem para a linha de cima ── */
  const up = X([[T.why, 0], [T.why + 1.0, 1]]);
  const eSteps: [number, string][] = [[0, 'E-mail do cliente'], [T.frase, 'A capital da França é'], [T.gato, 'O gato subiu no'], [T.fr, 'A capital da França é'],
    [T.prompt + 0.2, 'Instruções + exemplos'], [T.schema, 'Schema · 4 categorias']];
  const eS = k(T.sep - 0.6, 0.5);
  const E0: Obj = {x: mix(420, 620, up), y: mix(540, 220, up), w: 2 * PAD + ICON + 18 + rw(eSteps, LS), h: 100};
  E0.hot = Math.max(env(t, T.frase, T.frase + 1.4), env(t, T.gato, T.gato + 1.4), env(t, T.prompt, T.prompt + 1.6), env(t, T.schema, T.schema + 1.8), env(t, T.erro + 0.4, T.erro + 1.4));
  E0.hc = t > T.erro && t < T.ali ? RED : t > T.schema ? GREEN : D.sand;
  const E = grow(E0, eS);
  const mSteps: [number, string][] = [[0, 'Modelo'], [T.sonnet + 0.3, 'Claude Sonnet 5.5'], [T.haiku + 0.3, 'Claude Haiku 5.5'], [T.ali, 'Modelo']];
  const mS = k(T.sep - 0.3, 0.5);
  const M0: Obj = {x: mix(960, 1300, up), y: mix(540, 220, up), w: 2 * PAD + 40 + 18 + rw(mSteps, LS), h: 100};
  M0.hot = Math.max(env(t, T.nota, T.nota + 1.6), env(t, T.erro - 0.2, T.erro + 1.2), env(t, T.gira - 0.2, T.gira + 1.2)); M0.hc = t > T.erro - 0.3 && t < T.ali ? RED : BLUE;
  const M = grow(M0, mS);
  const cats = ['Cobrança', 'Suporte'].map((n, i) => {
    const tuck = X([[T.why + i * 0.1, 0], [T.why + 0.6 + i * 0.1, 1]]);
    const o: Obj = {x: mix(1480, M0.x, tuck), y: mix(i === 0 ? 430 : 650, M0.y, tuck), w: 2 * PAD + ICON + 18 + measure(n, LS), h: 100, o: tuck < 0.999 ? 1 : 0};
    o.hot = env(t, i === 0 ? T.cobr : T.sup, (i === 0 ? T.cobr : T.sup) + 1.6); o.hc = D.sand;
    return {n, o: grow(o, k(T.sep + 0.3 + i * 0.15, 0.5) * mix(1, 0.4, tuck)), show: k(T.sep + 0.3 + i * 0.15, 0.5) > 0.98 && tuck < 0.3};
  });

  /* ── as linhas de candidatos (6 elementos, sempre os mesmos) ── */
  const clsTo = at('como no classificador');
  const lab: [number, string][][] = [
    [[0, 'Paris'], [T.cls + 0.4, 'Cobrança'], [T.bot, 'Paris'], [T.gato + 0.3, 'telhado'], [T.fr, 'Paris'], [clsTo, 'Cobrança']],
    [[0, 'a'], [T.cls + 0.5, 'Suporte'], [T.bot + 0.1, 'a'], [T.gato + 0.4, 'muro'], [T.fr + 0.1, 'a'], [clsTo + 0.1, 'Suporte']],
    [[0, 'Lyon'], [T.gato + 0.5, 'sofá'], [T.fr + 0.2, 'Lyon'], [clsTo + 0.2, 'Vendas']],
    [[0, 'Londres'], [T.gato + 0.6, 'armário'], [T.fr + 0.3, 'Londres'], [clsTo + 0.3, 'Outro']],
    [[0, 'carro']], [[0, 'lua']],
  ];
  const pctT = (i: number) => T.pct + 0.6 + i * 0.12;
  const val: [number, string][][] = [
    [[0, '5,0'], [pctT(0), '94,9%'], [T.cls + 0.6, 'maior'], [T.bot + 0.2, '94,9%'], [T.afastam, '100%'], [T.aprox, '72,1%'], [T.mil + 0.4, '721×'], [T.gato + 0.6, '32,2%'], [T.saem, '34,8%'], [T.fr + 0.4, '94,9%'], [T.sobra, '100%'], [T.como + 0.0, '94,9%'], [clsTo + 0.4, 'existe']],
    [[0, '1,5'], [pctT(1), '2,9%'], [T.cls + 0.7, 'menor'], [T.bot + 0.3, '2,9%'], [T.afastam + 0.1, '0%'], [T.aprox + 0.1, '12,5%'], [T.mil + 0.5, '121×'], [T.gato + 0.7, '26,4%'], [T.saem + 0.1, '28,5%'], [T.fr + 0.5, '2,9%'], [T.sobra + 0.1, '0%'], [T.como + 0.1, '2,9%'], [clsTo + 0.5, 'existe']],
    [[0, '0,8'], [pctT(2), '1,4%'], [T.afastam + 0.2, '0%'], [T.aprox + 0.2, '8,8%'], [T.mil + 0.6, '76×'], [T.gato + 0.8, '19,5%'], [T.saem + 0.2, '21,1%'], [T.fr + 0.6, '1,4%'], [T.sobra + 0.2, '0%'], [T.como + 0.2, '1,4%'], [clsTo + 0.6, 'existe']],
    [[0, '0,2'], [pctT(3), '0,8%'], [T.afastam + 0.3, '0%'], [T.aprox + 0.3, '6,5%'], [T.mil + 0.7, '82×'], [T.gato + 0.9, '14,5%'], [T.saem + 0.3, '15,6%'], [T.fr + 0.7, '0,8%'], [T.sobra + 0.3, '0%'], [T.como + 0.3, '0,8%'], [clsTo + 0.7, 'existe']],
    [[0, '5,9%'], [T.saem + 0.4, '0%']], [[0, '1,6%'], [T.saem + 0.5, '0%']],
  ];
  const born = [T.paris, T.aw, T.lyon, T.lond, T.carro, T.lua];
  const rS = born.map((b, i) => k(b - 0.1, 0.45) * (i >= 4 ? 1 - X([[T.fr + (i - 4) * 0.1, 0], [T.fr + 0.6 + (i - 4) * 0.1, 1]]) : 1));
  const RH = 92, RG = 12, RX = 620, RCY = 640, RS = 30;
  const lw = lab.map((l) => rw(l, RS)), vw = val.map((v) => rw(v, 30));
  const maxL = Math.max(...lab.flat().map(([, x]) => measure(x, RS))), maxV = Math.max(...val.flat().map(([, x]) => measure(x, 30)));
  const rowW = 2 * 32 + 22 + 3 * 18 + 6 + maxL + maxV; void lw; void vw;
  const hs = rS.map((s) => RH * Math.min(1, s));
  const tot = hs.reduce((s, h, i) => s + h + (i ? RG * Math.min(1, rS[i]) : 0), 0);
  const ys: number[] = []; { let y = RCY - tot / 2; hs.forEach((h, i) => { if (i) y += RG * Math.min(1, rS[i]); ys.push(y + h / 2); y += h; }); }
  const rowHot = (i: number): {hot: number; hc: string; dim: number} => {
    const said = env(t, born[i], born[i] + 0.9);
    const land = Math.max(...SPINS.filter((s) => s.to === i).map((s) => env(t, s.at + (s.dur ?? 1.4), s.at + (s.dur ?? 1.4) + 0.9)), 0);
    const cum = i < 4 ? env(t, [T.ent, T.muro, T.sofa, T.arm][i], T.saem + 0.5) : 0;
    const cut = i >= 4 ? env(t, T.carroCut, T.fr - 0.2) : 0;
    const cls = i === 0 ? env(t, T.grande, T.supT) : i === 1 ? env(t, T.supT, T.giro + 0.6) : 0;
    const only = i === 0 ? env(t, T.sozinho, T.graca) : 0;
    const ok = i < 4 ? env(t, T.exist, T.fin - 0.2) : 0;
    const sand = Math.max(said, land, cum, only), top = Math.max(sand, cut, cls, ok);
    const dim = Math.max(i >= 2 && i < 4 ? env(t, T.cls + 0.3, T.bot) : 0, i >= 4 ? env(t, T.saem, T.fr) : 0, i >= 1 && i < 4 ? env(t, T.sobra, T.graca) : 0);
    return {hot: top, hc: top === cut ? RED : top === cls ? BLUE : top === ok ? GREEN : D.sand, dim};
  };
  const rows = lab.map((_, i) => ({o: grow({x: RX, y: ys[i], w: rowW, h: RH, ...rowHot(i)}, rS[i]), dim: rowHot(i).dim}));
  const group: Obj = {x: RX, y: RCY, w: rowW, h: Math.max(tot, 10), o: k(T.paris - 0.1, 0.4)};

  /* ── roleta ── */
  const p = probsAt(t);
  const wS = k(T.roleta + 0.3, 0.6);
  let rot = 0, prevOff = 0;
  for (const s of SPINS) { const off = -midOf(probsAt(s.at), s.to); const f = interpolate(t, [s.at, s.at + (s.dur ?? 1.4)], [0, 1], {...cl, easing: Easing.bezier(0.3, 0, 0.2, 1)}); rot += f * (360 * s.turns + off - prevOff); prevOff = off; }
  const WC = {x: 1300, y: RCY, r: 230};
  const wheelObj: Obj = {x: WC.x, y: WC.y, w: 2 * WC.r, h: 2 * WC.r, o: wS};

  const showE = eS > 0.98, showM = mS > 0.98;
  return (<AbsoluteFill>
    {/* fios da fase A */}
    <Wire a={E} b={M} draw={k(T.sep, 0.5)} sigs={[sig(T.cobr - 0.9, BLUE), sig(T.sup - 1.4, BLUE), sig(T.frase + 0.6, BLUE), sig(T.gato + 0.2, BLUE), sig(T.fr + 0.2, BLUE),
      sig(T.f1 + 0.2, BLUE), sig(T.varias - 0.5, BLUE), sig(T.sonnet + 1.2, BLUE), sig(T.erro, RED, true), sig(T.prompt + 0.6, BLUE), sig(T.garantia - 0.6, BLUE), sig(T.schema + 0.6, BLUE)]} />
    {cats.map((c, i) => <CW key={i} a={M} b={c.o} draw={k(T.sep + 0.6 + i * 0.15, 0.4)} undraw={k(T.why - 0.3, 0.3)} sigs={[sig(i === 0 ? T.cobr - 0.3 : T.sup - 0.3, D.sand)]} />)}
    {/* fase B: modelo dá notas às linhas e gira a roleta */}
    <CW a={M} b={group} draw={k(T.nota, 0.5)} sigs={[sig(T.nota + 0.3, BLUE), sig(T.pct + 0.3, BLUE), sig(T.gato + 0.4, BLUE), sig(T.fr + 0.3, BLUE)]} />
    <CW a={M} b={wheelObj} draw={k(T.roleta + 0.6, 0.4)} sigs={[sig(T.gira - 0.4, BLUE), sig(T.saiP - 1.3, BLUE), sig(T.outra - 0.9, BLUE), sig(T.giro - 0.3, BLUE), sig(T.temp - 0.3, BLUE), sig(T.divide, BLUE), sig(T.mil - 0.3, BLUE), sig(T.gato + 0.6, BLUE), sig(T.soma, BLUE), sig(T.f1 + 0.1, BLUE), sig(T.varias - 0.6, BLUE), sig(T.varias + 0.5, BLUE), sig(T.garantia - 0.7, BLUE)]} />

    <Wheel cx={WC.x} cy={WC.y} r={WC.r} s={wS} rot={rot} p={p} />

    {cats.map((c, i) => <Box key={i} s={c.o} name={`cat${i}`}>{c.show && <><Ic I={Tag} /><Glyphs text={c.n} at={T.sep + 0.5 + i * 0.15} size={LS} /></>}</Box>)}
    <Box s={E} name="email">{showE && <><Ic I={Mail} /><Roll size={LS} steps={eSteps} /></>}</Box>
    <Box s={M} name="modelo">{showM && <><LogoSvg n="claude" s={40} /><Roll size={LS} steps={mSteps} /></>}</Box>

    {rows.map((r, i) => <Box key={i} s={r.o} dim={r.dim} name={`row${i}`}>{rS[i] > 0.98 && <>
      <div style={{width: 22, height: 22, borderRadius: 4, background: SLICE[i], flexShrink: 0}} />
      <div style={{width: maxL, display: 'flex', justifyContent: 'center'}}><Roll size={RS} steps={lab[i]} /></div>
      <div style={{width: 6}} />
      <div style={{width: maxV, display: 'flex', justifyContent: 'center'}}><Roll size={30} steps={val[i]} color={G.g2} /></div>
    </>}</Box>)}

    {/* título */}
    <div style={{position: 'absolute', left: 0, width: W, top: 84, textAlign: 'center',
      opacity: Math.max(k(T.t02, 0.3) * (1 - k(T.rep + 1.5, 0.3)), k(T.com, 0.3) * (1 - k(T.graca, 0.3)), k(T.f1 - 0.1, 0.3))}}>
      <Roll size={52} steps={[[T.t02, 'Temperatura 0,2'], [T.t2, 'Temperatura 2'], [T.com, 'Top-p 0,9'], [T.f1 - 0.1, '1. Um botão por vez'], [T.f2, '2. Confira o modelo'],
        [T.f3, '3. Temperatura 0 não basta'], [T.fin, 'A temperatura molda. O top-p corta.']]} colorAt={[T.fin, D.sand]} />
    </div>

    <Reveal at={T.nome} dur={2.0} term="Amostragem" def="sortear o próximo token na roleta" />
  </AbsoluteFill>);
};

/* fio reto entre objetos em linhas diferentes, com sinais */
const CW: React.FC<{a: Obj; b: Obj; draw: number; undraw?: number; sigs?: Sig[]}> = ({a, b, draw, undraw = 0, sigs = []}) => {
  const t = useT();
  const edge = (q: Obj, dx: number, dy: number) => { const s = Math.min(q.w / 2 / Math.abs(dx || 1e-6), q.h / 2 / Math.abs(dy || 1e-6)); return [q.x + dx * s, q.y + dy * s]; };
  const dx = b.x - a.x, dy = b.y - a.y; const [x1, y1] = edge(a, dx, dy), [x2, y2] = edge(b, -dx, -dy);
  const L = Math.max(0, draw - undraw); if (L < 0.005 || (b.o ?? 1) < 0.02) return null;
  return <svg style={{position: 'absolute', left: 0, top: 0, overflow: 'visible'}} width={W} height={1080}>
    <line x1={x1} y1={y1} x2={mix(x1, x2, L)} y2={mix(y1, y2, L)} stroke={G.g4} strokeWidth={2} />
    {L > 0.99 && sigs.map((g, i) => { const h = Math.min(1, Math.max(0, (t - g.at) / 0.5)), tl = Math.min(1, Math.max(0, (t - g.at - 0.35) / 0.45));
      if (h <= 0 || tl >= 1) return null; const [f0, f1] = g.back ? [1 - h, 1 - tl] : [tl, h];
      return <line key={i} x1={mix(x1, x2, f0)} y1={mix(y1, y2, f0)} x2={mix(x1, x2, f1)} y2={mix(y1, y2, f1)} stroke={g.c ?? BLUE} strokeWidth={4} strokeLinecap="round" />; })}
  </svg>;
};

export const SCENES: Scene[] = [{from: 0, to: END, C: Main, cues: [...revealCues(T.nome)] as Cue[]}];
export const DUR = END;
export const Stage = makeStage('current.mp3', SCENES);
export const Poster = makePoster('AULA', 'Temperatura e top-p', 'A roleta do próximo token');
