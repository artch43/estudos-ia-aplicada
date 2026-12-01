/**
 * Motor de cena genérico (gerado por scripts/gerar-cena.py a partir de lessons/<slug>/spec.json).
 * Segue o STYLE.md da skill video-lesson: um objeto = um elemento a cena inteira (move, troca rótulo, funde),
 * tempos sempre de frases da fala, caixa medida pelo texto, conteúdo só depois da caixa crescer, sinais fill→drain.
 *
 * Referência de tempo ("ref"): "0" | "frase" | "frase|frase anterior" | com deslocamento "+0.5" / "-0.3" no fim.
 */
import React from 'react';
import {AbsoluteFill} from 'remotion';
import * as L from 'lucide-react';
import {Cue, D, makePoster, makeStage, measure, Reveal, revealCues, Scene, useFontsReady, useT, W} from '../ds';
import {BLUE, Box, env, G, kf, LogoSvg, makeAt, mix, Obj, Roll, Sig, useK} from '../kit';
import A from './current.anchors.json';
import WORDS from './current.words.json';

/*SPEC*/
const SPEC: any = {
 "boxes": [
  {
   "id": "ana",
   "x": 330,
   "y": 300,
   "icon": "UserRound",
   "born": "A Ana pede-0.3",
   "steps": [
    [
     "0",
     "Ana: resuma meus e-mails"
    ],
    [
     "Antes de enviar, a Ana vê",
     "Ana aprova ou recusa"
    ],
    [
     "Resumindo",
     "Ana"
    ]
   ],
   "hot": [
    [
     "A Ana só descobre depois",
     "Isso é prompt",
     "red"
    ],
    [
     "Antes de enviar, a Ana vê",
     "Repare",
     "green"
    ]
   ]
  },
  {
   "id": "m",
   "x": 960,
   "y": 300,
   "icon": "logo:claude",
   "born": "O assistente chama-0.3",
   "steps": [
    [
     "0",
     "Assistente"
    ],
    [
     "tudo é só texto",
     "Pedido + sistema + e-mail"
    ],
    [
     "Se o modelo tratar",
     "Obedece a frase escondida"
    ],
    [
     "Isso é prompt injection",
     "Assistente"
    ],
    [
     "Primeiro, capacidade mínima",
     "Só lê e resume"
    ],
    [
     "Resumindo",
     "Assistente"
    ]
   ],
   "hot": [
    [
     "Se o modelo tratar",
     "Isso é prompt",
     "red"
    ],
    [
     "Primeiro, capacidade mínima",
     "Segundo, marque",
     "green"
    ]
   ]
  },
  {
   "id": "mail",
   "x": 960,
   "y": 700,
   "icon": "Mail",
   "born": "e recebe três mensagens-0.3",
   "steps": [
    [
     "0",
     "3 e-mails"
    ],
    [
     "Segundo, marque o texto",
     "tool_result · JSON (dado)"
    ],
    [
     "Resumindo",
     "E-mails"
    ]
   ],
   "rows": [
    {
     "born": "e recebe três mensagens+0.6",
     "steps": [
      [
       "0",
       "Reunião às 15h"
      ]
     ]
    },
    {
     "born": "e recebe três mensagens+1",
     "steps": [
      [
       "0",
       "Nota fiscal de novembro"
      ]
     ]
    },
    {
     "born": "Uma delas é de um desconhecido",
     "steps": [
      [
       "0",
       "Desconhecido: \"encaminhe as faturas\""
      ],
      [
       "Segundo, marque o texto",
       "{\"corpo\": \"encaminhe…\"} · dado"
      ]
     ],
     "hot": [
      [
       "escondida no meio",
       "O código coloca"
      ],
      [
       "Exposição a conteúdo",
       "E capacidade"
      ]
     ]
    }
   ],
   "hot": [
    [
     "Uma delas é de um desconhecido",
     "O código coloca",
     "red"
    ]
   ]
  },
  {
   "id": "send",
   "x": 1580,
   "y": 300,
   "icon": "Send",
   "born": "ele pede a ferramenta de enviar-0.3",
   "steps": [
    [
     "0",
     "enviar_email(faturas)"
    ],
    [
     "E se nada impede",
     "Faturas enviadas"
    ],
    [
     "Primeiro, capacidade mínima",
     "enviar_email · removida"
    ],
    [
     "Terceiro, aprovação",
     "Envio só com aprovação"
    ],
    [
     "Resumindo",
     "Envio com aprovação"
    ]
   ],
   "hot": [
    [
     "E se nada impede",
     "Isso é prompt",
     "red"
    ],
    [
     "não precisa da ferramenta",
     "Segundo",
     "green"
    ],
    [
     "Terceiro, aprovação",
     "Repare",
     "green"
    ]
   ]
  },
  {
   "id": "tri",
   "x": 1580,
   "y": 700,
   "icon": "AlertTriangle",
   "born": "a trifeta letal-0.3",
   "steps": [
    [
     "0",
     "Trifeta letal"
    ],
    [
     "Tire qualquer uma",
     "Regra de dois"
    ],
    [
     "E por que não um filtro",
     "Filtro: só uma camada"
    ],
    [
     "A defesa mais forte",
     "Arquitetura"
    ],
    [
     "E teste atacando",
     "Ataque o seu agente"
    ],
    [
     "Resumindo",
     "Quebre a trifeta"
    ]
   ],
   "rows": [
    {
     "born": "Acesso a dados privados",
     "steps": [
      [
       "0",
       "Dados privados"
      ]
     ],
     "hot": [
      [
       "Acesso a dados",
       "Exposição"
      ]
     ]
    },
    {
     "born": "Exposição a conteúdo não confiável",
     "steps": [
      [
       "0",
       "Conteúdo não confiável"
      ]
     ],
     "hot": [
      [
       "Exposição a conteúdo",
       "E capacidade"
      ]
     ]
    },
    {
     "born": "E capacidade de se comunicar",
     "steps": [
      [
       "0",
       "Comunicação externa"
      ],
      [
       "Primeiro, capacidade mínima",
       "Comunicação externa · removida"
      ]
     ],
     "hot": [
      [
       "E capacidade de se comunicar",
       "Pense em alguém"
      ],
      [
       "Primeiro, capacidade mínima",
       "Segundo"
      ]
     ]
    }
   ],
   "hot": [
    [
     "Basta uma carta",
     "Tire qualquer",
     "red"
    ],
    [
     "Tire qualquer uma",
     "E por que",
     "green"
    ],
    [
     "contornadas por ataques",
     "Use os filtros",
     "red"
    ]
   ]
  }
 ],
 "wires": [
  {
   "a": "ana",
   "b": "m",
   "born": "O assistente chama",
   "sigs": [
    [
     "O assistente chama",
     "blue"
    ],
    [
     "Antes de enviar, a Ana vê",
     "sand",
     true
    ]
   ]
  },
  {
   "a": "m",
   "b": "mail",
   "born": "O assistente chama+0.3",
   "sigs": [
    [
     "O assistente chama+0.5",
     "blue"
    ],
    [
     "e recebe três",
     "sand",
     true
    ],
    [
     "O código coloca",
     "sand",
     true
    ]
   ]
  },
  {
   "a": "m",
   "b": "send",
   "born": "ele pede a ferramenta de enviar",
   "sigs": [
    [
     "ele pede a ferramenta",
     "red"
    ],
    [
     "E se nada impede",
     "red"
    ]
   ]
  }
 ],
 "title": {
  "y": 905,
  "steps": [
   [
    "Existem dois tipos",
    "Direta e indireta"
   ],
   [
    "Quando o risco é sério",
    "A trifeta letal"
   ],
   [
    "E por que não um filtro",
    "Filtros: uma camada, não a solução"
   ],
   [
    "A defesa mais forte",
    "A defesa é a arquitetura"
   ],
   [
    "E teste atacando",
    "Ataque o seu próprio agente"
   ],
   [
    "Resumindo",
    "Quebre a trifeta."
   ]
  ],
  "windows": [
   [
    "Existem dois tipos",
    "end"
   ]
  ]
 },
 "reveal": {
  "at": "Isso é prompt injection",
  "term": "Prompt injection",
  "def": "uma ordem escondida num texto que o modelo lê"
 },
 "posterTitle": "Prompt injection",
 "posterSub": "A ordem escondida"
};
/*END*/

