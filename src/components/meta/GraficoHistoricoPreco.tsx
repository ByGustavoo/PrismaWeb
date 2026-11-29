import { useEffect, useMemo, useState } from 'react';
import type { CSSProperties } from 'react';
import { Area, AreaChart, CartesianGrid, ReferenceDot, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { DicaGrafico, formaPulso } from '@/components/graficos';
import { usePaletaGrafico } from '@/hooks/usePaletaGrafico';
import type { PaletaGrafico } from '@/hooks/usePaletaGrafico';
import type { MetaPrecoDTO, Tendencia } from '@/types';
import { formatadorEixoMoeda, formatarMoeda, formatarDataNumerica } from '@/utils/formatacao';
import styles from './GraficoHistoricoPreco.module.css';

interface GraficoHistoricoPrecoProps {
  historico: MetaPrecoDTO[];
  precoMedio: number;
  tendencia: Tendencia;
  pulsoNoUltimo?: number;
}

type FaseChegada = 'abrindo' | 'chegando' | null;

interface LinhaMedia {
  x1?: number;
  x2?: number;
  y1?: number;
}

const DURACAO_ABERTURA_MS = 420;
const DURACAO_CHEGADA_MS = 720;
const DURACAO_ENTRADA_MS = 800;
const ATRASO_PULSO_MS = DURACAO_CHEGADA_MS - 40;

function rotuloDia(isoDate: string): string {
  return `${isoDate.slice(8, 10)}/${isoDate.slice(5, 7)}`;
}

const PROPORCAO_FOLGA_EIXO = 0.2;

const PASSOS_EIXO = 4;

const PASSOS_REDONDOS = [1, 2, 2.5, 5, 10];

function eixoRedondo(min: number, max: number): { domain: [number, number]; ticks: number[] } {
  const raw = (max - min) / PASSOS_EIXO;
  const magnitude = 10 ** Math.floor(Math.log10(raw || 1));
  const multiplier = PASSOS_REDONDOS.find((value) => magnitude * value >= raw) ?? 10;
  const step = magnitude * multiplier;

  const start = Math.floor(min / step) * step;
  const end = Math.ceil(max / step) * step;

  const ticks: number[] = [];
  for (let value = start; value <= end + step / 2; value += step) {
    ticks.push(Math.round(value * 100) / 100);
  }

  return { domain: [start, end], ticks };
}

function formaMedia(palette: PaletaGrafico, precoMedio: number, animar: boolean) {
  return function LinhaDaMedia({ x1, x2, y1 }: LinhaMedia) {
    if (x1 === undefined || x2 === undefined || y1 === undefined) return <g />;

    return (
      <g
        className={styles.average}
        style={{ transform: `translateY(${y1}px)`, transition: animar ? undefined : 'none' } as CSSProperties}
      >
        <line x1={x1} x2={x2} y1={0} y2={0} stroke={palette.textoEixo} strokeWidth={1} strokeDasharray="5 4" />
        <text
          className={styles.averageLabel}
          x={x1 + 8}
          y={-6}
          fill={palette.textoEixo}
          stroke={palette.superficieElevada}
        >
          Média {formatarMoeda(precoMedio)}
        </text>
      </g>
    );
  };
}

export function GraficoHistoricoPreco({ historico, precoMedio, tendencia, pulsoNoUltimo }: GraficoHistoricoPrecoProps) {
  const palette = usePaletaGrafico();
  const color = tendencia === 'ALTA' ? palette.series[2] : tendencia === 'BAIXA' ? palette.series[1] : palette.series[0];
  const animar = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const [tracked, setTracked] = useState(historico);
  const [arrival, setArrival] = useState<{ fase: FaseChegada; anterior: number | null }>({ fase: null, anterior: null });

  if (tracked !== historico) {
    const appended =
      animar &&
      tracked.length > 0 &&
      historico.length > tracked.length &&
      tracked.every((entry, index) => historico[index]?.id === entry.id);
    setTracked(historico);
    setArrival(
      appended ? { fase: 'abrindo', anterior: tracked[tracked.length - 1]?.preco ?? null } : { fase: null, anterior: null },
    );
  }

  useEffect(() => {
    if (arrival.fase === null) return;
    const next = arrival.fase === 'abrindo' ? DURACAO_ABERTURA_MS : DURACAO_CHEGADA_MS;
    const timer = window.setTimeout(
      () => setArrival((current) => (current.fase === 'abrindo' ? { ...current, fase: 'chegando' } : { fase: null, anterior: null })),
      next,
    );
    return () => window.clearTimeout(timer);
  }, [arrival.fase]);

  const lastIndex = historico.length - 1;
  const opening = arrival.fase === 'abrindo' ? arrival.anterior : null;
  const data = useMemo(
    () =>
      historico.map((entry, index) => ({
        key: String(index),
        label: rotuloDia(entry.data),
        date: entry.data,
        price: opening !== null && index === historico.length - 1 ? opening : entry.preco,
      })),
    [historico, opening],
  );

  const prices = historico.map((entry) => entry.preco);
  const lowest = Math.min(...prices);
  const highest = Math.max(...prices);
  const padding = Math.max((highest - lowest) * PROPORCAO_FOLGA_EIXO, highest * 0.02);
  const axis = eixoRedondo(lowest - padding, highest + padding);
  const last = historico[lastIndex];
  const duration = arrival.fase === 'abrindo' ? DURACAO_ABERTURA_MS : arrival.fase === 'chegando' ? DURACAO_CHEGADA_MS : DURACAO_ENTRADA_MS;
  const showPulse = pulsoNoUltimo !== undefined && last !== undefined && arrival.fase !== 'abrindo';

  return (
    <div className={styles.chart}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -12 }}>
          <defs>
            <linearGradient id="prisma-goal-price" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity={0.26} />
              <stop offset="100%" stopColor={color} stopOpacity={0.02} />
            </linearGradient>
          </defs>

          <CartesianGrid vertical={false} stroke={palette.grade} />
          <XAxis
            dataKey="key"
            tickFormatter={(key: string) => data[Number(key)]?.label ?? ''}
            axisLine={false}
            tickLine={false}
            tick={{ fill: palette.textoEixo, fontSize: 12 }}
            dy={6}
          />
          <YAxis
            axisLine={false}
            tickLine={false}
            tick={{ fill: palette.textoEixo, fontSize: 12 }}
            tickFormatter={formatadorEixoMoeda(axis.ticks)}
            domain={axis.domain}
            ticks={axis.ticks}
            width={78}
          />
          <Tooltip
            cursor={{ stroke: palette.borda }}
            content={<DicaGrafico />}
            labelFormatter={(_label, payload) => {
              const point = payload?.[0]?.payload as { date?: string } | undefined;
              return point?.date ? formatarDataNumerica(point.date) : '';
            }}
          />
          <ReferenceLine y={precoMedio} shape={formaMedia(palette, precoMedio, animar)} />
          <Area
            type="monotone"
            dataKey="price"
            name="Preço"
            stroke={color}
            strokeWidth={2}
            fill="url(#prisma-goal-price)"
            dot={{ r: 3, strokeWidth: 0, fill: color }}
            activeDot={{ r: 5, strokeWidth: 0 }}
            isAnimationActive={animar}
            animationDuration={duration}
            animationEasing={arrival.fase === 'abrindo' ? 'ease-in-out' : 'ease-out'}
          />
          {showPulse && last ? (
            <ReferenceDot
              key={pulsoNoUltimo}
              x={String(lastIndex)}
              y={last.preco}
              ifOverflow="visible"
              shape={formaPulso({
                cor: color,
                superficie: palette.superficieElevada,
                animar,
                atrasoMs: ATRASO_PULSO_MS,
                rotulo: { texto: formatarMoeda(last.preco), cor: color, contorno: palette.superficieElevada },
              })}
            />
          ) : null}
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
