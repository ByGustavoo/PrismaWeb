import type { CSSProperties } from 'react';
import type { MesSimulacaoResponseDTO } from '@/types';
import { formatarMoeda } from '@/utils/formatacao';
import { juntarClasses } from '@/utils/juntarClasses';
import { lugarDoRotulo } from './lugarDoRotulo';
import type { Caixa } from './lugarDoRotulo';
import styles from './MarcasDoGrafico.module.css';

export const classeDaSerie = {
  saldoSemCompra: 'serie-sem-compra',
  saldoAVista: 'serie-a-vista',
  saldoParcelado: 'serie-parcelado',
} as const;

type ChaveDeSaldo = 'saldoSemCompra' | 'saldoAVista' | 'saldoParcelado';

export interface SerieDoGrafico {
  chave: ChaveDeSaldo;
  nome: string;
  cor: string;
  discreta?: boolean;
  maisApertado?: { mes: string; saldo: number };
}

interface EixoDoRecharts {
  scale: (valor: string | number) => number;
}

interface MarcasDoGraficoProps {
  series: SerieDoGrafico[];
  meses: MesSimulacaoResponseDTO[];
  superficie: string;
  mostrarNomes: boolean;
  minimo: { saldo: number; cor: string } | null;
  atrasoMs: number;
  xAxisMap?: Record<string, EixoDoRecharts>;
  yAxisMap?: Record<string, EixoDoRecharts>;
  offset?: { top?: number; left?: number; width?: number; height?: number };
}

interface Posicao {
  serie: SerieDoGrafico;
  x: number;
  y: number;
}

interface ValorMarcado {
  serie: SerieDoGrafico;
  saldo: number;
  texto: string;
  x: number;
  y: number;
  desvio: number;
  linhaDeBase: number;
  ancora: 'start' | 'middle' | 'end';
}

const ALTURA_DO_NOME = 18;
const DISTANCIA_DO_VALOR = 18;
const DISTANCIA_ABAIXO = 28;
const RAIO_DO_PONTO = 9;
const ALTURA_DO_VALOR = 16;
const LARGURA_POR_LETRA_DO_VALOR = 8;
const ALTURA_DO_MINIMO = 13;
const LARGURA_POR_LETRA_DO_MINIMO = 6;
const DISTANCIA_DO_MINIMO = 5;

function ancoraDoValor(mes: string, meses: MesSimulacaoResponseDTO[]): { ancora: 'start' | 'middle' | 'end'; desvio: number } {
  if (mes === meses[meses.length - 1]?.mes) return { ancora: 'end', desvio: 8 };
  if (mes === meses[0]?.mes) return { ancora: 'start', desvio: -8 };
  return { ancora: 'middle', desvio: 0 };
}

function caixaDoValor({ x, desvio, ancora, linhaDeBase, texto }: ValorMarcado): Caixa {
  const largura = texto.length * LARGURA_POR_LETRA_DO_VALOR;
  const recuo = { start: 0, middle: largura / 2, end: largura }[ancora];
  return { x: x + desvio - recuo, y: linhaDeBase - ALTURA_DO_VALOR + 3, largura, altura: ALTURA_DO_VALOR };
}

function caixaDoPonto({ x, y }: ValorMarcado): Caixa {
  return { x: x - RAIO_DO_PONTO, y: y - RAIO_DO_PONTO, largura: RAIO_DO_PONTO * 2, altura: RAIO_DO_PONTO * 2 };
}

function lugaresDoMinimo(texto: string, y: number, area: Caixa): Caixa[] {
  const largura = texto.length * LARGURA_POR_LETRA_DO_MINIMO;
  const lados = [area.x + area.largura - largura, area.x, area.x + (area.largura - largura) / 2];

  return lados
    .flatMap((x) => [
      { x, y: y + DISTANCIA_DO_MINIMO, largura, altura: ALTURA_DO_MINIMO },
      { x, y: y - DISTANCIA_DO_MINIMO - ALTURA_DO_MINIMO, largura, altura: ALTURA_DO_MINIMO },
    ])
    .filter((caixa) => caixa.y >= area.y && caixa.y + caixa.altura <= area.y + area.altura);
}

