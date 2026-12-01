/**
 * Janela de contexto — a mesa do modelo (Kokoro pm_alex, ~3:03). Cena contínua:
 *   Colega (Modelo) + Pasta (a Janela, caixa alta com blocos empilhados) + Seu programa
 *   A pasta vira a janela: instruções, tools, mensagens, documentos, resposta
 *   Turno a turno: blocos de pergunta e resposta empilham; contadores "nesta chamada" e "total pago"
 *   Limite: entrada que não cabe (erro) e resposta cortada no teto
 *   Perdido no meio: o meio da pilha esmaece
 *   Estratégias: limpar, resumir (825 → 68), anotar fora (Notas), buscar na hora (Busca)
 */
import React from 'react';
import {AbsoluteFill} from 'remotion';
import {Code2, FileText, FolderOpen, Search} from 'lucide-react';
import {Cue, D, FONT, makePoster, makeStage, measure, Reveal, revealCues, Scene, useFontsReady, useT, W} from '../ds';
import {BLUE, Box, env, G, kf, LogoSvg, makeAt, mix, Obj, Roll, Sig, useK, Wire} from '../kit';
import A from './current.anchors.json';
import WORDS from './current.words.json';

const a = A as Record<string, number>;
const at = makeAt(WORDS as any);
const RED = '#E5736B', GREEN = '#7ED3A0';
const END = a.end;
const sig = (x: number, c?: string, back?: boolean): Sig => ({at: x, c, back});

const T = {
  colega: at('um colega brilhante'), acorda: at('acorda sem lembrar'), pasta: at('uma pasta'), comb: at('vocês combinaram'), docs: at('os documentos e'), nova: at('a pergunta nova'),
  max: at('tamanho máximo'), assim: at('É assim que'), naoGuarda: at('não guarda memória'), programa: at('do seu programa'), reenvia: at('que reenvia'),
  nome: at('tem nome'), janela: at('janela de contexto.'), mesa: at('É a mesa'), instr: at('as instruções do sistema'), tools: at('definições de tools'),
  msgs: at('cada mensagem da conversa'), docs2: at('os documentos.', at('cada mensagem')), resp: at('a própria resposta'), naoEnx: at('o modelo não enxerga'), medida: at('medida em tokens'),
  veja: at('Veja o que acontece'), vinte5: at('ocupam vinte'), t1: at('No turno um'), t2: at('No turno dois'), t3: at('No turno três'), cada: at('Cada turno reenvia'),
  t10: at('No turno dez'), somando: at('E somando'), uns: at('uns seiscentos'), comeco: at('O começo da conversa'), longas: at('Conversas longas'),
  limite: at('E a mesa tem limite'), milhao: at('um milhão de tokens'), duzentos: at('duzentos mil'), naoCabe: at('não cabe'), erro: at('devolve erro'),
  enche: at('Se a resposta enche'), meio: at('para no meio'), excedida: at('contexto excedida'), cortado: at('texto cortado'),
  detalhe: at('Mas tem um detalhe'), estudo: at('Um estudo de'), comecoFim: at('no começo ou no fim'), fica: at('O que fica no meio'), esquecido: at('ser esquecido'),
  apodrec: at('apodrecimento do contexto'), cresce: at('quando a conversa cresce'), s1: at('Primeira: limpar'), s2: at('Segunda: resumir'), troque: at('troque o histórico'),
  oito25: at('chegou a oitocentos'), sessenta: at('derrubou para sessenta'), seguiu: at('a conversa seguiu'), s3: at('Terceira: anotar'), notas: at('arquivo de notas'), rele: at('relê depois'),
  s4: at('Quarta: buscar'), trecho: at('traga o trecho'), rag: at('a ideia do RAG'), fin: at('Resumindo'),
};

const ICON = 32, PAD = 34, LS = 30;
const Ic: React.FC<{I: React.FC<any>}> = ({I}) => <I size={ICON} color={G.g1} strokeWidth={1.6} style={{flexShrink: 0}} />;

