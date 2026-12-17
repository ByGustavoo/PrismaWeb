import { useId, useMemo } from 'react';
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ReferenceDot,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { usePaletaGrafico } from '@/hooks/usePaletaGrafico';
import { useLarguraEixoMoeda } from '@/hooks/useLarguraEixoMoeda';
import type { PontoEvolucaoResponseDTO } from '@/types';
import { eixoDosValores } from '@/utils/eixoGrafico';
import { formatadorEixoMoeda, formatarMoedaCompacta } from '@/utils/formatacao';
import { DicaGrafico } from './DicaGrafico';
import { DURACAO_ANIMACAO_SERIE_MS, formaPulso } from './PulsoGrafico';
import { RevelarGrafico } from './RevelarGrafico';
import styles from './GraficoEvolucao.module.css';

interface GraficoEvolucaoProps {
  dados: PontoEvolucaoResponseDTO[];
  altura?: number;
  rotuloValor?: string;
  pulsoNoUltimo?: number;
}

export function GraficoEvolucao({
  dados,
  altura = 260,
  rotuloValor = 'Patrimônio',
  pulsoNoUltimo,
}: GraficoEvolucaoProps) {
  const palette = usePaletaGrafico();
  const valores = useMemo(() => dados.flatMap((ponto) => [ponto.valor, ponto.aportado]), [dados]);
  const larguraEixo = useLarguraEixoMoeda(valores);
  const eixo = useMemo(() => eixoDosValores(valores), [valores]);
  const gradientId = `prisma-evolucao-${useId().replace(/:/g, '')}`;
  const ultimo = dados[dados.length - 1];
  const animar = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  return (
    <div className={styles.chart}>
      <RevelarGrafico duracaoDaMudanca={DURACAO_ANIMACAO_SERIE_MS}>
        {(animacao) => (
          <ResponsiveContainer width="100%" height={altura}>
            <ComposedChart data={dados} margin={{ top: 8, right: 4, bottom: 0, left: -12 }}>
              <defs>
                <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={palette.series[0]} stopOpacity={0.28} />
                  <stop offset="100%" stopColor={palette.series[0]} stopOpacity={0.02} />
                </linearGradient>
              </defs>
    
              <CartesianGrid vertical={false} stroke={palette.grade} />
              <XAxis
                dataKey="rotulo"
                axisLine={false}
                tickLine={false}
                tick={{ fill: palette.textoEixo, fontSize: 12 }}
                dy={6}
                interval="preserveStartEnd"
                minTickGap={12}
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                tick={{ fill: palette.textoEixo, fontSize: 12 }}
                tickFormatter={eixo ? formatadorEixoMoeda(eixo.ticks) : formatarMoedaCompacta}
                width={larguraEixo}
                domain={eixo ? eixo.domain : ['auto', 'auto']}
                ticks={eixo?.ticks}
              />
              <Tooltip cursor={{ stroke: palette.borda }} content={<DicaGrafico />} />
              <Legend
                iconType="plainline"
                iconSize={14}
                wrapperStyle={{ paddingTop: 12 }}
                formatter={(value) => <span className={styles.legendLabel}>{value}</span>}
              />
              <Area
                {...animacao}
                type="monotone"
                dataKey="valor"
                name={rotuloValor}
                stroke={palette.series[0]}
                strokeWidth={2}
                fill={`url(#${gradientId})`}
                activeDot={{ r: 4, strokeWidth: 0 }}
                animationEasing="ease-out"
              />
              <Line
                {...animacao}
                type="monotone"
                dataKey="aportado"
                name="Total aportado"
                stroke={palette.series[3]}
                strokeWidth={1.5}
                strokeDasharray="4 4"
                dot={false}
                activeDot={{ r: 3, strokeWidth: 0 }}
                animationEasing="ease-out"
              />
              {pulsoNoUltimo && ultimo ? (
                <ReferenceDot
                  key={pulsoNoUltimo}
                  x={ultimo.rotulo}
                  y={ultimo.valor}
                  ifOverflow="visible"
                  shape={formaPulso({ cor: palette.series[0], superficie: palette.superficie, animar })}
                />
              ) : null}
            </ComposedChart>
          </ResponsiveContainer>
        )}
      </RevelarGrafico>
    </div>
  );
}
