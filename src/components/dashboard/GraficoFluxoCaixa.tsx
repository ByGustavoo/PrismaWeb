import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { ArrowLeftRight } from 'lucide-react';
import { DicaGrafico, RevelarGrafico } from '@/components/graficos';
import { usePaletaGrafico } from '@/hooks/usePaletaGrafico';
import { useLarguraEixoMoeda } from '@/hooks/useLarguraEixoMoeda';
import { Painel, CorpoPainel, CabecalhoPainel, EstadoVazio } from '@/components/ui';
import type { FluxoResponseDTO } from '@/types';
import { formatarMoedaCompacta } from '@/utils/formatacao';
import styles from './GraficoFluxoCaixa.module.css';

interface GraficoFluxoCaixaProps {
  dados: FluxoResponseDTO[];
  descricao: string;
  titulo?: string;
  larguraMaximaBarra?: number;
  className?: string;
}

export function GraficoFluxoCaixa({
  dados,
  descricao,
  titulo = 'Entradas e saídas',
  larguraMaximaBarra = 26,
  className,
}: GraficoFluxoCaixaProps) {
  const palette = usePaletaGrafico();
  const larguraEixo = useLarguraEixoMoeda(dados.flatMap((ponto) => [ponto.receitas, ponto.despesas]));
  const semMovimento = dados.every((item) => item.receitas === 0 && item.despesas === 0);

  return (
    <Painel className={className}>
      <CabecalhoPainel titulo={titulo} descricao={descricao} />
      {semMovimento ? (
        <CorpoPainel className={styles.empty}>
          <EstadoVazio
            icone={ArrowLeftRight}
            titulo="Nenhuma entrada ou saída"
            descricao="As receitas e despesas lançadas no período aparecem aqui, lado a lado."
          />
        </CorpoPainel>
      ) : (
        <CorpoPainel className={styles.chart}>
          <div className={styles.chartArea}>
            <RevelarGrafico sentido="cima">
              {(animacao) => (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={dados}
                    barGap={6}
                    barCategoryGap="28%"
                    margin={{ top: 8, right: 4, bottom: 0, left: -12 }}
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
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: palette.textoEixo, fontSize: 12 }}
                      tickFormatter={formatarMoedaCompacta}
                      width={larguraEixo}
                    />
                    <Tooltip
                      cursor={{ fill: palette.superficieSuave }}
                      content={<DicaGrafico />}
                    />
                    <Legend
                      iconType="square"
                      iconSize={9}
                      wrapperStyle={{ paddingTop: 12 }}
                      formatter={(value) => <span className={styles.legendLabel}>{value}</span>}
                    />
                    <Bar {...animacao} dataKey="receitas" name="Entradas" fill={palette.series[1]} radius={[4, 4, 0, 0]} maxBarSize={larguraMaximaBarra} />
                    <Bar {...animacao} dataKey="despesas" name="Saídas" fill={palette.series[2]} radius={[4, 4, 0, 0]} maxBarSize={larguraMaximaBarra} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </RevelarGrafico>
          </div>
        </CorpoPainel>
      )}
    </Painel>
  );
}
