/**
 * Prompting — o prompt como briefing (Kokoro pm_alex, ~3:22). Cena contínua, uma linha só:
 *   Prompt ("Classifique este ticket") + Ticket → Modelo → Resposta → Seu programa (quebra)
 *   O prompt vira bilhete vago → bilhete completo → abre em 5 partes (Papel, Documentos, Instruções, Exemplos, Entrada)
 *   Versão 2 (4 categorias) → caso de fronteira instável → versão 3 (exemplos + desempate) → etiquetas → JSON
 *   A Resposta vira o conjunto de 8 testes; o Programa vira o placar (4 de 8 → 8 de 8)
 */
import React from 'react';
import {AbsoluteFill} from 'remotion';
import {BookOpen, Code2, Copy, FileText, Inbox, ListChecks, MessageSquare} from 'lucide-react';
import {Cue, D, makePoster, makeStage, measure, Reveal, revealCues, Scene, useFontsReady, useT, W} from '../ds';
import {BLUE, Box, env, G, kf, LogoSvg, makeAt, mix, Obj, Roll, Sig, useK, Wire} from '../kit';
import A from './current.anchors.json';
import WORDS from './current.words.json';

const a = A as Record<string, number>;
const at = makeAt(WORDS as any);
const RED = '#E5736B', GREEN = '#7ED3A0';
const END = a.end;
const sig = (x: number, c?: string, back?: boolean): Sig => ({at: x, c, back});

const T = {
  pedido: at('O pedido é'), cls: at('classifique este ticket'), chega: at('Chega um ticket'), fatura: at('a fatura veio com'), resp: at('E a resposta vem assim'),
  pessoa: at('Para uma pessoa'), prog: at('o seu programa esperava'), quebra: at('E quebra'), lista: at('numa lista'), parag: at('num parágrafo'),
  errou: at('O modelo não errou'), so: at('só enxerga o texto'), empresa: at('a sua empresa'), cats: at('as suas categorias'), seuprog: at('nem o seu programa'),
  adiv: at('ele adivinha'), prompt: at('é o prompt'), brief: at('como o briefing'), compare: at('Compare dois bilhetes'), b1: at('resuma esse ticket'),
  b2: at('O segundo: resuma'), gerente: at('para um gerente'), completo: at('mais completo'), motivo: at('explicar o motivo'), relatorio: at('relatório semanal'),
  objetivo: at('entende o objetivo'), cinco: at('cinco partes'), papel: at('O papel:'), docs: at('Os documentos'), instr: at('As instruções:'), exem: at('Os exemplos do'),
  entrada: at('a entrada: o ticket'), fixas: at('ficam fixas'), muda: at('entrada muda'), longos: at('documentos longos'), comeco: at('no começo'),
  consertar: at('Vamos consertar'), v2: at('Versão dois'), catsList: at('Cobrança, bug'), soCat: at('Responda só'), limpa: at('vem limpa'), le: at('O programa lê'),
  front: at('caso de fronteira:'), cancelar: at('quero cancelar'), vezes1: at('Às vezes vem'), vezes2: at('às vezes cancelamento'), inst: at('Instável'),
  v3: at('Versão três'), desempate: at('regra de desempate'), ehCanc: at('é cancelamento, mesmo'), confiaveis: at('mais confiáveis'), tres5: at('de três a cinco'),
  etiq: at('com uma etiqueta'), tI: at('instruções, exemplos'), tE: at('exemplos, entrada'), tN: at('entrada. Assim'), confunde: at('não confunde'),
  json: at('não basta pedir'), estr: at('saída estruturada'), padrao: at('Repare no padrão'), cresce: at('O prompt cresce'),
  medindo: at('Medindo'), oito: at('Separe oito'), v1: at('Rode a versão um'), quatro: at('acerta quatro'), cinq: at('Cinquenta por cento'),
  lista2: at('é a lista de erros'), exportar: at('O botão de exportar'), saiu: at('saiu dúvida'), mude: at('Mude uma coisa'), oitoDe: at('oito de oito'),
  umaVez: at('Uma mudança por vez'), tres: at('mexer em três'), fin: at('Resumindo'),
};