const Main = () => {
  useFontsReady();
  const t = useT(); const k = useK();
  const X = (f: [number, number][]) => kf(t, f);
  const rw = (steps: [number, string][], size = LS) => {
    let j = 0; for (let i = 0; i < steps.length; i++) if (t >= steps[i][0] - 0.4) j = i;
    const e = (x: string) => measure(x, size, 600);
    const [tj, cur] = steps[j]; if (j === 0) return e(cur);
    const prev = steps[j - 1][1], big = Math.max(e(prev), e(cur));
    return t < tj ? mix(e(prev), big, k(tj - 0.4, 0.4)) : mix(big, e(cur), k(tj + 0.4 + cur.length * 0.03, 0.4));
  };
  const bw = (steps: [number, string][], icon = ICON) => 2 * PAD + icon + 18 + rw(steps);
  const grow = (o: Obj, s: number): Obj => ({...o, w: o.w * Math.max(s, 0.001), h: o.h * Math.max(s, 0.001), o: s > 0.02 ? (o.o ?? 1) : 0});

  /* ── a janela ── */
  const JX = 960, JY = 560, JW = 520, JH = 680;
  const jS = k(T.pasta - 0.2, 0.6);
  const jHead: [number, string][] = [[0, 'Pasta'], [T.janela, 'Janela de contexto'], [T.milhao, '1 milhão de tokens'], [T.duzentos, 'Outros: 200 mil'], [T.naoCabe - 0.4, 'Janela de contexto'],
    [T.oito25 + 0.6, '825 tokens'], [T.sessenta + 0.4, '68 tokens'], [T.s3, 'Janela de contexto']];
  const jRed = Math.max(env(t, T.naoCabe, T.enche - 0.3), env(t, T.meio, T.detalhe));
  const J: Obj = grow({x: JX, y: JY, w: JW, h: JH, hot: Math.max(jRed, env(t, T.max, T.assim), env(t, T.naoEnx, T.medida + 0.8), env(t, T.oito25, T.s3 - 0.3)), hc: jRed > 0.01 ? RED : D.sand}, jS);
  const inTop = JY - JH / 2 + 74, inBot = JY + JH / 2 - 18, inH = inBot - inTop, inW = JW - 40;

  /* ── blocos ── */
  type Blk = {h: number; c: string; label?: [number, string][]; o?: number};
  const turnAt = (n: number) => n === 1 ? T.t1 : n === 2 ? T.t2 : n === 3 ? T.t3 : n === 10 ? T.t10 : mix(T.cada + 0.6, T.t10 - 0.3, (n - 4) / 6);
  const toTurns = X([[T.veja, 0], [T.veja + 1.0, 1]]);
  const PX = 0.85;
  const limitScale = X([[T.enche - 0.4, 1], [T.enche + 0.2, 0.75], [T.detalhe - 0.3, 0.75], [T.detalhe + 0.3, 1]]);
  const blocks: Blk[] = [];
  // fase A/B: itens da pasta → partes da janela (os "outros" encolhem quando começam os turnos)
  const pA = (b: number, h: number) => k(b - 0.1, 0.5) * h * (1 - toTurns);
  blocks.push({h: mix(pA(T.comb, 70), 25 * PX, toTurns), c: G.g3, label: [[0, 'Combinado'], [T.instr, 'Instruções do sistema'], [T.veja + 0.6, 'Instruções']]});
  blocks.push({h: pA(T.docs, 90), c: G.g4, label: [[0, 'Documentos'], [T.tools, 'Definições de tools']]});
  blocks.push({h: pA(T.nova, 60), c: `color-mix(in srgb, ${BLUE} 55%, ${G.g5})`, label: [[0, 'Pergunta nova'], [T.msgs, 'Mensagens']]});
  blocks.push({h: pA(T.docs2, 90), c: G.g4, label: [[0, 'Documentos']]});
  blocks.push({h: pA(T.resp, 60), c: `color-mix(in srgb, ${D.sand} 60%, ${G.g5})`, label: [[0, 'Resposta (escrita aqui)']]});
  // turnos
  const cleaned = (n: number) => n <= 3 ? X([[T.s1 + 0.6 + n * 0.15, 0], [T.s1 + 1.2 + n * 0.15, 1]]) : 0;
  const merge = X([[T.sessenta, 0], [T.sessenta + 1.0, 1]]);
  const dimMid = (n: number) => (n >= 3 && n <= 8 ? env(t, T.fica, T.cresce, 0.6, 0.6) : 0);
  for (let n = 1; n <= 10; n++) {
    const s = turnAt(n);
    const q = k(s, 0.4) * 20 * PX, ans = k(s + 0.5, 0.5) * 45 * PX;
    const keep = (1 - cleaned(n)) * (1 - merge);
    const o = 1 - 0.7 * dimMid(n);
    blocks.push({h: q * keep * limitScale, c: `color-mix(in srgb, ${BLUE} 55%, ${G.g5})`, o});
    blocks.push({h: ans * keep * limitScale, c: `color-mix(in srgb, ${D.sand} 60%, ${G.g5})`, o});
  }
  // documento enorme (não cabe) e resposta que enche o teto
  const huge = X([[T.naoCabe - 0.2, 0], [T.naoCabe + 0.5, 1], [T.enche - 0.4, 1], [T.enche, 0]]);
  blocks.push({h: huge * 150, c: `color-mix(in srgb, ${RED} 55%, ${G.g5})`, label: [[0, 'Documento enorme']]});
  const used = () => blocks.reduce((s, b) => s + b.h, 0);
  const free = Math.max(0, inH - used());
  const fill = X([[T.enche, 0], [T.meio, 1], [T.detalhe - 0.3, 1], [T.detalhe + 0.3, 0]]);
  blocks.push({h: fill * free, c: `color-mix(in srgb, ${t > T.meio ? RED : D.sand} 55%, ${G.g5})`, label: [[0, 'Resposta…']]});
  // resumo e trecho buscado
  blocks.push({h: merge * 46 * (1 - 0), c: `color-mix(in srgb, ${GREEN} 45%, ${G.g5})`, label: [[0, 'Resumo']]});
  blocks.push({h: k(T.trecho, 0.6) * 60, c: `color-mix(in srgb, ${BLUE} 70%, ${G.g5})`, label: [[0, 'Trecho certo']]});

  /* ── programa, contadores, modelo, notas, busca ── */
  const P = grow({x: 360, y: 540, w: bw([[0, 'Seu programa']]), h: 100, hot: Math.max(env(t, T.programa, T.reenvia + 1.4), env(t, T.cortado, T.detalhe)), hc: t > T.cortado - 0.3 && t < T.detalhe + 0.5 ? RED : D.sand}, k(T.programa - 0.2, 0.5));
  const callV = ['45', '110', '175', '240', '305', '370', '435', '500', '565', '630'], totV = ['45', '155', '330', '570', '875', '1.245', '1.680', '2.180', '2.745', '3.375'];
  const cSteps: [number, string][] = [[0, 'Nesta chamada · 45'], ...callV.slice(1).map((v, i) => [turnAt(i + 2), `Nesta chamada · ${v}`] as [number, string])];
  const tSteps: [number, string][] = [[0, 'Total pago · 45'], ...totV.slice(1).map((v, i) => [turnAt(i + 2) + 0.15, `Total pago · ${v}`] as [number, string])];
  const cOut = X([[T.limite, 0], [T.limite + 0.8, 1]]);
  const C1 = grow({x: 360, y: mix(760, 540, cOut), w: bw(cSteps), h: 100, hot: env(t, T.t10, T.somando), hc: BLUE, o: cOut < 0.999 ? 1 : 0}, k(T.t1, 0.5) * mix(1, 0.4, cOut));
  const C2 = grow({x: 360, y: mix(880, 540, cOut), w: bw(tSteps), h: 100, hot: env(t, T.somando + 0.4, T.longas + 1.6), hc: D.sand, o: cOut < 0.999 ? 1 : 0}, k(T.t1 + 0.2, 0.5) * mix(1, 0.4, cOut));
  const mSteps: [number, string][] = [[0, 'Colega'], [T.assim + 0.6, 'Modelo']];
  const mRed = env(t, T.erro, T.enche);
  const M = grow({x: 1560, y: 540, w: 2 * PAD + 40 + 18 + rw(mSteps), h: 100, hot: Math.max(mRed, env(t, T.acorda, T.pasta + 0.5), env(t, T.naoGuarda, T.programa)), hc: mRed > 0.01 ? RED : D.sand}, k(T.colega, 0.5));
  const N = grow({x: 1560, y: 840, w: bw([[0, 'Notas.md']]), h: 100, hot: Math.max(env(t, T.notas, T.notas + 1.2), env(t, T.rele, T.rele + 1.2)), hc: GREEN}, k(T.s3 + 0.4, 0.5));
  const B = grow({x: 1560, y: 240, w: bw([[0, 'Busca']]), h: 100, hot: env(t, T.s4 + 0.4, T.trecho + 1.2), hc: BLUE}, k(T.s4 + 0.3, 0.5));

  const bg = (from: number, to: number, step = 2.2, c = BLUE): Sig[] => { const r: Sig[] = []; for (let x = from; x < to; x += step) r.push(sig(x, c)); return r; };
  let y = inBot;
  const drawn = blocks.map((b, i) => { const h = Math.max(0, b.h); y -= h; const top = y; return {b, i, top, h}; });
  const showJ = jS > 0.98;
  return (<AbsoluteFill>
    <Wire a={P} b={J} draw={k(T.programa + 0.3, 0.4)} sigs={[sig(T.reenvia, BLUE), ...[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => sig(turnAt(n) - 0.4, BLUE)), sig(T.comeco + 0.6, BLUE), sig(T.comeco + 1.8, BLUE), sig(T.naoCabe - 0.4, RED), ...bg(T.detalhe, T.s1, 2.4)]} />
    <Wire a={J} b={M} draw={k(T.colega + 0.6, 0.5)} sigs={[sig(T.nova + 0.4, BLUE), sig(T.naoEnx, BLUE), ...[1, 2, 3, 10].map((n) => sig(turnAt(n) + 0.1, BLUE)), ...[1, 2, 3, 10].map((n) => sig(turnAt(n) + 0.5, D.sand, true)),
      sig(T.erro - 0.3, RED, true), sig(T.enche, D.sand, true), sig(T.trecho + 0.8, BLUE), ...bg(T.s2, T.s3, 2.4)]} />
    <CW a={P} b={C1} draw={k(T.t1 + 0.2, 0.4)} undraw={k(T.limite - 0.3, 0.3)} />
    <CW a={C1} b={C2} draw={k(T.t1 + 0.4, 0.4)} undraw={k(T.limite - 0.3, 0.3)} />
    <CW a={J} b={N} draw={k(T.s3 + 0.8, 0.4)} sigs={[sig(T.notas, GREEN), sig(T.rele, GREEN, true)]} />
    <CW a={B} b={J} draw={k(T.s4 + 0.7, 0.4)} sigs={[sig(T.trecho - 0.2, BLUE)]} />

    <Box s={J} name="janela">{showJ && <div style={{position: 'absolute', top: 18, left: 0, right: 0, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 14}}>
      <FolderOpen size={30} color={G.g1} strokeWidth={1.6} /><Roll size={LS} steps={jHead} /></div>}</Box>
    {/* linha do limite */}
    <div style={{position: 'absolute', left: JX - inW / 2, width: inW, top: inTop - 2, borderTop: `2px dashed ${RED}`, opacity: env(t, T.limite, T.detalhe)}} />
    {showJ && drawn.map(({b, i, top, h}) => h > 0.5 && <div key={i} style={{position: 'absolute', left: JX - inW / 2, width: inW, top, height: Math.max(0, h - 3), borderRadius: 3,
      background: b.c, opacity: b.o ?? 1, display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden'}}>
      {b.label && h > 34 && <span style={{fontFamily: FONT, fontWeight: 600, fontSize: 24, color: D.text, whiteSpace: 'nowrap'}}><Roll size={24} steps={b.label} /></span>}
    </div>)}

    <Box s={P} name="programa">{k(T.programa - 0.2, 0.5) > 0.98 && <><Ic I={Code2} /><Roll size={LS} steps={[[0, 'Seu programa'], [T.cortado, 'Texto cortado'], [T.detalhe, 'Seu programa']]} /></>}</Box>
    <Box s={C1} name="c1">{k(T.t1, 0.5) > 0.98 && cOut < 0.02 && <><Ic I={Code2} /><Roll size={LS} steps={cSteps} /></>}</Box>
    <Box s={C2} name="c2">{k(T.t1 + 0.2, 0.5) > 0.98 && cOut < 0.02 && <><Ic I={Code2} /><Roll size={LS} steps={tSteps} /></>}</Box>
    <Box s={M} name="modelo">{k(T.colega, 0.5) > 0.98 && <><LogoSvg n="claude" s={40} /><Roll size={LS} steps={mSteps} /></>}</Box>
    <Box s={N} name="notas">{k(T.s3 + 0.4, 0.5) > 0.98 && <><Ic I={FileText} /><Roll size={LS} steps={[[0, 'Notas.md']]} /></>}</Box>
    <Box s={B} name="busca">{k(T.s4 + 0.3, 0.5) > 0.98 && <><Ic I={Search} /><Roll size={LS} steps={[[0, 'Busca']]} /></>}</Box>

    <div style={{position: 'absolute', left: 0, width: W, top: 96, textAlign: 'center',
      opacity: Math.max(k(T.detalhe, 0.3) * (1 - k(T.cresce - 0.3, 0.3)), k(T.s1 - 0.1, 0.3))}}>
      <Roll size={52} steps={[[T.detalhe, 'Perdido no meio'], [T.s1 - 0.1, '1. Limpar'], [T.s2, '2. Resumir'], [T.s3, '3. Anotar fora'], [T.s4, '4. Buscar na hora'],
        [T.fin, 'Escolher o que entra importa.']]} colorAt={[T.fin, D.sand]} />
    </div>
    <Reveal at={T.janela} dur={2.0} term="Janela de contexto" def="tudo o que o modelo enxerga numa chamada" />
  </AbsoluteFill>);
};

const CW: React.FC<{a: Obj; b: Obj; draw: number; undraw?: number; sigs?: Sig[]}> = ({a, b, draw, undraw = 0, sigs = []}) => {
  const t = useT();
  const edge = (q: Obj, dx: number, dy: number) => { const s = Math.min(q.w / 2 / Math.abs(dx || 1e-6), q.h / 2 / Math.abs(dy || 1e-6)); return [q.x + dx * s, q.y + dy * s]; };
  const dx = b.x - a.x, dy = b.y - a.y; const [x1, y1] = edge(a, dx, dy), [x2, y2] = edge(b, -dx, -dy);
  const L = Math.max(0, draw - undraw); if (L < 0.005 || (a.o ?? 1) < 0.02 || (b.o ?? 1) < 0.02) return null;
  return <svg style={{position: 'absolute', left: 0, top: 0, overflow: 'visible'}} width={W} height={1080}>
    <line x1={x1} y1={y1} x2={mix(x1, x2, L)} y2={mix(y1, y2, L)} stroke={G.g4} strokeWidth={2} />
    {L > 0.99 && sigs.map((g, i) => { const h = Math.min(1, Math.max(0, (t - g.at) / 0.5)), tl = Math.min(1, Math.max(0, (t - g.at - 0.35) / 0.45));
      if (h <= 0 || tl >= 1) return null; const [f0, f1] = g.back ? [1 - h, 1 - tl] : [tl, h];
      return <line key={i} x1={mix(x1, x2, f0)} y1={mix(y1, y2, f0)} x2={mix(x1, x2, f1)} y2={mix(y1, y2, f1)} stroke={g.c ?? BLUE} strokeWidth={4} strokeLinecap="round" />; })}
  </svg>;
};

export const SCENES: Scene[] = [{from: 0, to: END, C: Main, cues: [...revealCues(T.janela)] as Cue[]}];
export const DUR = END;
export const Stage = makeStage('current.mp3', SCENES);
export const Poster = makePoster('AULA', 'Janela de contexto', 'A mesa do modelo');