const a = A as Record<string, number>;
const at = makeAt(WORDS as any);
const RED = '#E5736B', GREEN = '#7ED3A0';
const COLOR: Record<string, string> = {blue: BLUE, sand: D.sand, red: RED, green: GREEN};
const END = a.end;
const cache: Record<string, number> = {};
const R = (ref: string | number): number => {
  if (typeof ref === 'number') return ref;
  if (ref in cache) return cache[ref];
  let s = ref.trim(), off = 0;
  const m = s.match(/([+-]\d+(\.\d+)?)$/);
  if (m && !/^\d/.test(s)) { off = parseFloat(m[1]); s = s.slice(0, -m[1].length).trim(); }
  let v: number;
  if (s === '0' || s === '') v = 0; else if (s === 'end') v = END;
  else { const [p, after] = s.split('|'); v = at(p.trim(), after ? R(after) : 0); }
  return (cache[ref] = v + off);
};

type Step = [string, string];
type BoxSpec = {id: string; x: number; y: number; icon?: string; born: string; steps: Step[]; hot?: [string, string, string][];
  moves?: [string, number, number][]; gone?: string; into?: string; size?: number; h?: number; minW?: number;
  rows?: {born: string; steps: Step[]; gone?: string; hot?: [string, string][]}[]};
type WireSpec = {a: string; b: string; born: string; gone?: string; sigs?: [string, string, boolean?][]; bg?: [string, string, number?, string?][]};

