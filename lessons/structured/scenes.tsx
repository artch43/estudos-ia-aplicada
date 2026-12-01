/**
 * Structured output — um formulário, não uma carta (Kokoro pm_alex, ~3:10). Cena contínua:
 *   E-mail → Modelo → Saída ("Claro! Aqui estão os dados…") → Seu sistema (quebra)
 *   A Saída vira o formulário (JSON Schema: nome, email, quer_demo, plano enum)
 *   Fileira de teclas (tokens candidatos) sob o Modelo: a gramática deixa só as válidas
 *   O sistema vira o placar do teste de brinquedo (0/1000 → 1000/1000), depois "tool · strict"
 *   Cuidados: plano errado com formato perfeito · resposta incompleta · schema simples · pensar antes
 */
import React from 'react';
import {AbsoluteFill} from 'remotion';
import {Braces, Code2, Mail} from 'lucide-react';
import {Cue, D, makePoster, makeStage, measure, MONO, Reveal, revealCues, Scene, useFontsReady, useT, W} from '../ds';
import {BLUE, Box, env, G, LogoSvg, makeAt, mix, Obj, Roll, Sig, useK, Wire, lay} from '../kit';
import A from './current.anchors.json';
import WORDS from './current.words.json';

const a = A as Record<string, number>;
const at = makeAt(WORDS as any);
const RED = '#E5736B', GREEN = '#7ED3A0';
const END = a.end;
const sig = (x: number, c?: string, back?: boolean): Sig => ({at: x, c, back});

const T = {
  chega: at('Chega um e-mail'), pessoa: at('Uma pessoa entende'), sistema: at('o seu sistema'), campos: at('Campos separados'), pede: at('você pede ao modelo'),
  claro: at('claro! Aqui'), virgula: at('uma vírgula a mais'), quebra: at('e quebra'), antiga: at('A solução antiga'), repetir: at('repetir a chamada'), gasta: at('gasta tokens'),
  melhor: at('Existe um jeito melhor'), so: at('structured output.'), formulario: at('um formulário.'), schema: at('é um JSON Schema'), campos2: at('quais campos existem'),
  nome: at('Nome é texto'), email: at('E-mail é texto'), demo: at('Quer demo é'), plano: at('E plano só aceita'), enum: at('chama enum'), maoNao: at('Você não precisa'),
  pyd: at('a Pydantic'), zod: at('a Zod'), como: at('Mas como o modelo'), lembre: at('Lembre: ele escreve'), qualquer: at('qualquer token pode'), claroQ: at('o claro que quebra'),
  teclado: at('imagine um teclado'), compila: at('compila o schema'), cada: at('A cada token'), fora: at('ficam fora'), chave: at('abrir a chave'), aspas: at('só cabem aspas'),
  depPlano: at('Depois de plano'), brinquedo: at('Um teste de brinquedo'), zero: at('zero de mil'), mil: at('mil de mil'), real: at('Um modelo real'), sempre: at('em sempre'),
  custo: at('Um custo pequeno'), lenta: at('é mais lenta'), cache: at('em cache'), api: at('Na API do Claude'), final: at('Para a resposta final'), formato: at('use o formato de saída'),
  funcao: at('chama uma função'), strict: at('use strict'), cuidados: at('os cuidados'), c1: at('Primeiro: formato'), planoErr: at('com o plano errado'), valide: at('Valide o conteúdo'),
  c2: at('Segundo: olhe'), limite: at('bateu no limite'), recusou: at('modelo recusou'), incompleto: at('vir incompleto'), c3: at('Terceiro: mantenha'), opcionais: at('Poucos campos'),
  minimo: at('valor mínimo'), aceitos: at('nem são aceitos'), raciocinio: at('exige raciocínio'), livre: at('pensar livre'), soFinal: at('só para a resposta final'),
  estudo: at('Um estudo de'), piorar: at('piorar o raciocínio'), primeiro: at('pense livre primeiro'), preencha: at('preencha o formulário'), fin: at('Resumindo'),
};