const ICON = 32, PAD = 34, LS = 30;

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

  /* ── a pilha: parte 0 é o prompt desde o começo, parte 4 é o ticket ── */
  const L: [number, string][][] = [
    [[0, 'Classifique este ticket'], [T.b1, 'Resuma esse ticket'], [T.gerente, 'Até 3 frases, para um gerente'], [T.relatorio, '+ o motivo: relatório semanal'], [T.papel, 'Papel']],
    [[0, 'Documentos'], [T.comeco, 'Documentos · no topo']],
    [[0, 'Instruções'], [T.catsList, 'Instruções · 4 categorias'], [T.tI, '<instruções>']],
    [[0, 'Exemplos'], [T.desempate, '3 exemplos + desempate'], [T.tE, '<exemplos>']],
    [[0, 'Fatura com valor errado'], [T.entrada, 'Entrada · fatura errada'], [T.cancelar, 'Fatura errada + cancelar'], [T.tN, '<entrada>']],
  ];
  const ICONS = [FileText, BookOpen, ListChecks, Copy, Inbox];
  const SW = 560, PX = 420;
  const open = X([[T.cinco, 0], [T.cinco + 1.0, 1]]);
  const SY = [348, 444, 540, 636, 732];
  const named = [T.papel, T.docs, T.instr, T.exem, T.entrada];
  const parts: Obj[] = L.map((steps, i) => {
    let x = PX, y = 540, w = bw(steps), s = 1;
    if (i === 0) { y = mix(540, SY[0], open); w = mix(bw(steps), SW, open); s = k(T.cls - 0.5, 0.5); }
    else if (i === 4) { y = mix(790, SY[4], open); w = mix(bw(steps), SW, open); s = k(T.chega, 0.5); }
    else { const out = X([[named[i] - 0.2, 0], [named[i] + 0.6, 1]]); y = mix(SY[0], SY[i], out); w = mix(SW * 0.6, SW, out); s = out > 0.001 ? mix(0.5, 1, out) : 0; }
    const hotS = Math.max(env(t, named[i], named[i] + 1.2), i < 4 ? env(t, T.fixas, T.muda) : 0, i === 1 ? env(t, T.longos, T.consertar) : 0,
      i === 2 ? env(t, T.catsList, T.limpa) : 0, i === 3 ? env(t, T.desempate, T.confiaveis + 1) : 0, i >= 2 ? env(t, [0, 0, T.tI, T.tE, T.tN][i], [0, 0, T.tI, T.tE, T.tN][i] + 1.2) : 0,
      i === 0 ? Math.max(env(t, T.so, T.adiv), env(t, T.completo, T.objetivo + 0.5)) : 0);
    const hotB = Math.max(i === 4 ? Math.max(env(t, T.fatura, T.fatura + 1.4), env(t, T.muda, T.muda + 1.4), env(t, T.cancelar, T.cancelar + 1.6)) : 0);
    const o: Obj = {x, y, w, h: 80, hot: Math.max(hotS, hotB), hc: hotB > hotS ? BLUE : D.sand};
    return grow(o, s);
  });
  const showP = (i: number) => (i === 0 ? k(T.cls - 0.5, 0.5) > 0.98 : i === 4 ? k(T.chega, 0.5) > 0.98 : X([[named[i] - 0.2, 0], [named[i] + 0.6, 1]]) > 0.98);
  const vis = parts.filter((p) => (p.o ?? 0) > 0 && p.w > 30);
  const top = Math.min(...vis.map((p) => p.y - p.h / 2)), bot = Math.max(...vis.map((p) => p.y + p.h / 2));
  const stack: Obj = open > 0.01 ? {x: PX, y: 540, w: SW, h: Math.max(80, bot - top)} : parts[0];

  /* ── modelo, resposta, programa ── */
  const M: Obj = grow({x: 960, y: 540, w: 2 * PAD + 40 + 18 + measure('Modelo', LS, 600), h: 100,
    hot: Math.max(env(t, T.so, T.adiv + 0.6), env(t, T.empresa, T.seuprog + 1)), hc: D.sand}, k(T.pedido - 0.3, 0.5));
  const rSteps: [number, string][] = [[0, 'Parece cobrança, pois…'], [T.lista, 'Uma lista: · cobrança'], [T.parag, 'Um parágrafo sobre…'], [T.adiv, 'Um palpite'],
    [T.b1 + 0.6, 'Um resumo qualquer'], [T.completo, 'Resumo em 3 frases'], [T.limpa + 0.4, 'cobrança'], [T.vezes1 + 0.3, 'cancelamento'], [T.vezes2 + 0.4, 'cobrança'],
    [T.inst, 'cancelamento'], [T.ehCanc, 'cancelamento'], [T.estr, 'JSON · cancelamento'], [T.oito, '8 tickets de teste'], [T.exportar, 'exportar: bug → dúvida'], [T.oitoDe, '8 tickets de teste']];
  const R0: Obj = {x: 1500, y: 540, w: bw(rSteps) + 24, h: 100};
  const rRed = Math.max(env(t, T.vezes1, T.v3), env(t, T.exportar, T.mude));
  const rOk = Math.max(env(t, T.limpa + 0.4, T.front), env(t, T.ehCanc + 0.4, T.confiaveis + 1), env(t, T.estr, T.padrao));
  R0.hot = Math.max(rRed, rOk, env(t, T.resp, T.pessoa + 0.8)); R0.hc = rRed > 0.01 ? RED : rOk > 0.01 ? GREEN : D.sand;
  const R = grow(R0, k(T.resp, 0.5));
  const pSteps: [number, string][] = [[0, 'Seu programa'], [T.quatro, 'v1 · 4 de 8'], [T.cinq, '50%'], [T.oitoDe, '8 de 8']];
  const P0: Obj = {x: 1500, y: 800, w: bw(pSteps), h: 100};
  const pRed = Math.max(env(t, T.quebra, T.lista - 0.3), env(t, T.lista + 0.3, T.parag - 0.2), env(t, T.parag + 0.3, T.errou), env(t, T.inst, T.v3), env(t, T.cinq, T.mude));
  const pOk = Math.max(env(t, T.le, T.front), env(t, T.ehCanc + 0.6, T.confiaveis + 1), env(t, T.estr + 0.6, T.padrao), env(t, T.oitoDe, T.umaVez + 1));
  P0.hot = Math.max(pRed, pOk); P0.hc = pRed > 0.01 ? RED : GREEN;
  const P = grow(P0, k(T.prog, 0.5));
  const dimAll = env(t, T.so, T.prompt - 0.3) * 0.6;

  const go = [T.cls + 0.4, T.fatura + 0.6, T.lista - 0.8, T.parag - 0.6, T.b1 + 0.2, T.gerente + 0.4, T.soCat, T.front, T.vezes1 - 0.6, T.vezes2 - 0.3, T.v3 + 1.0, T.ehCanc - 0.6, T.estr - 0.6, T.v1, T.mude + 0.4];
  return (<AbsoluteFill>
    <CW a={parts[4]} b={parts[0]} draw={k(T.chega + 0.3, 0.4)} undraw={k(T.cinco - 0.3, 0.3)} sigs={[sig(T.fatura + 0.2, BLUE)]} />
    <Wire a={stack} b={M} draw={k(T.pedido + 0.4, 0.5)} dim={dimAll} sigs={go.map((g) => sig(g, BLUE))} />
    <Wire a={M} b={R} draw={k(T.resp, 0.4)} dim={dimAll} sigs={go.map((g) => sig(g + 0.6, D.sand))} />
    <CW a={R} b={P} draw={k(T.prog + 0.2, 0.4)} sigs={[sig(T.quebra - 0.5, D.sand), sig(T.lista + 0.1, D.sand), sig(T.parag + 0.1, D.sand), sig(T.limpa + 0.8, D.sand),
      sig(T.inst - 0.4, D.sand), sig(T.ehCanc + 0.2, D.sand), sig(T.estr + 0.2, D.sand), sig(T.quatro - 0.4, D.sand), sig(T.oitoDe - 0.4, D.sand)]} />

    {[3, 2, 1, 4, 0].map((i) => { const I = ICONS[i]; return <Box key={i} s={parts[i]} name={`p${i}`}>{showP(i) && <><I size={ICON} color={G.g1} strokeWidth={1.6} style={{flexShrink: 0}} /><Roll size={LS} steps={L[i]} /></>}</Box>; })}
    <Box s={M} name="modelo">{k(T.pedido - 0.3, 0.5) > 0.98 && <><LogoSvg n="claude" s={40} /><Roll size={LS} steps={[[0, 'Modelo']]} /></>}</Box>
    <Box s={R} name="resposta" dim={dimAll}>{k(T.resp, 0.5) > 0.98 && <><MessageSquare size={ICON} color={G.g1} strokeWidth={1.6} style={{flexShrink: 0}} /><Roll size={LS} steps={rSteps} /></>}</Box>
    <Box s={P} name="programa" dim={dimAll}>{k(T.prog, 0.5) > 0.98 && <><Code2 size={ICON} color={G.g1} strokeWidth={1.6} style={{flexShrink: 0}} /><Roll size={LS} steps={pSteps} /></>}</Box>

    <div style={{position: 'absolute', left: 0, width: W, top: 110, textAlign: 'center',
      opacity: Math.max(k(T.so, 0.3) * (1 - k(T.prompt - 0.4, 0.3)), k(T.v2, 0.3) * (1 - k(T.padrao - 0.3, 0.3)), k(T.medindo, 0.3))}}>
      <Roll size={52} steps={[[T.so, 'O modelo só vê o texto'], [T.v2, 'Versão 2'], [T.v3, 'Versão 3'], [T.medindo, 'Medir'], [T.umaVez, 'Uma mudança por vez'],
        [T.fin, 'Um briefing completo. E medir.']]} colorAt={[T.fin, D.sand]} />
    </div>
    <Reveal at={T.prompt} dur={2.0} term="Prompt" def="o briefing de tudo o que o modelo precisa saber" />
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

export const SCENES: Scene[] = [{from: 0, to: END, C: Main, cues: [...revealCues(T.prompt)] as Cue[]}];
export const DUR = END;
export const Stage = makeStage('current.mp3', SCENES);
export const Poster = makePoster('AULA', 'Prompting', 'O prompt como briefing');
