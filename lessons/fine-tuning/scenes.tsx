/**
 * Fine-tuning — comportamento, não conhecimento (Kokoro pm_alex, ~3:25). Cena contínua:
 *   Documentos → Modelo (grade de pesos): decorar o manual falha
 *   Documentos viram o par de exemplo → separa a Prova → treino ajusta a grade → prova
 *   O que falta? Conhecimento → RAG · Comportamento → prompt → fine-tuning
 *   As caixas viram a escada (Avaliação, Prompt, RAG, Fine-tuning); o Modelo estaciona no alto
 *   Fine-tuning vira o adesivo LoRA sobre W (congelado); um adesivo por tarefa
 *   Os adesivos viram o quadro de disponibilidade
 */
import React from 'react';
import {AbsoluteFill} from 'remotion';
import {BarChart3, FileText, FlaskConical, MessageSquare, Search, Sticker, Wrench} from 'lucide-react';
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
  emp: at('A sua empresa'), treinar: at('vamos treinar'), docs: at('nossos documentos'), errado: at('dar errado'), decore: at('decore o manual'),
  inventa: at('inventa com confiança'), muda: at('manual muda'), novo: at('treino novo'), dentro: at('faz por dentro'), tabela: at('enorme tabela'),
  pesos: at('os pesos.'), bilhoes: at('bilhões de vezes'), ft: at('Fine-tuning repete'), seus: at('exemplos seus'), par: at('é um par'), cobrado: at('Fui cobrado'),
  separa: at('Você separa'), prova: at('para a prova'), nunca: at('nunca vê'), tenta: at('tenta responder'), compara: at('compara com'), ajusta: at('ajusta um pouquinho'),
  passadas: at('Algumas passadas'), fim: at('no fim, a prova'), melhorou: at('ele melhorou'), dois: at('Existem dois jeitos'), sup: at('No supervisionado'),
  pref: at('No de preferência'), boa: at('uma resposta boa'), estilo1: at('tom e estilo'), tend: at('uma tendência'), biblio: at('Não uma biblioteca'),
  falha: at('documentos falha'), absorve: at('absorve o estilo'), naoGuarda: at('não guarda'), pergunta: at('a pergunta certa'), conh: at('Faltou conhecimento'),
  rag: at('Use RAG'), comp: at('Faltou comportamento'), tente: at('Tente um prompt'), aiSim: at('aí sim'), ordem: at('A ordem prática'),
  aval: at('Primeiro, avaliação'), pPrompt: at('Depois, o prompt'), pRag: at('Depois, RAG'), soEntao: at('E só então'), mover: at('mover instruções'),
  est: at('Uma estimativa'), cem: at('cem exemplos'), ganhar: at('tende a ganhar'), conta: at('faça a conta'), compare: at('Compare com o custo'),
  caro: at('Treinar um modelo inteiro'), lora: at('existe o LoRA'), congela: at('congela os pesos'), adesivo: at('cola um adesivo'), camada: at('Pegue uma camada'),
  dezessete: at('quase dezessete'), oito: at('tamanho oito'), meio: at('Menos de meio'), porTarefa: at('um por tarefa'), trocar: at('e trocar sobre'),
  cuidado: at('Um último cuidado'), openai: at('plataforma de fine-tuning'), anth: at('API da Anthropic'), abertos: at('Com modelos abertos'), fin: at('Resumindo'),
};

