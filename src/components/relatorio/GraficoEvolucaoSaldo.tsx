import { useMemo } from 'react';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { DicaGrafico, RevelarGrafico } from '@/components/graficos';
import { Painel, CorpoPainel, CabecalhoPainel } from '@/components/ui';
import { usePaletaGrafico } from '@/hooks/usePaletaGrafico';
import { useLarguraEixoMoeda } from '@/hooks/useLarguraEixoMoeda';
import type { SaldoResponseDTO } from '@/types';
import { eixoDosValores } from '@/utils/eixoGrafico';
import { formatadorEixoMoeda, formatarMoedaCompacta } from '@/utils/formatacao';
import styles from './GraficoRelatorio.module.css';

interface GraficoEvolucaoSaldoProps {
  dados: SaldoResponseDTO[];
}

export function GraficoEvolucaoSaldo({ dados }: GraficoEvolucaoSaldoProps) {
  const palette = usePaletaGrafico();
  const valores = useMemo(() => dados.map((ponto) => ponto.saldo), [dados]);
  const larguraEixo = useLarguraEixoMoeda(valores);
  const eixo = useMemo(() => eixoDosValores(valores), [valores]);

  return (
    <Painel className="card-hover-accent">
      <CabecalhoPainel titulo="Evolução do saldo" descricao="Saldo somado das contas ao fim de cada intervalo" />
      <CorpoPainel className={styles.chart}>
        <RevelarGrafico>
          {(animacao) => (
            <ResponsiveContainer width="100%" height={260}>
              <AreaChart data={dados} margin={{ top: 8, right: 4, bottom: 0, left: -12 }}>
                <defs>
                  <linearGradient id="prisma-balance-trend" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={palette.series[0]} stopOpacity={0.26} />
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
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: palette.textoEixo, fontSize: 12 }}
                  tickFormatter={eixo ? formatadorEixoMoeda(eixo.ticks) : formatarMoedaCompacta}
                  domain={eixo ? eixo.domain : ['auto', 'auto']}
                  ticks={eixo?.ticks}
                  width={larguraEixo}
                />
                <Tooltip cursor={{ stroke: palette.borda }} content={<DicaGrafico />} />
                <Area
                  {...animacao}
                  type="monotone"
                  dataKey="saldo"
                  name="Saldo"
                  stroke={palette.series[0]}
                  strokeWidth={2}
                  fill="url(#prisma-balance-trend)"
                  activeDot={{ r: 4, strokeWidth: 0 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </RevelarGrafico>
      </CorpoPainel>
    </Painel>
  );
}