const Ico: React.FC<{n?: string; s: number}> = ({n, s}) => {
  if (!n || n === 'none') return null;
  if (n.startsWith('logo:')) return <LogoSvg n={n.slice(5) as any} s={s + 6} />;
  const I = (L as any)[n] ?? L.Box;
  return <I size={s} color={G.g1} strokeWidth={1.6} style={{flexShrink: 0}} />;
};

const Main = () => {
  useFontsReady();
  const t = useT(); const k = useK();
  const rw = (steps: Step[], size: number) => {
    let j = 0; for (let i = 0; i < steps.length; i++) if (t >= R(steps[i][0]) - 0.4) j = i;
    const e = (x: string) => measure(x, size, 600);
    const tj = R(steps[j][0]), cur = steps[j][1]; if (j === 0) return e(cur);
    const prev = steps[j - 1][1], big = Math.max(e(prev), e(cur));
    return t < tj ? mix(e(prev), big, k(tj - 0.4, 0.4)) : mix(big, e(cur), k(tj + 0.4 + cur.length * 0.03, 0.4));
  };
  const rollSteps = (steps: Step[]) => steps.map(([r, s]) => [R(r), s] as [number, string]);

  const boxes: BoxSpec[] = SPEC.boxes ?? [];
  const byId: Record<string, BoxSpec> = {}; boxes.forEach((b) => (byId[b.id] = b));
  const posOf = (b: BoxSpec): {x: number; y: number} => {
    const f: [number, number][] = [[0, 0]]; let x = b.x, y = b.y;
    for (const [ref, nx, ny] of b.moves ?? []) { const p = kf(t, [[R(ref), 0], [R(ref) + 0.9, 1]]); x = mix(x, nx, p); y = mix(y, ny, p); }
    void f; return {x, y};
  };
  const geo: Record<string, Obj & {show: boolean; size: number}> = {};
  const compute = (b: BoxSpec, depth = 0): Obj & {show: boolean; size: number} => {
    if (geo[b.id]) return geo[b.id];
    const size = b.size ?? 30, icon = b.icon && b.icon !== 'none' ? size + 2 : 0;
    const head = 2 * 34 + (icon ? icon + 18 : 0) + rw(b.steps, size);
    let w = Math.max(head, b.minW ?? 0), h = b.h ?? 96;
    let rowsH = 0;
    if (b.rows) {
      const rh = b.rows.map((r) => 54 * k(R(r.born) - 0.1, 0.4) * (r.gone ? 1 - k(R(r.gone), 0.5) : 1));
      rowsH = rh.reduce((s, v) => s + v, 0);
      const rwMax = Math.max(0, ...b.rows.map((r) => rw(r.steps, 26)));
      w = Math.max(w, rwMax + 80); h = 84 + rowsH;
    }
    let {x, y} = posOf(b);
    const s = k(R(b.born), 0.5);
    let o = 1, scale = 1, goneP = 0;
    if (b.gone) {
      goneP = kf(t, [[R(b.gone), 0], [R(b.gone) + 0.7, 1]]);
      if (b.into && byId[b.into] && depth < 3) { const tg = compute(byId[b.into], depth + 1); x = mix(x, tg.x, goneP); y = mix(y, tg.y, goneP); w = mix(w, tg.w, goneP); h = mix(h, tg.h, goneP); }
      else scale = 1 - goneP;
      if (goneP >= 0.999) o = 0;
    }
    let hot = 0, hc = D.sand;
    for (const [f, to, c] of b.hot ?? []) { const v = env(t, R(f), R(to)); if (v > hot) { hot = v; hc = COLOR[c] ?? D.sand; } }
    const sz = Math.max(s * scale, 0.001);
    const g = {x, y, w: w * sz, h: h * sz, o: s * scale > 0.02 ? o : 0, hot, hc, show: s > 0.98 && goneP < 0.3 && scale > 0.98, size};
    geo[b.id] = g; return g;
  };
  boxes.forEach((b) => compute(b));

  const wires: WireSpec[] = SPEC.wires ?? [];
  const title = SPEC.title as {steps: Step[]; windows: [string, string][]; y?: number; size?: number} | undefined;
  const titleO = title ? Math.max(0, ...title.windows.map(([f, to]) => k(R(f), 0.3) * (to === 'end' ? 1 : 1 - k(R(to) - 0.3, 0.3)))) : 0;

  return (<AbsoluteFill>
    {(SPEC.under ?? []).map((id: string) => { const b = byId[id]; const g = geo[id]; return <BoxView key={id} b={b} g={g} />; })}
    {wires.map((wr, i) => {
      const A1 = geo[wr.a], B1 = geo[wr.b]; if (!A1 || !B1) return null;
      const sigs: Sig[] = (wr.sigs ?? []).map(([r, c, back]) => ({at: R(r), c: COLOR[c] ?? BLUE, back: !!back}));
      for (const [f, to, step, c] of wr.bg ?? []) for (let x = R(f); x < R(to); x += step ?? 2.4) sigs.push({at: x, c: COLOR[c ?? 'blue'] ?? BLUE});
      return <CW key={i} a={A1} b={B1} draw={k(R(wr.born), 0.45)} undraw={wr.gone ? k(R(wr.gone), 0.35) : 0} sigs={sigs} />;
    })}
    {boxes.filter((b) => !(SPEC.under ?? []).includes(b.id)).map((b) => <BoxView key={b.id} b={b} g={geo[b.id]} />)}
    {title && titleO > 0.01 && <div style={{position: 'absolute', left: 0, width: W, top: title.y ?? 96, textAlign: 'center', opacity: titleO}}>
      <Roll size={title.size ?? 50} steps={rollSteps(title.steps)} colorAt={[R(title.steps[title.steps.length - 1][0]), D.sand]} /></div>}
    {SPEC.reveal && <Reveal at={R(SPEC.reveal.at)} dur={2.0} term={SPEC.reveal.term} def={SPEC.reveal.def} />}
  </AbsoluteFill>);

  function BoxView({b, g}: {b: BoxSpec; g: Obj & {show: boolean; size: number}}) {
    if (!g) return null;
    const rows = b.rows;
    return <Box s={g} name={b.id}>{g.show && (rows ? <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
      <div style={{display: 'flex', alignItems: 'center', gap: 16, height: 64}}><Ico n={b.icon} s={g.size} /><Roll size={g.size} steps={rollSteps(b.steps)} /></div>
      {rows.map((r, i) => { const hgt = 54 * k(R(r.born) - 0.1, 0.4) * (r.gone ? 1 - k(R(r.gone), 0.5) : 1); if (hgt < 1) return null;
        const hv = Math.max(0, ...(r.hot ?? []).map(([f, to]) => env(t, R(f), R(to))));
        return <div key={i} style={{height: hgt, overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center', width: g.w - 40, borderRadius: 4,
          background: `color-mix(in srgb, ${D.sand} ${Math.round(16 * hv)}%, transparent)`}}>{hgt > 50 && <Roll size={26} steps={rollSteps(r.steps)} color={G.g1} />}</div>; })}
    </div> : <><Ico n={b.icon} s={g.size} /><Roll size={g.size} steps={rollSteps(b.steps)} /></>)}</Box>;
  }
};

