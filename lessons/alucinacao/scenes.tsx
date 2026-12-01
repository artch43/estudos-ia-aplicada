/**
 * Alucinação — provável não é verdadeiro (Kokoro pm_alex, ~3:15). Cena contínua:
 *   Pergunta (cliente) → Bot → Resposta "sim, reembolso" (falsa) × Política [2]
 *   Painel da Prova: acerto +1, erro 0, branco 0 → chutar 0,25 × não sei 0 → erro −1 → teste real → dois tipos → técnicas
 *   Correções: a Política liga no Bot · Pix → "não está na política" · resposta citada [2]
 */
import React from 'react';
import {AbsoluteFill} from 'remotion';
import {ClipboardList, FileText, MessageSquare, UserRound} from 'lucide-react';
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
  cliente: at('Um cliente pergunta'), posso: at('posso cancelar'), responde: at('o bot responde'), sim: at('sim, você receberá'), soa: at('Soa como'),
  pol: at('Mas a política'), contrario: at('o contrário'), anuais: at('planos anuais não têm reembolso depois'), caro: at('torna o erro caro'),
  nome: at('alucinação.'), afirma: at('afirma, com segurança'), porque: at('Por que isso acontece'), treino: at('Primeiro, o treino'), provavel: at('texto provável'),
  naoVerd: at('não é verdadeiro'), padroes: at('Padrões, como'), raro: at('um fato raro'), cara: at('cara de resposta'), prova: at('Segundo, a prova'),
  acertos: at('conta acertos'), errar: at('Errar e deixar'), branco: at('em branco'), conta: at('Faça a conta'), vinte5: at('vinte e cinco por cento de chance'),
  naoSei0: at('Dizer não sei'), compensa: at('chutar sempre compensa'), aprendeChutar: at('aprende a chutar'), mude: at('Agora mude a regra'), tira: at('tira um ponto'),
  cinquenta: at('passar de cinquenta'), punam: at('punam o erro'), real: at('Veja num teste real'), antigo: at('Um modelo mais antigo'), acerta24: at('acerta vinte e quatro'),
  erra75: at('erra setenta'), novo: at('Um modelo mais novo'), abstem: at('se abstém'), acerta22: at('acerta vinte e dois'), erra26: at('erra só vinte'),
  pior: at('escolhe o pior'), meca: at('Meça acerto'), tipos: at('os dois tipos'), mundo: at('Contra o mundo'), lei: at('uma lei que não existe'),
  contexto: at('Contra o contexto'), bot2: at('Como o bot do reembolso'), controla: at('mais controla'), volte: at('Então volte ao bot'),
  f1: at('Um: dê a fonte'), coloque: at('Coloque os trechos'), soEles: at('usar só eles'), f2: at('Dois: permita'), naoEnc: at('diga que não encontrou'),
  pix: at('Vocês aceitam Pix'), naoEsta: at('Não está na política'), honesta: at('saída honesta'), f3: at('Três: exija'), assim: at('A resposta vem assim'),
  trecho2: at('trecho dois'), provaJunto: at('A prova vem junto'), confere: at('confere em segundos'), extras: at('Duas técnicas extras'), copie: at('copie os trechos'),
  rode: at('rode o mesmo pedido'), divergem: at('respostas divergem'), antes: at('o erro está antes'), busca: at('a busca trouxe'), separado: at('meça separado'),
  achou: at('a busca achou'), usou: at('o modelo usou'), reduzem: at('Essas técnicas reduzem'), valide: at('valide com código'), teste: at('E teste com perguntas'),
  fin: at('Resumindo'),
};

const ICON = 32, PAD = 34, LS = 30;
const Ic: React.FC<{I: React.FC<any>}> = ({I}) => <I size={ICON} color={G.g1} strokeWidth={1.6} style={{flexShrink: 0}} />;