const ICON = 32, PAD = 34, LS = 30;
const Ic: React.FC<{I: React.FC<any>}> = ({I}) => <I size={ICON} color={G.g1} strokeWidth={1.6} style={{flexShrink: 0}} />;
const rnd = (i: number) => { const x = Math.sin(i * 12.9898) * 43758.5453; return x - Math.floor(x); };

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
  const bw = (steps: [number, string][]) => 2 * PAD + ICON + 18 + rw(steps);
  const grow = (o: Obj, s: number): Obj => ({...o, w: o.w * Math.max(s, 0.001), h: o.h * Math.max(s, 0.001), o: s > 0.02 ? (o.o ?? 1) : 0});

  /* ── fases ── */
  const split = X([[T.separa, 0], [T.separa + 0.9, 1]]);
  const stair = X([[T.ordem, 0], [T.ordem + 1.2, 1]]);
  const toLora = X([[T.caro, 0], [T.caro + 1.2, 1]]);
  const toAv = X([[T.cuidado, 0], [T.cuidado + 1.0, 1]]);
  const SX = [380, 700, 1020, 1400], SY = [860, 720, 580, 440];

  /* ── O1: documentos → exemplo → RAG (degrau 3) ── */
  const o1Steps: [number, string][] = [[0, 'Documentos da empresa'], [T.muda, 'Manual · versão 2'], [T.novo, 'Manual · versão 3'], [T.par, 'Entrada → saída certa'],
    [T.cobrado, 'Cobrado 2× → cobrança'], [T.sup + 0.4, 'Resposta certa'], [T.pref + 0.4, 'Boa × ruim'], [T.falha, 'Documentos'], [T.conh + 0.3, 'Conhecimento'], [T.rag, 'Conhecimento → RAG'], [T.pRag, 'RAG']];
  const O1x = mix(mix(520, 520, split), SX[2], stair), O1y = mix(mix(540, 400, split), SY[2], stair);
  const tuck = (i: number) => X([[T.caro + i * 0.12, 0], [T.caro + 0.6 + i * 0.12, 1]]);
  const O1t = tuck(2);
  const O1: Obj = {x: mix(O1x, SX[3], O1t), y: mix(O1y, SY[3], O1t), w: bw(o1Steps), h: 100, o: O1t < 0.999 ? 1 : 0};
  O1.hot = Math.max(env(t, T.docs, T.docs + 1.4), env(t, T.muda, T.novo + 1.2), env(t, T.cobrado, T.cobrado + 1.4), env(t, T.compara, T.compara + 1.2), env(t, T.rag, T.comp), env(t, T.pRag, T.pRag + 1.2), env(t, T.falha, T.falha + 1.4));
  O1.hc = t > T.rag - 0.2 && t < T.comp ? BLUE : D.sand;
  const O1s = k(T.emp + 0.6, 0.5);
  /* ── O2: prova → comportamento → fine-tuning (degrau 4) → adesivo LoRA ── */
  const o2Steps: [number, string][] = [[0, 'Prova · nunca vista'], [T.melhorou, 'Prova · melhorou?'], [T.biblio, 'Biblioteca de fatos'], [T.comp + 0.3, 'Comportamento'],
    [T.tente, 'Comportamento → prompt'], [T.aiSim, '→ fine-tuning'], [T.soEntao, 'Fine-tuning'], [T.cem, 'Fine-tuning · 100+ exemplos'], [T.conta, 'Economia × chamadas'],
    [T.adesivo, 'Adesivo LoRA'], [T.oito, 'r = 8 · 65 mil números'], [T.meio, 'Menos de 0,5%'], [T.porTarefa + 0.4, 'Adesivo · resumos'], [T.anth, 'Claude API · sem fine-tuning']];
  const O2s = split > 0.001 ? 1 : 0;
  const O2x = mix(mix(520, 520, split), SX[3], stair), O2y = mix(mix(540, 700, split), SY[3], stair);
  const O2: Obj = {x: mix(O2x, 1320, toLora), y: mix(O2y, 540, toLora), w: bw(o2Steps), h: 100, o: O2s};
  const o2Red = Math.max(env(t, T.biblio, T.falha), env(t, T.anth, T.abertos));
  const o2Ok = Math.max(env(t, T.melhorou, T.dois), env(t, T.oito, T.porTarefa));
  O2.hot = Math.max(o2Red, o2Ok, env(t, T.prova, T.prova + 1.2), env(t, T.aiSim, T.ordem), env(t, T.soEntao, T.soEntao + 1.4), env(t, T.cem, T.cem + 1.6), env(t, T.conta, T.compare + 1), env(t, T.adesivo, T.adesivo + 1.4), env(t, T.trocar, T.trocar + 0.8));
  O2.hc = o2Red > 0.01 ? RED : o2Ok > 0.01 ? GREEN : t > T.comp && t < T.ordem ? BLUE : D.sand;
  /* ── degraus 1 e 2 ── */
  const st = [{s: [[0, 'Avaliação']] as [number, string][], b: T.aval, I: BarChart3}, {s: [[0, 'Prompt']] as [number, string][], b: T.pPrompt, I: MessageSquare}].map((d, i) => {
    const tk = tuck(i); const s = k(d.b - 0.1, 0.5);
    const o: Obj = {x: mix(SX[i], SX[3], tk), y: mix(SY[i], SY[3], tk), w: bw(d.s), h: 100, o: tk < 0.999 ? 1 : 0, hot: env(t, d.b, d.b + 1.4), hc: D.sand};
    return {...d, o: grow(o, s * mix(1, 0.5, tk)), show: s > 0.98 && tk < 0.3};
  });
  /* ── adesivos extra (um por tarefa) → quadro de disponibilidade ── */
  const ex = [{s: [[0, 'Adesivo · tom de marca'], [T.openai, 'OpenAI · descontinuando']] as [number, string][], y: 360, b: T.porTarefa, I: Sticker, red: [T.openai, T.anth]},
    {s: [[0, 'Adesivo · tickets'], [T.abertos, 'Pesos abertos · GPU própria']] as [number, string][], y: 720, b: T.porTarefa + 0.3, I: Sticker, red: [0, 0]}].map((d, i) => {
    const out = X([[d.b, 0], [d.b + 0.7, 1]]);
    const hot = Math.max(env(t, T.trocar + 0.4 + i * 0.6, T.trocar + 1.0 + i * 0.6), d.red[0] ? env(t, d.red[0], d.red[1]) : 0, i === 1 ? env(t, T.abertos, T.fin) : 0);
    const o: Obj = {x: 1320, y: mix(540, d.y, out), w: bw(d.s), h: 100, o: out > 0.001 ? 1 : 0, hot, hc: i === 0 && t > T.openai - 0.2 ? RED : i === 1 && t > T.abertos ? BLUE : D.sand};
    return {...d, o: grow(o, mix(0.5, 1, out)), show: out > 0.98};
  });

  /* ── Modelo com grade de pesos ── */
  const compact = Math.max(stair * (1 - toLora), 0) + toAv * 0;
  const mHead: [number, string][] = [[0, 'Modelo'], [T.tend, 'Tendência'], [T.ordem, 'Modelo'], [T.congela, 'W · congelado'], [T.camada, 'W · 4096 × 4096'], [T.dezessete, '16,8 milhões'], [T.cuidado, 'Modelo']];
  const lora = toLora * (1 - toAv);
  const MW = mix(mix(520, 2 * PAD + 36 + 18 + rw(mHead, 28), compact), 520, lora);
  const MH = mix(mix(260, 100, compact), 440, lora);
  const M: Obj = {x: mix(mix(1240, 1500, stair), 640, toLora), y: mix(mix(540, 220, stair), 540, toLora), w: MW, h: MH};
  const mRed = Math.max(env(t, T.inventa, T.muda), env(t, T.novo, T.dentro), env(t, T.naoGuarda, T.pergunta));
  M.hot = Math.max(mRed, env(t, T.decore, T.inventa), env(t, T.pesos, T.bilhoes + 1.5), env(t, T.ajusta, T.passadas + 1.2), env(t, T.tend, T.biblio), env(t, T.absorve, T.naoGuarda));
  M.hc = mRed > 0.01 ? RED : D.sand;
  const mS = k(T.emp + 0.2, 0.5);
  const showGrid = MH > 200;
  const rows = lora > 0.5 ? 10 : 5, cols = 12;
  const shake = (i: number) => { let v = rnd(i); for (const [ti, amt] of [[T.bilhoes, 0.5], [T.ajusta + 0.3, 0.25], [T.passadas, 0.2], [T.passadas + 0.6, 0.2], [T.passadas + 1.2, 0.2]] as [number, number][]) v += (rnd(i + ti) - 0.5) * amt * k(ti, 0.5); return Math.min(1, Math.max(0, v)); };
  const frozen = k(T.congela + 0.2, 0.6) * (1 - toAv);
  const busy = Math.max(env(t, T.bilhoes, T.ft), env(t, T.ajusta, T.passadas + 1.6));

  const showO2 = (O2.o ?? 0) > 0 && split > 0.98;
  return (<AbsoluteFill>
    <Wire a={O1} b={M} draw={k(T.emp + 0.8, 0.5)} undraw={k(T.ordem - 0.4, 0.3)}
      sigs={[sig(T.treinar, BLUE), sig(T.docs, BLUE), sig(T.muda + 0.6, BLUE), sig(T.novo, BLUE), sig(T.tenta, BLUE), sig(T.compara + 0.4, D.sand, true), sig(T.passadas, BLUE), sig(T.passadas + 0.6, BLUE), sig(T.passadas + 1.2, BLUE), sig(T.falha + 0.4, BLUE)]} />
    <CW a={O2} b={M} draw={k(T.nunca, 0.5) * (t < T.biblio ? 1 : 0)} sigs={[sig(T.fim, BLUE), sig(T.melhorou, D.sand, true)]} />
    <CW a={st[0].o} b={st[1].o} draw={k(T.pPrompt + 0.2, 0.4)} undraw={k(T.caro - 0.3, 0.3)} sigs={[sig(T.pPrompt + 0.5, BLUE)]} />
    <CW a={st[1].o} b={O1} draw={k(T.pRag + 0.2, 0.4)} undraw={k(T.caro - 0.3, 0.3)} sigs={[sig(T.pRag + 0.5, BLUE)]} />
    <CW a={O1} b={O2} draw={k(T.soEntao + 0.2, 0.4) * (t > T.ordem ? 1 : 0)} undraw={k(T.caro - 0.3, 0.3)} sigs={[sig(T.soEntao + 0.5, BLUE)]} />
    <Wire a={M} b={O2} draw={k(T.adesivo + 0.2, 0.4) * (t > T.caro ? 1 : 0)} undraw={k(T.cuidado, 0.3)} sigs={[sig(T.adesivo + 0.6, D.sand, true), sig(T.trocar, D.sand, true)]} />
    {ex.map((e, i) => <CW key={i} a={M} b={e.o} draw={k(e.b + 0.7, 0.4)} undraw={k(T.cuidado, 0.3)} sigs={[sig(T.trocar + 0.4 + i * 0.6, D.sand, true)]} />)}

    <Box s={grow(O2, O2s)} name="o2">{showO2 && <><Ic I={t < T.adesivo ? FlaskConical : Sticker} /><Roll size={LS} steps={o2Steps} /></>}</Box>
    {st.map((s, i) => <Box key={i} s={s.o} name={`st${i}`}>{s.show && <><Ic I={s.I} /><Roll size={LS} steps={s.s} /></>}</Box>)}
    <Box s={grow(O1, O1s)} name="o1">{O1s > 0.98 && O1t < 0.3 && <><Ic I={t > T.conh && t < T.ordem ? Search : FileText} /><Roll size={LS} steps={o1Steps} /></>}</Box>
    {ex.map((e, i) => <Box key={i} s={e.o} name={`ex${i}`}>{e.show && <><Ic I={e.I} /><Roll size={LS} steps={e.s} /></>}</Box>)}

    <Box s={grow(M, mS)} name="modelo">{mS > 0.98 && <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 18}}>
      <div style={{display: 'flex', alignItems: 'center', gap: 18}}><LogoSvg n="claude" s={36} /><Roll size={28} steps={mHead} /></div>
      {showGrid && <div style={{display: 'grid', gridTemplateColumns: `repeat(${cols}, 22px)`, gap: 6, opacity: Math.min(1, (MH - 200) / 40) * k(T.emp + 0.9, 0.8)}}>
        {Array.from({length: rows * cols}, (_, i) => { const v = shake(i);
          const c = frozen > 0.01 ? `color-mix(in srgb, ${G.g4} ${Math.round(100 * frozen)}%, color-mix(in srgb, ${D.sand} ${Math.round(20 + 60 * v)}%, ${G.g6}))` : `color-mix(in srgb, color-mix(in srgb, ${BLUE} ${Math.round(100 * busy)}%, ${D.sand}) ${Math.round(20 + 60 * v)}%, ${G.g6})`;
          return <div key={i} style={{width: 22, height: 22, borderRadius: 3, background: c}} />; })}
      </div>}
    </div>}</Box>

    <div style={{position: 'absolute', left: 0, width: W, top: 96, textAlign: 'center',
      opacity: Math.max(k(T.pergunta, 0.3) * (1 - k(T.ordem - 0.3, 0.3)), k(T.ordem + 0.4, 0.3) * (1 - k(T.caro - 0.3, 0.3)), k(T.lora, 0.3) * (1 - k(T.cuidado - 0.3, 0.3)), k(T.cuidado + 0.2, 0.3))}}>
      <Roll size={52} steps={[[T.pergunta, 'O que está faltando?'], [T.ordem + 0.4, 'A escada'], [T.lora, 'LoRA'], [T.cuidado + 0.2, 'Disponibilidade muda'],
        [T.fin, 'Comportamento, não conhecimento.']]} colorAt={[T.fin, D.sand]} />
    </div>
    <Reveal at={T.ft} dur={2.0} term="Fine-tuning" def="continuar o treino com exemplos seus" />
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

export const SCENES: Scene[] = [{from: 0, to: END, C: Main, cues: [...revealCues(T.ft)] as Cue[]}];
export const DUR = END;
export const Stage = makeStage('current.mp3', SCENES);
export const Poster = makePoster('AULA', 'Fine-tuning', 'Comportamento, não conhecimento');
void Wrench;
