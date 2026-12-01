/**
 * Embeddings — um mapa de significados (Kokoro pm_alex, ~3:12). Cena contínua:
 *   Pergunta + Artigo + Busca por palavra (falha: encerrar ≠ cancelar)
 *   O Mapa: o Artigo entra como ponto, a pergunta ganha endereço perto dele; rei − homem + mulher ≈ rainha
 *   A Busca vira Modelo de embedding (tokens → rede neural) → Vetor de 384 números
 *   Cosseno: duas setas (≈ 1, depois perpendiculares = 0); os 4 artigos ganham distância pela nota
 *   Cuidados: mesmo modelo · E-4012 se perde → busca híbrida · teste · custos e tipo do texto
 */
import React from 'react';
import {AbsoluteFill} from 'remotion';
import {Binary, BookOpen, Cpu, Map, Search, UserRound} from 'lucide-react';
import {Cue, D, makePoster, makeStage, measure, Reveal, revealCues, Scene, useFontsReady, useT, W} from '../ds';
import {BLUE, Box, env, G, kf, makeAt, mix, Obj, Roll, Sig, useK} from '../kit';
import A from './current.anchors.json';
import WORDS from './current.words.json';

const a = A as Record<string, number>;
const at = makeAt(WORDS as any);
const RED = '#E5736B', GREEN = '#7ED3A0';
const END = a.end;
const sig = (x: number, c?: string, back?: boolean): Sig => ({at: x, c, back});

const T = {
  artigo: at('tem um artigo'), digita: at('Um cliente digita'), comum: at('Uma busca comum'), encerrar: at('Encerrar não está'), cancelar: at('Cancelar não está'),
  nada: at('não acharia nada'), mesma: at('da mesma coisa'), falta: at('O que falta'), mapa: at('Imagine um mapa'), endereco: at('ganha um endereço'), perto: at('moram perto'),
  emb: at('é o embedding'), antiga: at('A ideia é antiga'), rei: at('rei, menos'), homem: at('menos homem'), mulher: at('mais mulher'), rainha: at('perto de rainha'),
  direcoes: at('As direções'), caminho: at('Veja o caminho'), modelo: at('Um modelo de embedding'), tokens: at('Corta em tokens'), rede: at('rede neural'),
  devolve: at('E devolve'), tr: at('trezentos e oitenta'), tresPal: at('Para três palavras'), sozinhos: at('Os números sozinhos'), zero111: at('Zero vírgula um um'),
  posicao: at('a posição de um ponto'), medir: at('como medir'), cosseno: at('é o cosseno'), direcao: at('compara a direção'), quase: at('quase para o mesmo'),
  perp: at('Perpendiculares'), zeroC: at('zero.', at('Perpendiculares')), verdade: at('textos de verdade'), s0: at('Como encerrar seu plano', at('textos de verdade')), s1: at('Trocar a senha'),
  s2: at('Reembolso:'), s3: at('Receita de bolo'), primeiro: at('O artigo certo'), ultimo: at('em último'), detalhe: at('Um detalhe que confunde'), normal: at('normalizado'),
  cuidados: at('Três cuidados'), c1: at('Primeiro: documentos'), mapas: at('vivem em mapas'), refaca: at('refaça todos'), c2: at('Segundo: embeddings'),
  sinon: at('ótimos para sinônimos'), fracos: at('fracos em nomes'), e4012: at('código de erro'), perder: at('pode se perder'), hibrida: at('busca híbrida'),
  c3: at('Terceiro: não há'), teste: at('Teste com os seus'), custo: at('dois ajustes de custo'), quant: at('a quantização'), menor: at('pedir um vetor menor'),
  renorm: at('renormalize'), papel: at('avise o papel'), tipoP: at('uma pergunta ou'), tipoD: at('um documento.', at('uma pergunta ou')), janela: at('entrar na janela'),
  rag: at('a base do RAG'), fin: at('Resumindo'),
};