const ICON = 32, PAD = 34, LS = 30;
const Ic: React.FC<{I: React.FC<any>}> = ({I}) => <I size={ICON} color={G.g1} strokeWidth={1.6} style={{flexShrink: 0}} />;

const Main = () => {
  useFontsReady();
  const t = useT(); const k = useK();
  const rw = (steps: [number, string][], size = LS, w = 600, fam?: string) => {
    let j = 0; for (let i = 0; i < steps.length; i++) if (t >= steps[i][0] - 0.4) j = i;
    const e = (x: string) => measure(x, size, w, fam);
    const [tj, cur] = steps[j]; if (j === 0) return e(cur);
    const prev = steps[j - 1][1], big = Math.max(e(prev), e(cur));
    return t < tj ? mix(e(prev), big, k(tj - 0.4, 0.4)) : mix(big, e(cur), k(tj + 0.4 + cur.length * 0.03, 0.4));
  };
  const bw = (steps: [number, string][], icon = ICON) => 2 * PAD + icon + 18 + rw(steps);
  const grow = (o: Obj, s: number): Obj => ({...o, w: o.w * Math.max(s, 0.001), h: o.h * Math.max(s, 0.001), o: s > 0.02 ? (o.o ?? 1) : 0});

  /* ── e-mail ── */
  const eSteps: [number, string][] = [[0, 'João: Enterprise + demo']];
  const eS = k(T.chega, 0.5);
  const E = grow({x: 380, y: 460, w: bw(eSteps), h: 100, hot: Math.max(env(t, T.chega, T.pessoa + 1), env(t, T.planoErr, T.valide + 1.2)), hc: t > T.planoErr - 0.3 ? RED : D.sand}, eS);
  /* ── modelo ── */
  const mSteps: [number, string][] = [[0, 'Modelo'], [T.compila, 'Modelo + gramática'], [T.lenta, 'Compilando…'], [T.cache, 'Gramática em cache'], [T.api, 'Modelo + gramática'], [T.livre, 'Pensa, depois preenche'], [T.fin, 'Modelo + gramática']];
  const mS = k(T.chega + 0.3, 0.5);
  const M = grow({x: 960, y: 460, w: 2 * PAD + 40 + 18 + rw(mSteps), h: 100, hot: Math.max(env(t, T.compila, T.cada + 1), env(t, T.lenta, T.cache + 1.2), env(t, T.livre, T.soFinal + 1)), hc: t > T.lenta - 0.2 && t < T.cache ? BLUE : D.sand}, mS);
  /* ── saída: carta → formulário ── */
  const form = k(T.formulario, 0.8);
  const sHead: [number, string][] = [[0, 'Claro! Aqui estão os dados…'], [T.formulario, 'Formulário'], [T.schema, 'JSON Schema'], [T.pyd, 'Pydantic → schema'], [T.zod, 'Zod → schema'], [T.maoNao + 3.6, 'JSON Schema'],
    [T.formato, 'output_config.format'], [T.cuidados, 'JSON Schema']];
  const fields: {s: [number, string][]; b: number}[] = [
    {s: [[0, 'nome: texto'], [T.mil, 'nome: "João Silva"']], b: T.nome},
    {s: [[0, 'email: texto'], [T.mil, 'email: "joao@…"']], b: T.email},
    {s: [[0, 'quer_demo: sim/não'], [T.mil, 'quer_demo: true']], b: T.demo},
    {s: [[0, 'plano: Starter | Pro | Enterprise'], [T.mil, 'plano: "Enterprise"'], [T.planoErr, 'plano: "Pro"'], [T.c2, 'plano: "Enterprise"']], b: T.plano},
  ];
  const cut = k(T.incompleto - 0.4, 0.4) * (1 - k(T.c3, 0.4));
  const fH = fields.map((f, i) => 54 * k(f.b - 0.1, 0.4) * (i >= 2 ? 1 - cut : 1));
  const maxF = Math.max(...fields.flatMap((f) => f.s.map(([, x]) => measure(x, 26, 600))));
  const sRed = Math.max(env(t, T.claro, T.antiga), env(t, T.incompleto - 0.4, T.c3), env(t, T.minimo, T.aceitos + 1.2));
  const sOk = env(t, T.mil, T.real + 1);
  const SW = mix(bw(sHead), Math.max(bw(sHead), maxF + 80), form);
  const S = grow({x: 1560, y: 460, w: SW, h: mix(100, 100 + fH.reduce((s, h) => s + h, 0), form), hot: Math.max(sRed, sOk, env(t, T.enum, T.maoNao), env(t, T.formato, T.funcao)), hc: sRed > 0.01 ? RED : sOk > 0.01 ? GREEN : D.sand}, k(T.claro - 0.3, 0.5));
  /* ── sistema → placar → tool ── */
  const pSteps: [number, string][] = [[0, 'Seu sistema'], [T.zero, 'Sem gramática · 0/1000'], [T.mil, 'Com gramática · 1000/1000'], [T.strict, 'Tool · strict: true'], [T.cuidados, 'Seu sistema'], [T.valide, 'Valida o conteúdo']];
  const pRed = Math.max(env(t, T.quebra, T.antiga + 0.6), env(t, T.zero, T.mil - 0.2));
  const pOk = Math.max(env(t, T.mil, T.real + 1), env(t, T.strict + 0.6, T.cuidados), env(t, T.valide, T.c2));
  const P = grow({x: 1560, y: 860, w: bw(pSteps), h: 100, hot: Math.max(pRed, pOk), hc: pRed > 0.01 ? RED : GREEN}, k(T.sistema - 0.2, 0.5));
  /* ── teclas (tokens candidatos) ── */
  const keyS: [number, string][][] = [
    [[0, '{'], [T.depPlano, 'Starter']], [[0, '"'], [T.depPlano, 'Pro']], [[0, 'nome'], [T.depPlano, 'Enterprise']], [[0, 'Claro'], [T.depPlano + 0.1, 'Claro']],
    [[0, 'true'], [T.depPlano + 0.1, '42']], [[0, ':'], [T.depPlano + 0.1, '{']],
  ];
  const kw = keyS.map((s) => 2 * 24 + rw(s, 28));
  const kx = lay(960, kw, kw.slice(1).map(() => 22));
  const keysOn = k(T.lembre, 0.5) * (1 - k(T.api, 0.5));
  const allowed = (i: number) => {
    if (t < T.teclado) return 1;
    if (t < T.chave) return i === 3 ? 0.25 : 1;
    if (t < T.depPlano) return i === 1 ? 1 : 0.25;
    return i <= 2 ? 1 : 0.25;
  };
  const keyHot = (i: number) => Math.max(i === 3 ? env(t, T.claroQ, T.teclado + 0.6) : 0, i === 1 ? env(t, T.aspas, T.depPlano) : 0, i <= 2 ? env(t, T.depPlano + 0.6, T.brinquedo) : 0);
  const keys = keyS.map((_, i) => ({o: grow({x: kx[i], y: 700, w: kw[i], h: 76, hot: keyHot(i), hc: i === 3 && t < T.teclado ? RED : GREEN}, keysOn), dim: 1 - allowed(i)}));
  const keyRow: Obj = {x: 960, y: 700, w: kx[kx.length - 1] + kw[kw.length - 1] / 2 - (kx[0] - kw[0] / 2), h: 76, o: keysOn};

  const retry = [T.repetir, T.repetir + 1.1, T.repetir + 2.2];
  return (<AbsoluteFill>
    <Wire a={E} b={M} draw={k(T.chega + 0.6, 0.5)} sigs={[sig(T.pede, BLUE), ...retry.map((r) => sig(r, BLUE)), sig(T.zero - 0.6, BLUE), sig(T.mil - 0.6, BLUE), sig(T.final + 0.6, BLUE), sig(T.planoErr - 1, BLUE), sig(T.limite - 0.6, BLUE), sig(T.livre - 0.5, BLUE)]} />
    <Wire a={M} b={S} draw={k(T.claro - 0.5, 0.5)} sigs={[sig(T.claro - 0.4, D.sand), ...retry.map((r) => sig(r + 0.6, D.sand)), sig(T.zero - 0.1, RED), sig(T.mil - 0.1, D.sand), sig(T.formato, D.sand), sig(T.planoErr - 0.5, D.sand), sig(T.limite - 0.1, RED), sig(T.preencha - 0.4, D.sand)]} />
    <CW a={S} b={P} draw={k(T.sistema + 0.2, 0.4)} sigs={[sig(T.quebra - 0.5, RED), ...retry.map((r) => sig(r + 1.0, D.sand)), sig(T.zero + 0.3, RED), sig(T.mil + 0.3, D.sand), sig(T.strict, BLUE), sig(T.valide - 0.4, D.sand)]} />
    <CW a={M} b={keyRow} draw={keysOn > 0.98 ? 1 : 0} sigs={[sig(T.qualquer, BLUE), sig(T.cada, BLUE), sig(T.aspas - 0.4, BLUE), sig(T.depPlano + 0.3, BLUE)]} />

    <Box s={E} name="email">{eS > 0.98 && <><Ic I={Mail} /><Roll size={LS} steps={eSteps} /></>}</Box>
    <Box s={M} name="modelo">{mS > 0.98 && <><LogoSvg n="claude" s={40} /><Roll size={LS} steps={mSteps} /></>}</Box>
    <Box s={S} name="saida">{k(T.claro - 0.3, 0.5) > 0.98 && <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
      <div style={{display: 'flex', alignItems: 'center', gap: 18, height: 64}}><Ic I={Braces} /><Roll size={LS} steps={sHead} /></div>
      {fields.map((f, i) => fH[i] > 1 && form > 0.5 && <div key={i} style={{height: fH[i], overflow: 'hidden', display: 'flex', alignItems: 'center'}}>
        {fH[i] > 44 && <Roll size={26} steps={f.s} color={i === 3 && env(t, T.planoErr, T.c2) > 0.01 ? RED : G.g1} />}</div>)}
    </div>}</Box>
    <Box s={P} name="sistema">{k(T.sistema - 0.2, 0.5) > 0.98 && <><Ic I={Code2} /><Roll size={LS} steps={pSteps} /></>}</Box>
    {keys.map((kk, i) => <Box key={i} s={kk.o} dim={kk.dim} name={`k${i}`}>{keysOn > 0.98 && <Roll size={28} steps={keyS[i]} />}</Box>)}

    <div style={{position: 'absolute', left: 0, width: W, top: 96, textAlign: 'center', opacity: Math.max(k(T.teclado, 0.3) * (1 - k(T.api - 0.3, 0.3)), k(T.c1 - 0.1, 0.3))}}>
      <Roll size={52} steps={[[T.teclado, 'Só as teclas permitidas'], [T.c1 - 0.1, '1. Formato válido, conteúdo errado'], [T.c2, '2. Olhe o motivo da parada'], [T.c3, '3. Schema simples'],
        [T.raciocinio, 'Pense antes, preencha depois'], [T.fin, 'O formato vem garantido. O conteúdo, você valida.']]} colorAt={[T.fin, D.sand]} />
    </div>
    <Reveal at={T.so} dur={2.0} term="Structured output" def="um formulário que o modelo preenche" />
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

export const SCENES: Scene[] = [{from: 0, to: END, C: Main, cues: [...revealCues(T.so)] as Cue[]}];
export const DUR = END;
export const Stage = makeStage('current.mp3', SCENES);
export const Poster = makePoster('AULA', 'Structured output', 'Um formulário, não uma carta');