const Main = () => {
  useFontsReady();
  const t = useT(); const k = useK();
  const rw = (steps: [number, string][], size = LS) => {
    let j = 0; for (let i = 0; i < steps.length; i++) if (t >= steps[i][0] - 0.4) j = i;
    const e = (x: string) => measure(x, size, 600);
    const [tj, cur] = steps[j]; if (j === 0) return e(cur);
    const prev = steps[j - 1][1], big = Math.max(e(prev), e(cur));
    return t < tj ? mix(e(prev), big, k(tj - 0.4, 0.4)) : mix(big, e(cur), k(tj + 0.4 + cur.length * 0.03, 0.4));
  };
  const bw = (steps: [number, string][], icon = ICON) => 2 * PAD + icon + 18 + rw(steps);
  const grow = (o: Obj, s: number): Obj => ({...o, w: o.w * Math.max(s, 0.001), h: o.h * Math.max(s, 0.001), o: s > 0.02 ? (o.o ?? 1) : 0});
  void kf;

  /* ── pergunta, bot, resposta ── */
  const qSteps: [number, string][] = [[0, 'Anual, após 30 dias: reembolso?'], [T.pix, 'Vocês aceitam Pix?'], [T.f3, 'Anual, após 30 dias: reembolso?']];
  const qS = k(T.cliente, 0.5);
  const Q = grow({x: 960, y: 200, w: bw(qSteps), h: 100, hot: Math.max(env(t, T.posso, T.posso + 1.4), env(t, T.pix, T.pix + 1.4)), hc: BLUE}, qS);
  const bSteps: [number, string][] = [[0, 'Bot de suporte']];
  const bRed = env(t, T.sim, T.contrario + 0.5);
  const Bt = grow({x: 960, y: 430, w: 2 * PAD + 40 + 18 + measure('Bot de suporte', LS, 600), h: 100, hot: Math.max(bRed, env(t, T.provavel, T.naoVerd + 1.2), env(t, T.cara, T.cara + 1.2)), hc: bRed > 0.01 ? RED : D.sand}, k(T.cliente + 0.4, 0.5));
  const rSteps: [number, string][] = [[0, 'Sim, reembolso proporcional'], [T.provavel, 'Texto provável'], [T.naoVerd, 'Provável, não verdadeiro'], [T.cara, 'Cara de resposta'],
    [T.naoEsta, 'Não está na política'], [T.assim, 'Não, após 7 dias [2]']];
  const rS = k(T.sim - 0.3, 0.5);
  const rRed = Math.max(env(t, T.contrario, T.nome), env(t, T.naoVerd, T.cara + 1.0));
  const rOk = Math.max(env(t, T.naoEsta, T.f3), env(t, T.trecho2 - 0.4, T.extras));
  const R = grow({x: 960, y: 660, w: bw(rSteps), h: 100, hot: Math.max(rRed, rOk, env(t, T.sim, T.soa + 0.4)), hc: rRed > 0.01 ? RED : rOk > 0.01 ? GREEN : D.sand}, rS);

  /* ── política ── */
  const polS = k(T.pol - 0.2, 0.5);
  const polRows = ['[1] Reembolso em até 7 dias', '[2] Anual: sem reembolso após 7 dias'];
  const polW = 2 * 30 + Math.max(...polRows.map((r) => measure(r, 24, 500)));
  const pHot = Math.max(env(t, T.anuais, T.caro + 0.6), env(t, T.contexto, T.controla + 1.6), env(t, T.coloque, T.soEles + 1), env(t, T.trecho2, T.provaJunto + 1.2));
  const Pol = grow({x: 1520, y: 430, w: polW, h: 190, hot: pHot, hc: t > T.trecho2 - 0.3 ? GREEN : t > T.contexto - 0.3 && t < T.volte ? RED : t < T.nome ? RED : BLUE}, polS);
  const row2 = Math.max(env(t, T.anuais, T.caro + 0.6), env(t, T.trecho2, T.provaJunto + 1.2));

  /* ── painel da prova (vira teste real, tipos e técnicas) ── */
  const pnS = k(T.prova - 0.2, 0.5);
  const head: [number, string][] = [[0, 'Prova'], [T.real, 'Teste real'], [T.tipos, 'Dois tipos'], [T.extras, 'Técnicas'], [T.separado, 'Meça separado']];
  const rowsS: [number, string][][] = [
    [[0, 'Acerto · +1'], [T.acerta24, 'Antigo · acerta 24%'], [T.mundo, 'Contra o mundo'], [T.copie, 'Copie trechos literais'], [T.achou, 'A busca achou o trecho?']],
    [[0, 'Erro · 0'], [T.tira, 'Erro · −1'], [T.erra75, 'Antigo · erra 75%'], [T.contexto, 'Contra o contexto'], [T.rode, 'Rode várias vezes'], [T.usou, 'O modelo usou o trecho?']],
    [[0, 'Branco · 0'], [T.acerta22, 'Novo · acerta 22%']],
    [[0, 'Chutar · 0,25'], [T.naoSei0, 'Não sei · 0'], [T.cinquenta, 'Chutar só se > 50%'], [T.erra26, 'Novo · erra 26%']],
  ];
  const rowBorn = [T.acertos, T.errar, T.branco, T.vinte5];
  const rowGone = [0, 0, T.tipos, T.tipos];
  const rowH = rowsS.map((_, i) => 58 * k(rowBorn[i], 0.4) * (rowGone[i] ? 1 - k(rowGone[i], 0.5) : 1));
  const PW = 560;
  const Pn = grow({x: 430, y: 430, w: PW, h: 84 + rowH.reduce((s, h) => s + h, 0),
    hot: Math.max(env(t, T.compensa, T.aprendeChutar + 1.0), env(t, T.cinquenta, T.punam + 1.2), env(t, T.pior, T.meca + 1.6)), hc: t > T.pior - 0.3 ? D.sand : RED}, pnS);
  const rowHot = (i: number) => Math.max(i === 3 ? env(t, T.vinte5 + 0.4, T.naoSei0) : 0, i === 1 ? env(t, T.tira, T.cinquenta) : 0, i === 1 ? env(t, T.erra75, T.novo) : 0,
    i === 3 ? env(t, T.erra26, T.pior) : 0, i === 1 ? env(t, T.contexto, T.controla + 1.6) : 0, i === 0 ? env(t, T.mundo, T.contexto) : 0,
    i === 0 ? env(t, T.copie, T.rode) : 0, i === 1 ? env(t, T.rode, T.antes) : 0, i === 0 ? env(t, T.achou, T.usou) : 0, i === 1 ? env(t, T.usou, T.reduzem) : 0);

  const bg = (from: number, to: number, step = 2.4, c = BLUE): Sig[] => { const r: Sig[] = []; for (let x = from; x < to; x += step) r.push(sig(x, c)); return r; };
  return (<AbsoluteFill>
    <CW a={Q} b={Bt} draw={k(T.cliente + 0.6, 0.4)} sigs={[sig(T.posso + 0.5, BLUE), sig(T.pix + 0.6, BLUE), sig(T.f3 + 0.4, BLUE), ...bg(T.real, T.tipos, 3)]} />
    <CW a={Bt} b={R} draw={k(T.sim - 0.4, 0.4)} sigs={[sig(T.sim - 0.2, D.sand), sig(T.provavel - 0.3, D.sand), sig(T.cara - 0.3, D.sand), sig(T.naoEsta - 0.4, D.sand), sig(T.assim - 0.2, D.sand), ...bg(T.real + 1.2, T.tipos, 3, D.sand)]} />
    <Wire a={Bt} b={Pol} draw={k(T.coloque, 0.5)} sigs={[sig(T.coloque + 0.5, BLUE, true), sig(T.soEles, BLUE, true), sig(T.naoEnc, BLUE, true), sig(T.trecho2 - 0.6, BLUE, true), ...bg(T.extras, T.fin, 2.6)]} />

    <Box s={Q} name="pergunta">{qS > 0.98 && <><Ic I={UserRound} /><Roll size={LS} steps={qSteps} /></>}</Box>
    <Box s={Bt} name="bot">{k(T.cliente + 0.4, 0.5) > 0.98 && <><LogoSvg n="claude" s={40} /><Roll size={LS} steps={bSteps} /></>}</Box>
    <Box s={R} name="resposta">{rS > 0.98 && <><Ic I={MessageSquare} /><Roll size={LS} steps={rSteps} /></>}</Box>
    <Box s={Pol} name="politica">{polS > 0.98 && <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14}}>
      <div style={{display: 'flex', alignItems: 'center', gap: 14}}><FileText size={30} color={G.g1} strokeWidth={1.6} /><Roll size={28} steps={[[0, 'Política']]} /></div>
      {polRows.map((r, i) => <div key={i} style={{fontSize: 24, fontWeight: 500, color: i === 1 && row2 > 0.01 ? `color-mix(in srgb, ${t > T.trecho2 - 0.3 ? GREEN : RED} ${Math.round(100 * row2)}%, ${G.g1})` : G.g2, whiteSpace: 'nowrap'}}>{r}</div>)}
    </div>}</Box>
    <Box s={Pn} name="painel">{pnS > 0.98 && <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
      <div style={{display: 'flex', alignItems: 'center', gap: 14, height: 60}}><ClipboardList size={30} color={G.g1} strokeWidth={1.6} /><Roll size={28} steps={head} /></div>
      {rowsS.map((s, i) => rowH[i] > 1 && <div key={i} style={{height: rowH[i], overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center', width: PW - 40,
        borderRadius: 4, background: `color-mix(in srgb, ${D.sand} ${Math.round(16 * rowHot(i))}%, transparent)`}}>{rowH[i] > 50 && <Roll size={26} steps={s} color={G.g1} />}</div>)}
    </div>}</Box>

    <div style={{position: 'absolute', left: 0, width: W, top: 880, textAlign: 'center',
      opacity: Math.max(k(T.f1 - 0.1, 0.3) * (1 - k(T.extras - 0.3, 0.3)), k(T.reduzem, 0.3))}}>
      <Roll size={52} steps={[[T.f1 - 0.1, '1. Dê a fonte'], [T.f2, '2. Permita o "não sei"'], [T.f3, '3. Exija a citação'], [T.reduzem, 'Reduz, mas não elimina'],
        [T.fin, 'Fonte, "não sei" e citação.']]} colorAt={[T.fin, D.sand]} />
    </div>
    <Reveal at={T.nome} dur={2.0} term="Alucinação" def="afirmar com segurança algo falso" />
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

export const SCENES: Scene[] = [{from: 0, to: END, C: Main, cues: [...revealCues(T.nome)] as Cue[]}];
export const DUR = END;
export const Stage = makeStage('current.mp3', SCENES);
export const Poster = makePoster('AULA', 'Alucinação', 'Provável não é verdadeiro');