const ICON = 30, PAD = 32, LS = 28, CS = 24;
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
  const bw = (steps: [number, string][], size = LS, icon = ICON) => 2 * PAD + icon + 18 + rw(steps, size);
  const cw = (steps: [number, string][]) => 2 * 22 + rw(steps, CS);
  const grow = (o: Obj, s: number): Obj => ({...o, w: o.w * Math.max(s, 0.001), h: o.h * Math.max(s, 0.001), o: s > 0.02 ? (o.o ?? 1) : 0});

  /* ── coluna da esquerda ── */
  const qSteps: [number, string][] = [[0, 'Quero cancelar minha assinatura'], [T.e4012, 'Erro E-4012'], [T.hibrida, 'Quero cancelar minha assinatura'], [T.tipoP, 'tipo: pergunta']];
  const Q = grow({x: 420, y: 280, w: bw(qSteps), h: 96, hot: Math.max(env(t, T.digita, T.comum), env(t, T.e4012, T.perder + 1), env(t, T.tipoP, T.tipoP + 1.4)), hc: t > T.e4012 - 0.2 && t < T.hibrida ? RED : BLUE}, k(T.digita - 0.2, 0.5));
  const bSteps: [number, string][] = [[0, 'Busca por palavra'], [T.encerrar, 'encerrar × cancelar'], [T.nada, 'Nada encontrado'], [T.modelo, 'Modelo de embedding'], [T.tokens, 'Tokens'], [T.rede, 'Rede neural'],
    [T.devolve, 'Modelo de embedding'], [T.c2 + 6.6, 'Busca por palavra'], [T.hibrida, 'Busca híbrida']];
  const bRed = Math.max(env(t, T.encerrar, T.falta), env(t, T.perder, T.perder + 0.8));
  const bOk = env(t, T.hibrida, T.c3);
  const Bx = grow({x: 420, y: mix(600, 540, k(T.endereco, 0.8)), w: bw(bSteps), h: 96, hot: Math.max(bRed, bOk, env(t, T.tokens, T.devolve)), hc: bRed > 0.01 ? RED : bOk > 0.01 ? GREEN : BLUE}, k(T.comum - 0.2, 0.5));
  const vSteps: [number, string][] = [[0, 'Vetor · 384 números'], [T.zero111, '[0,111  0,215  -0,139 …]'], [T.posicao, 'Vetor · 384 números'], [T.quant, 'Quantizado · menos bytes'], [T.menor, 'Vetor menor'], [T.renorm, 'Renormalize · tamanho 1'], [T.papel, 'Vetor · 384 números']];
  const V = grow({x: 420, y: 790, w: bw(vSteps), h: 96, hot: Math.max(env(t, T.tr, T.tresPal + 1.6), env(t, T.zero111, T.posicao), env(t, T.quant, T.papel)), hc: D.sand}, k(T.devolve, 0.5));

  /* ── o mapa ── */
  const MX = 1270, MY = 560, MW = 820, MH = 700;
  const mHead: [number, string][] = [[0, 'Mapa de significados'], [T.c1, 'Mapa do modelo A'], [T.refaca, 'Modelo B: refaça tudo'], [T.c2, 'Mapa de significados'], [T.janela, 'Os poucos que entram na janela'], [T.fin, 'Perto = parecido']];
  const mapS = k(T.mapa, 0.6);
  const Mp = grow({x: MX, y: MY, w: MW, h: MH, hot: Math.max(env(t, T.mapas, T.c2), env(t, T.janela, T.rag + 1.4)), hc: t < T.c2 ? RED : D.sand}, mapS);
  // pontos (chips)
  const scorePhase = k(T.verdade, 0.8);
  const P0 = {x: 1080, y: 620};
  const docPos = [{x: 1360, y: 650}, {x: 1180, y: 330}, {x: 1420, y: 830}, {x: 1500, y: 345}];
  const toMap = X([[T.endereco, 0], [T.endereco + 1.0, 1]]);
  const near = X([[T.perto, 0], [T.perto + 0.8, 1]]);
  const dLab: [number, string][][] = [
    [[0, 'Como encerrar seu plano'], [T.s0, 'Encerrar plano · 0,49']],
    [[0, 'Trocar senha'], [T.s1 + 0.3, 'Trocar senha · 0,34']],
    [[0, 'Reembolso'], [T.s2 + 0.2, 'Reembolso · 0,23']],
    [[0, 'Bolo de cenoura'], [T.s3 + 0.5, 'Bolo de cenoura · 0,13']],
  ];
  const dBorn = [T.artigo, T.s1, T.s2, T.s3];
  const dimCos = env(t, T.medir, T.verdade, 0.4, 0.5) + env(t, T.antiga, T.caminho, 0.4, 0.5);
  const docRed = env(t, T.refaca, T.c2);
  const docs = dLab.map((l, i) => {
    let x = docPos[i].x, y = docPos[i].y, w = cw(l), h = 56;
    if (i === 0) { const far = {x: 1500, y: 380}; x = mix(mix(420, far.x, toMap), docPos[0].x, near); y = mix(mix(440, far.y, toMap), docPos[0].y, near); w = mix(bw(l), cw(l), toMap); h = mix(96, 56, toMap); }
    const s = i === 0 ? k(T.artigo - 0.4, 0.5) : k(dBorn[i] - 0.1, 0.5);
    const hot = Math.max(docRed, i === 0 ? Math.max(env(t, T.primeiro, T.ultimo), env(t, T.perto, T.emb)) : 0, i === 3 ? env(t, T.ultimo, T.detalhe) : 0, env(t, [T.s0, T.s1, T.s2, T.s3][i], [T.s0, T.s1, T.s2, T.s3][i] + 1.0) * scorePhase, i === 0 ? env(t, T.tipoD, T.janela) : 0, i === 0 ? env(t, T.janela, T.rag + 1) : 0);
    return {o: grow({x, y, w, h, hot, hc: docRed > 0.01 ? RED : i === 0 ? GREEN : D.sand}, s), l, show: s > 0.98, dim: dimCos * 0.8};
  });
  const qMove = X([[T.e4012, 0], [T.e4012 + 0.8, 1], [T.hibrida - 0.3, 1], [T.hibrida + 0.5, 0]]);
  const qChipL: [number, string][] = [[0, 'pergunta'], [T.e4012, 'E-4012'], [T.hibrida, 'pergunta']];
  const qc = grow({x: mix(P0.x, 960, qMove), y: mix(P0.y, 820, qMove), w: cw(qChipL), h: 56, hot: Math.max(env(t, T.perto, T.emb), env(t, T.posicao, T.medir), env(t, T.e4012, T.hibrida)), hc: t > T.e4012 - 0.2 && t < T.hibrida ? RED : BLUE}, k(T.endereco + 0.6, 0.5));
  // word2vec
  const w2 = [['rei', 1000, 720], ['rainha', 1400, 720], ['homem', 1000, 830], ['mulher', 1400, 830]] as const;
  const w2b = [T.rei, T.rainha, T.homem, T.mulher];
  const w2on = (i: number) => k(w2b[i] - 0.1, 0.4) * (1 - k(T.caminho - 0.3, 0.5));
  const arrows2 = k(T.rainha + 0.4, 0.5) * (1 - k(T.caminho - 0.3, 0.5));
  // cosseno
  const cosOn = k(T.direcao, 0.5) * (1 - k(T.verdade - 0.3, 0.5));
  const ang = mix(-52, 30, X([[T.perp, 0], [T.perp + 0.9, 1]]));
  const O = {x: 950, y: 760}, Lr = 240;
  const tip = (deg: number) => ({x: O.x + Lr * Math.cos((deg * Math.PI) / 180), y: O.y + Lr * Math.sin((deg * Math.PI) / 180)});
  const A1 = tip(-60), B1 = tip(ang);
  const cosLabel: [number, string][] = [[0, 'cosseno perto de 1'], [T.zeroC, 'cosseno = 0']];

  const go = [T.comum + 0.3, T.encerrar - 0.4, T.cancelar - 0.4, T.caminho + 1.2, T.e4012 + 0.4, T.hibrida - 0.2, T.tipoP - 0.4];
  const bg = (from: number, to: number, step = 2.4, c = BLUE): Sig[] => { const r: Sig[] = []; for (let x = from; x < to; x += step) r.push(sig(x, c)); return r; };
  return (<AbsoluteFill>
    <Box s={Mp} name="mapa">{mapS > 0.98 && <div style={{position: 'absolute', top: 16, left: 0, right: 0, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 14}}>
      <Map size={28} color={G.g1} strokeWidth={1.6} /><Roll size={LS} steps={mHead} /></div>}</Box>
    <CW a={Q} b={Bx} draw={k(T.comum, 0.4)} sigs={go.map((g) => sig(g, BLUE))} />
    <CW a={docs[0].o} b={Bx} draw={k(T.comum + 0.3, 0.4)} undraw={k(T.endereco - 0.4, 0.3)} sigs={[sig(T.encerrar, D.sand, true), sig(T.cancelar, D.sand, true)]} />
    <CW a={Bx} b={V} draw={k(T.devolve, 0.4)} sigs={[sig(T.devolve + 0.2, D.sand), sig(T.quant - 0.4, D.sand), sig(T.renorm - 0.4, D.sand)]} />
    <CW a={V} b={qc} draw={k(T.posicao - 0.4, 0.4)} sigs={[sig(T.posicao - 0.2, D.sand), sig(T.e4012 + 1.0, RED), sig(T.tipoP, D.sand)]} />
    {docs.map((d, i) => <CW key={i} a={qc} b={d.o} draw={scorePhase * k([T.s0, T.s1, T.s2, T.s3][i] - 0.3, 0.4) * (1 - k(T.cuidados, 0.4))} sigs={[sig([T.s0, T.s1, T.s2, T.s3][i], D.sand), ...(i === 0 ? bg(T.primeiro, T.cuidados - 0.5) : [])]} />)}

    {/* setas: word2vec e cosseno */}
    <svg style={{position: 'absolute', left: 0, top: 0, overflow: 'visible'}} width={W} height={1080}>
      <defs><marker id="ar" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill={D.sand} /></marker>
        <marker id="ab" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill={BLUE} /></marker></defs>
      {arrows2 > 0.02 && <g opacity={arrows2}>
        <line x1={1070} y1={830} x2={1300} y2={830} stroke={D.sand} strokeWidth={3} markerEnd="url(#ar)" />
        <line x1={1070} y1={720} x2={1300} y2={720} stroke={D.sand} strokeWidth={3} markerEnd="url(#ar)" /></g>}
      {cosOn > 0.02 && <g opacity={cosOn}>
        <line x1={O.x} y1={O.y} x2={mix(O.x, A1.x, cosOn)} y2={mix(O.y, A1.y, cosOn)} stroke={BLUE} strokeWidth={4} markerEnd="url(#ab)" />
        <line x1={O.x} y1={O.y} x2={mix(O.x, B1.x, cosOn)} y2={mix(O.y, B1.y, cosOn)} stroke={D.sand} strokeWidth={4} markerEnd="url(#ar)" />
        <circle cx={O.x} cy={O.y} r={6} fill={G.g2} /></g>}
    </svg>
    {cosOn > 0.98 && <div style={{position: 'absolute', left: 1240, width: 340, top: 640, textAlign: 'center'}}><Roll size={36} steps={cosLabel} color={D.sand} /></div>}
    {w2.map(([w, x, y], i) => { const s = w2on(i); return <Box key={w} s={grow({x, y, w: cw([[0, w]]), h: 56, hot: i === 1 ? env(t, T.rainha, T.direcoes + 1) : 0, hc: D.sand}, s)} name={`w${i}`}>
      {s > 0.98 && <Roll size={CS} steps={[[0, w]]} />}</Box>; })}

    {docs.map((d, i) => <Box key={i} s={d.o} dim={d.dim} name={`d${i}`}>{d.show && <>{i === 0 && toMap < 0.5 && <Ic I={BookOpen} />}<Roll size={i === 0 ? mix(LS, CS, toMap) : CS} steps={d.l} /></>}</Box>)}
    <Box s={qc} dim={dimCos * 0.8} name="qchip">{k(T.endereco + 0.6, 0.5) > 0.98 && <Roll size={CS} steps={qChipL} />}</Box>
    <Box s={Q} name="pergunta">{k(T.digita - 0.2, 0.5) > 0.98 && <><Ic I={UserRound} /><Roll size={LS} steps={qSteps} /></>}</Box>
    <Box s={Bx} name="busca">{k(T.comum - 0.2, 0.5) > 0.98 && <><Ic I={t > T.modelo && t < T.c2 + 6 ? Cpu : Search} /><Roll size={LS} steps={bSteps} /></>}</Box>
    <Box s={V} name="vetor">{k(T.devolve, 0.5) > 0.98 && <><Ic I={Binary} /><Roll size={LS} steps={vSteps} /></>}</Box>

    <div style={{position: 'absolute', left: 0, width: W, top: 96, textAlign: 'center',
      opacity: Math.max(k(T.detalhe, 0.3) * (1 - k(T.cuidados - 0.3, 0.3)), k(T.c1 - 0.1, 0.3))}}>
      <Roll size={48} steps={[[T.detalhe, 'Tamanho 1: cosseno = produto escalar'], [T.c1 - 0.1, '1. O mesmo modelo para tudo'], [T.c2, '2. Sinônimos sim, códigos não'], [T.c3, '3. Teste com os seus textos'],
        [T.custo, 'Custo e tipo do texto'], [T.fin, 'Embedding: o endereço de um texto']]} colorAt={[T.fin, D.sand]} />
    </div>
    <Reveal at={T.emb} dur={2.0} term="Embedding" def="o endereço de um texto num mapa de significados" />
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

export const SCENES: Scene[] = [{from: 0, to: END, C: Main, cues: [...revealCues(T.emb)] as Cue[]}];
export const DUR = END;
export const Stage = makeStage('current.mp3', SCENES);
export const Poster = makePoster('AULA', 'Embeddings', 'Um mapa de significados');
