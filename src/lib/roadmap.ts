import GithubSlugger from 'github-slugger';
import { urlDeId } from './links';

export type Dados = {
  titulo: string;
  etapa: string;
  ordem: number;
  resumo: string;
  tempo_leitura?: string;
  atualizado_em?: string;
};
export type Entrada = { id: string; data: Dados; body: string };
export type Etapa = {
  pasta: string;
  numero: string;
  nome: string;
  visaoGeral: Entrada;
  topicos: Entrada[];
  projeto: { titulo: string; ancora: string } | null;
};

const pastaDe = (id: string) => id.split('/')[0];
const ehVisaoGeral = (id: string) => id.endsWith('/00-visao-geral');

export function extrairProjeto(body: string): { titulo: string; ancora: string } | null {
  let cerca: string | null = null;
  for (const linha of body.split('\n')) {
    const f = linha.match(/^ {0,3}(`{3,}|~{3,})/);
    if (f) {
      if (cerca === null) cerca = f[1];
      else if (f[1][0] === cerca[0] && f[1].length >= cerca.length) cerca = null;
      continue;
    }
    if (cerca !== null) continue;
    const m = linha.match(/^## +(Projeto prático: *(.+?))\s*#*\s*$/i);
    if (m) return { titulo: m[2], ancora: new GithubSlugger().slug(m[1]) };
  }
  return null;
}

export function montarEtapas(entradas: Entrada[]): Etapa[] {
  const pastas = [...new Set(entradas.map((e) => pastaDe(e.id)))].sort();
  return pastas.map((pasta) => {
    const doGrupo = entradas.filter((e) => pastaDe(e.id) === pasta);
    const visaoGeral = doGrupo.find((e) => ehVisaoGeral(e.id));
    if (!visaoGeral) throw new Error(`Etapa ${pasta} sem 00-visao-geral.md`);
    const [numero, ...resto] = visaoGeral.data.etapa.split('·').map((s) => s.trim());
    return {
      pasta,
      numero,
      nome: resto.join(' · '),
      visaoGeral,
      topicos: doGrupo.filter((e) => !ehVisaoGeral(e.id)).sort((a, b) => a.data.ordem - b.data.ordem),
      projeto: extrairProjeto(visaoGeral.body),
    };
  });
}

export function vizinhos(etapas: Etapa[], id: string): { anterior: Entrada | null; proximo: Entrada | null } {
  const lista = etapas.flatMap((e) => e.topicos);
  const i = lista.findIndex((t) => t.id === id);
  if (i === -1) return { anterior: null, proximo: null };
  return { anterior: lista[i - 1] ?? null, proximo: lista[i + 1] ?? null };
}

export function urlDe(e: Entrada, base: string): string {
  return urlDeId(e.id, base);
}