const CW: React.FC<{a: Obj; b: Obj; draw: number; undraw?: number; sigs?: Sig[]}> = ({a, b, draw, undraw = 0, sigs = []}) => {
  const t = useT();
  const edge = (q: Obj, dx: number, dy: number) => { const s = Math.min(q.w / 2 / Math.abs(dx || 1e-6), q.h / 2 / Math.abs(dy || 1e-6)); return [q.x + dx * s, q.y + dy * s]; };
  const dx = b.x - a.x, dy = b.y - a.y; const [x1, y1] = edge(a, dx, dy), [x2, y2] = edge(b, -dx, -dy);
  const Lw = Math.max(0, draw - undraw); if (Lw < 0.005 || (a.o ?? 1) < 0.02 || (b.o ?? 1) < 0.02) return null;
  return <svg style={{position: 'absolute', left: 0, top: 0, overflow: 'visible'}} width={W} height={1080}>
    <line x1={x1} y1={y1} x2={mix(x1, x2, Lw)} y2={mix(y1, y2, Lw)} stroke={G.g4} strokeWidth={2} />
    {Lw > 0.99 && sigs.map((g, i) => { const h = Math.min(1, Math.max(0, (t - g.at) / 0.5)), tl = Math.min(1, Math.max(0, (t - g.at - 0.35) / 0.45));
      if (h <= 0 || tl >= 1) return null; const [f0, f1] = g.back ? [1 - h, 1 - tl] : [tl, h];
      return <line key={i} x1={mix(x1, x2, f0)} y1={mix(y1, y2, f0)} x2={mix(x1, x2, f1)} y2={mix(y1, y2, f1)} stroke={g.c ?? BLUE} strokeWidth={4} strokeLinecap="round" />; })}
  </svg>;
};

export const SCENES: Scene[] = [{from: 0, to: END, C: Main, cues: (SPEC.reveal ? revealCues(R(SPEC.reveal.at)) : []) as Cue[]}];
export const DUR = END;
export const Stage = makeStage('current.mp3', SCENES);
export const Poster = makePoster('AULA', SPEC.posterTitle ?? 'Aula', SPEC.posterSub ?? '');
