import type { CSSProperties } from 'react';
import type { MesSimulacaoDTO } from '@/types';
import { formatarMoeda } from '@/utils/formatacao';
import { juntarClasses } from '@/utils/juntarClasses';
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
  meses: MesSimulacaoDTO[];
  superficie: string;
  mostrarNomes: boolean;
  atrasoMs: number;
  xAxisMap?: Record<string, EixoDoRecharts>;
  yAxisMap?: Record<string, EixoDoRecharts>;
  offset?: { top?: number; height?: number };
}

interface Posicao {
  serie: SerieDoGrafico;
  x: number;
  y: number;
}

const ALTURA_DO_NOME = 18;
const DISTANCIA_DO_VALOR = 18;
const DISTANCIA_ABAIXO = 28;

function ancoraDoValor(mes: string, meses: MesSimulacaoDTO[]): { ancora: 'start' | 'middle' | 'end'; desvio: number } {
  if (mes === meses[meses.length - 1]?.mes) return { ancora: 'end', desvio: 8 };
  if (mes === meses[0]?.mes) return { ancora: 'start', desvio: -8 };
  return { ancora: 'middle', desvio: 0 };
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

export function MarcasDoGrafico({ series, meses, superficie, mostrarNomes, atrasoMs, xAxisMap, yAxisMap, offset }: MarcasDoGraficoProps) {
  const eixoX = Object.values(xAxisMap ?? {})[0];
  const eixoY = Object.values(yAxisMap ?? {})[0];
  const ultimo = meses[meses.length - 1];
  if (!eixoX || !eixoY || !ultimo) return null;

  const base = (offset?.top ?? 0) + (offset?.height ?? 0);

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

      {apertados.map(({ serie, mes, saldo, x, y }, indice) => {
        const { ancora, desvio } = ancoraDoValor(mes, meses);
        const embaixo = indice === apertados.length - 1 && y + DISTANCIA_ABAIXO < base;

        return (
          <g key={serie.chave} className={classeDaSerie[serie.chave]}>
            <circle className={styles.halo} cx={x} cy={y} r={7} fill={serie.cor} />
            <circle className={styles.point} cx={x} cy={y} r={7} fill={superficie} stroke={serie.cor} strokeWidth={3} />
            <text
              className={styles.value}
              x={x + desvio}
              y={embaixo ? y + DISTANCIA_ABAIXO : y - DISTANCIA_DO_VALOR}
              textAnchor={ancora}
              stroke={superficie}
            >
              {formatarMoeda(saldo)}
            </text>
          </g>
        );
      })}
    </g>
  );
}
