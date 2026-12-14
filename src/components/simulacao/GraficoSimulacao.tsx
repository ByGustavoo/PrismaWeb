import { memo, useEffect, useId, useMemo, useState } from 'react';
import type { CSSProperties } from 'react';
import { Area, CartesianGrid, ComposedChart, Customized, Line, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { DicaGrafico } from '@/components/graficos';
import { CorpoPainel, Painel } from '@/components/ui';
import { useEhMobile } from '@/hooks/useConsultaMidia';
import { useLarguraEixoMoeda } from '@/hooks/useLarguraEixoMoeda';
import { usePaletaGrafico } from '@/hooks/usePaletaGrafico';
import type { PaletaGrafico } from '@/hooks/usePaletaGrafico';
import type { MesSimulacaoDTO, OpcaoCompraDTO, SimulacaoCompraDTO } from '@/types';
import { eixoDosValores } from '@/utils/eixoGrafico';
import { capitalizar, formatadorEixoMoeda, formatarMoeda, formatarMoedaCompacta } from '@/utils/formatacao';
import { juntarClasses } from '@/utils/juntarClasses';
import { MarcasDoGrafico, classeDaSerie } from './MarcasDoGrafico';
import type { SerieDoGrafico } from './MarcasDoGrafico';
import { RespostaDaSimulacao } from './RespostaDaSimulacao';
import { nomeDaForma, nomeDoMes, semPreco } from './resposta';
import styles from './GraficoSimulacao.module.css';

interface GraficoSimulacaoProps {
  simulacao: SimulacaoCompraDTO;
  className?: string | undefined;
}

interface CaixaDaReferencia {
  viewBox?: { x?: number; y?: number; width?: number };
}

const DURACAO_LINHAS_MS = 500;
const DURACAO_ESTREIA_MS = 1100;
const PROPORCAO_ATRASO_MARCAS = 0.72;
const ESPACO_DOS_NOMES = 104;

function saldosDoMes(mes: MesSimulacaoDTO): number[] {
  return [mes.saldoSemCompra, mes.saldoAVista, ...(mes.saldoParcelado !== undefined ? [mes.saldoParcelado] : [])];
}

function minimoNoGrafico(saldos: number[], saldoMinimo: number): boolean {
  const menor = Math.min(...saldos);
  return saldoMinimo > 0 && saldoMinimo >= menor - (Math.max(...saldos) - menor);
}

function useEstreia(): boolean {
  const [estreia, setEstreia] = useState(true);

  useEffect(() => {
    const timer = window.setTimeout(() => setEstreia(false), DURACAO_ESTREIA_MS * 2);
    return () => window.clearTimeout(timer);
  }, []);

  return estreia;
}

function rotuloDaOpcao(opcao: OpcaoCompraDTO): string {
  return capitalizar(nomeDaForma(opcao));
}

function seriesDaSimulacao({ aVista, parcelado }: SimulacaoCompraDTO, palette: PaletaGrafico): SerieDoGrafico[] {
  const corAVista = palette.series[0] ?? '';
  const corParcelado = palette.series[6] ?? '';

  if (semPreco(aVista)) {
    return [{ chave: 'saldoAVista', nome: 'Sem a compra', cor: corAVista, maisApertado: aVista.menorSaldo }];
  }

  return [
    { chave: 'saldoSemCompra', nome: 'Sem a compra', cor: palette.textoEixo, discreta: true },
    { chave: 'saldoAVista', nome: 'À vista', cor: corAVista, maisApertado: aVista.menorSaldo },
    ...(parcelado
      ? [{ chave: 'saldoParcelado' as const, nome: rotuloDaOpcao(parcelado), cor: corParcelado, maisApertado: parcelado.menorSaldo }]
      : []),
  ];
}

function LegendaDoGrafico({ series }: { series: SerieDoGrafico[] }) {
  return (
    <ul className={styles.legend} aria-hidden="true">
      {series.map((serie) => (
        <li key={serie.chave} className={styles.legendItem} style={{ '--cor': serie.cor } as CSSProperties}>
          <span className={styles.legendLine} data-tracejado={serie.discreta} />
          {serie.nome}
        </li>
      ))}
    </ul>
  );
}

function rotuloDoMinimo(texto: string, cor: string, contorno: string) {
  return function RotuloDoMinimo({ viewBox }: CaixaDaReferencia) {
    const { x = 0, y = 0, width = 0 } = viewBox ?? {};

    return (
      <text className={styles.floorLabel} x={x + width} y={y + 15} textAnchor="end" fill={cor} stroke={contorno}>
        {texto}
      </text>
    );
  };
}

function TabelaDoGrafico({ meses, parcelado }: { meses: MesSimulacaoDTO[]; parcelado: OpcaoCompraDTO | undefined }) {
  return (
    <div className="visually-hidden">
      <table>
        <caption>Saldo previsto no fim de cada mês</caption>
        <thead>
          <tr>
            <th scope="col">Mês</th>
            <th scope="col">Sem a compra</th>
            <th scope="col">À vista</th>
            {parcelado ? <th scope="col">{rotuloDaOpcao(parcelado)}</th> : null}
          </tr>
        </thead>
        <tbody>
          {meses.map((mes) => (
            <tr key={mes.mes}>
              <th scope="row">{nomeDoMes(mes.mes)}</th>
              {saldosDoMes(mes).map((saldo, indice) => (
                <td key={indice}>{formatarMoeda(saldo)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export const GraficoSimulacao = memo(function GraficoSimulacao({ simulacao, className }: GraficoSimulacaoProps) {
  const { meses, saldoMinimo, parcelado } = simulacao;
  const gradiente = `prisma-simulacao-${useId().replace(/:/g, '')}`;
  const palette = usePaletaGrafico();
  const ehMobile = useEhMobile();
  const series = useMemo(() => seriesDaSimulacao(simulacao, palette), [simulacao, palette]);
  const saldos = useMemo(() => meses.flatMap(saldosDoMes), [meses]);
  const mostraMinimo = minimoNoGrafico(saldos, saldoMinimo);
  const valores = useMemo(() => (mostraMinimo ? [...saldos, saldoMinimo] : saldos), [saldos, mostraMinimo, saldoMinimo]);
  const eixo = useMemo(() => eixoDosValores(valores), [valores]);
  const larguraEixo = useLarguraEixoMoeda(valores);
  const rotulos = useMemo(() => new Map(meses.map((mes) => [mes.mes, mes.rotulo])), [meses]);
  const animar = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const duracao = useEstreia() ? DURACAO_ESTREIA_MS : DURACAO_LINHAS_MS;

  return (
    <Painel className={juntarClasses(styles.panel, className)}>
      <div className={styles.head}>
        <RespostaDaSimulacao simulacao={simulacao} />
        <p className={styles.hint}>
          Saldo no fim de cada mês
          <br />O círculo marca o mês mais apertado
        </p>
      </div>
      {ehMobile ? <LegendaDoGrafico series={series} /> : null}

      <CorpoPainel className={styles.chart}>
        <div className={styles.chartArea} aria-hidden="true">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={meses} margin={{ top: 12, right: ehMobile ? 12 : ESPACO_DOS_NOMES, bottom: 0, left: -12 }}>
              <defs>
                <linearGradient id={gradiente} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={palette.series[0]} stopOpacity={0.22} />
                  <stop offset="100%" stopColor={palette.series[0]} stopOpacity={0.01} />
                </linearGradient>
              </defs>

              <CartesianGrid vertical={false} stroke={palette.grade} />
              <XAxis
                dataKey="mes"
                axisLine={false}
                tickLine={false}
                tick={{ fill: palette.textoEixo, fontSize: 13 }}
                tickFormatter={(mes: string) => rotulos.get(mes) ?? mes}
                dy={6}
                interval="preserveStartEnd"
                minTickGap={12}
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                tick={{ fill: palette.textoEixo, fontSize: 13 }}
                tickFormatter={eixo ? formatadorEixoMoeda(eixo.ticks) : formatarMoedaCompacta}
                width={larguraEixo}
                domain={eixo ? eixo.domain : ['auto', 'auto']}
                ticks={eixo?.ticks}
              />
              <Tooltip
                cursor={{ stroke: palette.borda }}
                content={<DicaGrafico />}
                labelFormatter={(mes) => nomeDoMes(String(mes))}
              />
              {series.map((serie) =>
                serie.chave === 'saldoAVista' ? (
                  <Area
                    key={serie.chave}
                    className={classeDaSerie[serie.chave]}
                    type="monotone"
                    dataKey={serie.chave}
                    name={serie.nome}
                    stroke={serie.cor}
                    strokeWidth={3}
                    fill={`url(#${gradiente})`}
                    dot={{ r: 4, strokeWidth: 0, fill: serie.cor, fillOpacity: 1 }}
                    activeDot={{ r: 6, strokeWidth: 0 }}
                    isAnimationActive={animar}
                    animationDuration={duracao}
                    animationEasing="ease-in-out"
                    {...(eixo ? { baseValue: eixo.domain[0] } : {})}
                  />
                ) : (
                  <Line
                    key={serie.chave}
                    className={classeDaSerie[serie.chave]}
                    type="monotone"
                    dataKey={serie.chave}
                    name={serie.nome}
                    stroke={serie.cor}
                    strokeWidth={serie.discreta ? 2 : 3}
                    dot={serie.discreta ? false : { r: 4, strokeWidth: 0, fill: serie.cor }}
                    activeDot={{ r: serie.discreta ? 4 : 6, strokeWidth: 0 }}
                    isAnimationActive={animar}
                    animationDuration={duracao}
                    animationEasing="ease-in-out"
                    {...(serie.discreta ? { strokeDasharray: '6 6' } : {})}
                  />
                ),
              )}
              {mostraMinimo ? (
                <ReferenceLine
                  y={saldoMinimo}
                  stroke={palette.textoEixo}
                  strokeDasharray="2 4"
                  label={rotuloDoMinimo(`Quero manter ${formatarMoeda(saldoMinimo)}`, palette.textoEixo, palette.superficie)}
                />
              ) : null}
              <Customized
                component={
                  <MarcasDoGrafico
                    series={series}
                    meses={meses}
                    superficie={palette.superficie}
                    mostrarNomes={!ehMobile}
                    atrasoMs={Math.round(duracao * PROPORCAO_ATRASO_MARCAS)}
                  />
                }
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
        <TabelaDoGrafico meses={meses} parcelado={parcelado} />
      </CorpoPainel>
    </Painel>
  );
});