function afastarVizinhos(posicoes: Posicao[]): Posicao[] {
  return posicoes.reduce<Posicao[]>((prontas, posicao) => {
    const anterior = prontas[prontas.length - 1];
    const falta = anterior ? ALTURA_DO_NOME - (posicao.y - anterior.y) : 0;
    if (!anterior || falta <= 0) return [...prontas, posicao];

    return [...prontas.slice(0, -1), { ...anterior, y: anterior.y - falta / 2 }, { ...posicao, y: posicao.y + falta / 2 }];
  }, []);
}

function nomesSemSobrepor(posicoes: Posicao[]): Posicao[] {
  return afastarVizinhos(afastarVizinhos([...posicoes].sort((a, b) => a.y - b.y)));
}

export function MarcasDoGrafico({ series, meses, superficie, mostrarNomes, minimo, atrasoMs, xAxisMap, yAxisMap, offset }: MarcasDoGraficoProps) {
  const eixoX = Object.values(xAxisMap ?? {})[0];
  const eixoY = Object.values(yAxisMap ?? {})[0];
  const ultimo = meses[meses.length - 1];
  if (!eixoX || !eixoY || !ultimo) return null;

  const area = { x: offset?.left ?? 0, y: offset?.top ?? 0, largura: offset?.width ?? 0, altura: offset?.height ?? 0 };
  const base = area.y + area.altura;

  const nomes = nomesSemSobrepor(
    series.map((serie) => ({ serie, x: eixoX.scale(ultimo.mes), y: eixoY.scale(ultimo[serie.chave] ?? 0) })),
  );

  const apertados = series
    .flatMap((serie) => {
      const { maisApertado } = serie;
      return maisApertado
        ? [{ serie, mes: maisApertado.mes, saldo: maisApertado.saldo, x: eixoX.scale(maisApertado.mes), y: eixoY.scale(maisApertado.saldo) }]
        : [];
    })
    .sort((a, b) => a.y - b.y);

  const valores = apertados.map<ValorMarcado>(({ serie, mes, saldo, x, y }, indice) => {
    const embaixo = indice === apertados.length - 1 && y + DISTANCIA_ABAIXO < base;
    const linhaDeBase = embaixo ? y + DISTANCIA_ABAIXO : y - DISTANCIA_DO_VALOR;
    return { serie, saldo, texto: formatarMoeda(saldo), x, y, linhaDeBase, ...ancoraDoValor(mes, meses) };
  });

  const linhas = series.map((serie) => meses.map((mes) => ({ x: eixoX.scale(mes.mes), y: eixoY.scale(mes[serie.chave] ?? 0) })));
  const textoDoMinimo = minimo ? `Quero manter ${formatarMoeda(minimo.saldo)}` : '';
  const lugarDoMinimo = minimo
    ? lugarDoRotulo(lugaresDoMinimo(textoDoMinimo, eixoY.scale(minimo.saldo), area), {
        linhas,
        caixas: valores.flatMap((valor) => [caixaDoValor(valor), caixaDoPonto(valor)]),
      })
    : null;

  return (
    <g
      key={apertados.map((ponto) => `${ponto.serie.chave}${ponto.saldo}`).join('|')}
      className={styles.marks}
      style={{ '--atraso': `${atrasoMs}ms` } as CSSProperties}
    >
      {mostrarNomes
        ? nomes.map(({ serie, x, y }) => (
            <text
              key={serie.chave}
              className={juntarClasses(serie.discreta ? styles.quietName : styles.name, classeDaSerie[serie.chave])}
              x={x + 12}
              y={y + 4}
              fill={serie.cor}
            >
              {serie.nome}
            </text>
          ))
        : null}

      {minimo && lugarDoMinimo ? (
        <text
          className={styles.floorLabel}
          x={lugarDoMinimo.x + lugarDoMinimo.largura / 2}
          y={lugarDoMinimo.y + ALTURA_DO_MINIMO - 3}
          textAnchor="middle"
          fill={minimo.cor}
          stroke={superficie}
        >
          {textoDoMinimo}
        </text>
      ) : null}

      {valores.map(({ serie, texto, x, y, desvio, ancora, linhaDeBase }) => (
        <g key={serie.chave} className={classeDaSerie[serie.chave]}>
          <circle className={styles.halo} cx={x} cy={y} r={7} fill={serie.cor} />
          <circle className={styles.point} cx={x} cy={y} r={7} fill={superficie} stroke={serie.cor} strokeWidth={3} />
          <text className={styles.value} x={x + desvio} y={linhaDeBase} textAnchor={ancora} stroke={superficie}>
            {texto}
          </text>
        </g>
      ))}
    </g>
  );
}
