import { useMemo } from 'react';
import { Bar, CartesianGrid, ComposedChart, Legend, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { DicaGrafico, RevelarGrafico } from '@/components/graficos';
import { Painel, CorpoPainel, CabecalhoPainel } from '@/components/ui';
import { usePaletaGrafico } from '@/hooks/usePaletaGrafico';
import { useEhCompacto } from '@/hooks/useConsultaMidia';
import type { MesPrevisaoResponseDTO } from '@/types';
import { eixoRedondo } from '@/utils/eixoGrafico';
import type { EixoRedondo } from '@/utils/eixoGrafico';
import { formatadorEixoMoeda, formatarMoedaCompacta } from '@/utils/formatacao';
import styles from './GraficoPrevisao.module.css';

interface GraficoPrevisaoProps {
  dados: MesPrevisaoResponseDTO[];
}

const FOLGA_ACIMA_DAS_BARRAS = 1.35;
const TETO_MINIMO = 100;

function eixoDoFluxo(dados: MesPrevisaoResponseDTO[]): EixoRedondo {
  const maior = Math.max(0, ...dados.map((mes) => Math.max(mes.receita, mes.despesa + mes.aportes)));
  return eixoRedondo(0, Math.max(maior * FOLGA_ACIMA_DAS_BARRAS, TETO_MINIMO));
}

export function GraficoPrevisao({ dados }: GraficoPrevisaoProps) {
  const palette = usePaletaGrafico();
  const compact = useEhCompacto();
  const eixoFluxo = useMemo(() => eixoDoFluxo(dados), [dados]);

  return (
    <Painel className="card-hover-accent">
      <CabecalhoPainel
        titulo="Entradas, saídas e saldo previsto"
        descricao="Projeção a partir do saldo previsto para o fim deste mês. As saídas somam despesas e aportes."
      />
      <CorpoPainel className={styles.chart}>
        <RevelarGrafico>
          {(animacao) => (
            <ResponsiveContainer width="100%" height={280}>
              <ComposedChart
                data={dados}
                barGap={6}
                barCategoryGap="28%"
                margin={{ top: 8, right: 0, bottom: 0, left: -12 }}
              >
                <CartesianGrid vertical={false} stroke={palette.grade} />
                <XAxis
                  dataKey="rotulo"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: palette.textoEixo, fontSize: 12 }}
                  dy={6}
                />
                <YAxis
                  yAxisId="flow"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: palette.textoEixo, fontSize: 12 }}
                  tickFormatter={formatadorEixoMoeda(eixoFluxo.ticks)}
                  domain={eixoFluxo.domain}
                  ticks={eixoFluxo.ticks}
                  width={compact ? 72 : 78}
                />
                <YAxis
                  yAxisId="balance"
                  orientation="right"
                  hide={compact}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: palette.textoEixo, fontSize: 12 }}
                  tickFormatter={formatarMoedaCompacta}
                  width={72}
                />
                <Tooltip cursor={{ fill: palette.superficieSuave }} content={<DicaGrafico />} />
                <Legend
                  iconType="square"
                  iconSize={9}
                  wrapperStyle={{ paddingTop: 12 }}
                  formatter={(value) => <span className={styles.legendLabel}>{value}</span>}
                />
                <Bar
                  {...animacao}
                  yAxisId="flow"
                  dataKey="receita"
                  name="Receitas previstas"
                  fill={palette.series[1]}
                  radius={[4, 4, 0, 0]}
                  maxBarSize={26}
                />
                <Bar
                  {...animacao}
                  yAxisId="flow"
                  dataKey="despesa"
                  name="Despesas previstas"
                  stackId="saidas"
                  fill={palette.series[2]}
                  maxBarSize={26}
                />
                <Bar
                  {...animacao}
                  yAxisId="flow"
                  dataKey="aportes"
                  name="Aportes"
                  stackId="saidas"
                  fill={palette.series[4]}
                  radius={[4, 4, 0, 0]}
                  maxBarSize={26}
                />
                <Line
                  {...animacao}
                  yAxisId="balance"
                  type="monotone"
                  dataKey="saldoFinal"
                  name="Saldo previsto"
                  stroke={palette.series[0]}
                  strokeWidth={2}
                  dot={{ r: 3, strokeWidth: 0, fill: palette.series[0] }}
                  activeDot={{ r: 5, strokeWidth: 0 }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          )}
        </RevelarGrafico>
      </CorpoPainel>
    </Painel>
  );
}
