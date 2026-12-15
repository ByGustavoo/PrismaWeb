import { useCallback, useState } from 'react';
import { ChartPie } from 'lucide-react';
import { ValorMonetario, IndicadorVariacao, BarraResumo } from '@/components/comum';
import { GraficoFluxoCaixa, DistribuicaoCategorias } from '@/components/dashboard';
import { CabecalhoPagina } from '@/components/layout';
import { ConviteRetrospectiva } from '@/components/retrospectiva/ConviteRetrospectiva';
import { GraficoEvolucaoSaldo, GraficoPatrimonio, SeletorPeriodoRelatorio, DistribuicaoOrigens, MapaDoDinheiro, saidaDosRelatorios } from '@/components/relatorio';
import { Botao, Painel, EstadoVazio, BlocoCarregando } from '@/components/ui';
import { legendaVariacaoGasto } from '@/constants/lancamento/lancamento';
import { periodoRelatorioDe } from '@/constants/relatorio/relatorio';
import type { ChavePeriodoRelatorio } from '@/constants/relatorio/relatorio';
import { useDadosAssincronos } from '@/hooks/useDadosAssincronos';
import { useEhTablet } from '@/hooks/useConsultaMidia';
import { useSaidaAnimada } from '@/hooks/useSaidaAnimada';
import { relatorioService } from '@/services';
import type { RelatorioRequestDTO, RelatorioResponseDTO } from '@/types';
import { formatarDataNumerica } from '@/utils/formatacao';
import styles from './PaginaRelatorios.module.css';

const LINHAS_MINIMAS_GASTOS = 10;

const CHAVE_INICIAL = 'month' satisfies Exclude<ChavePeriodoRelatorio, 'custom'>;

function usePeriodoDoRelatorio() {
  const [rangeKey, setRangeKey] = useState<ChavePeriodoRelatorio>(CHAVE_INICIAL);
  const [range, setRange] = useState<RelatorioRequestDTO>(() => periodoRelatorioDe(CHAVE_INICIAL));

  const handleSelect = (key: ChavePeriodoRelatorio) => {
    setRangeKey(key);
    if (key !== 'custom') setRange(periodoRelatorioDe(key));
  };

  const handleRangeChange = (next: RelatorioRequestDTO) => {
    setRangeKey('custom');
    setRange(next);
  };

  return { rangeKey, range, handleSelect, handleRangeChange };
}

function EsqueletoRelatorio() {
  return (
    <div className={styles.stack} aria-busy="true">
      <Painel espacamento="none">
        <BlocoCarregando linhas={2} altura={92} />
      </Painel>
      <div className={styles.grid}>
        <Painel espacamento="none">
          <BlocoCarregando linhas={3} altura={260} />
        </Painel>
        <Painel espacamento="none">
          <BlocoCarregando linhas={3} altura={260} />
        </Painel>
      </div>
    </div>
  );
}

function ResumoDoRelatorio({ dados }: { dados: RelatorioResponseDTO }) {
  return (
    <BarraResumo
      itens={[
        {
          rotulo: 'Receitas',
          valor: <ValorMonetario valor={dados.receitas} tom="positive" animar contarAoAparecer />,
          variacao: <IndicadorVariacao variacao={dados.variacaoReceitas} legenda="em relação ao período anterior" />,
        },
        {
          rotulo: 'Despesas',
          valor: <ValorMonetario valor={dados.despesas} tom="negative" animar contarAoAparecer />,
          variacao: (
            <IndicadorVariacao
              variacao={dados.variacaoDespesas}
              legenda={legendaVariacaoGasto(dados.variacaoDespesas.tendencia, 'período')}
              sentidoFavoravel="BAIXA"
            />
          ),
          dica: 'Transferências não entram na conta',
        },
        {
          rotulo: 'Resultado',
          valor: (
            <ValorMonetario
              valor={dados.resultado}
              tamanho="lg"
              tom={dados.resultado >= 0 ? 'positive' : 'negative'}
              sinal="auto"
              animar
              contarAoAparecer
            />
          ),
          dica: 'Receitas menos despesas',
        },
        {
          rotulo: 'Lançamentos',
          valor: <span className={styles.count}>{dados.quantidadeLancamentos}</span>,
          dica: 'Registrados no período',
        },
      ]}
    />
  );
}

function ComposicaoDoPeriodo({ dados, empilhado }: { dados: RelatorioResponseDTO; empilhado: boolean }) {
  return (
    <div className={styles.split}>
      <DistribuicaoCategorias
        dados={dados.despesasPorCategoria}
        substantivoPeriodo="período"
        preencherAltura={!empilhado}
        linhasMinimas={LINHAS_MINIMAS_GASTOS}
        className="card-hover-accent"
      />
      <div className={styles.column}>
        <DistribuicaoCategorias
          dados={dados.receitasPorCategoria}
          substantivoPeriodo="período"
          titulo="Receitas por categoria"
          descricao="Participação no total de receitas do período"
          rotuloVazio="Nenhuma receita com categoria neste período."
          className="card-hover-accent"
        />
        <DistribuicaoOrigens dados={dados.despesasPorOrigem} preencherAltura={!empilhado} />
      </div>
    </div>
  );
}

function ConteudoDoRelatorio({ dados, carregando, empilhado }: { dados: RelatorioResponseDTO; carregando: boolean; empilhado: boolean }) {
  return (
    <div className={`${styles.stack} ${styles.chegada} refreshing`} aria-busy={carregando} data-saida="blocos">
      <ResumoDoRelatorio dados={dados} />

      <GraficoFluxoCaixa
        dados={dados.fluxoCaixa}
        titulo="Receitas e despesas"
        descricao="Entradas e saídas agrupadas dentro do período"
        larguraMaximaBarra={dados.fluxoCaixa.length <= 6 ? 56 : 32}
        className="card-hover-accent"
      />

      <MapaDoDinheiro dados={dados} />

      <ComposicaoDoPeriodo dados={dados} empilhado={empilhado} />

      <div className={styles.grid}>
        <GraficoEvolucaoSaldo dados={dados.historicoSaldo} />
        <GraficoPatrimonio dados={dados.patrimonio} />
      </div>
    </div>
  );
}

export function PaginaRelatorios() {
  const telaRef = useSaidaAnimada<HTMLDivElement>('dar-lugar', saidaDosRelatorios);
  const { rangeKey, range, handleSelect, handleRangeChange } = usePeriodoDoRelatorio();
  const empilhado = useEhTablet();

  const fetchData = useCallback(
    (signal: AbortSignal) => relatorioService.buscarResumo(range, signal),
    [range.dataInicial, range.dataFinal],
  );

  const { dados, carregando, erro, recarregar } = useDadosAssincronos(fetchData, [range.dataInicial, range.dataFinal]);

  return (
    <div ref={telaRef}>
      <CabecalhoPagina
        titulo="Relatórios"
        descricao={`Análise de ${formatarDataNumerica(range.dataInicial)} a ${formatarDataNumerica(range.dataFinal)}`}
        acoes={
          <SeletorPeriodoRelatorio
            valor={rangeKey}
            periodo={range}
            aoSelecionar={handleSelect}
            aoMudarPeriodo={handleRangeChange}
          />
        }
      />

      <ConviteRetrospectiva fixo />

      {carregando && !dados ? (
        <EsqueletoRelatorio />
      ) : erro ? (
        <Painel espacamento="none">
          <EstadoVazio
            titulo="Não foi possível carregar o relatório"
            descricao={erro.message}
            acao={
              <Botao variante="secondary" onClick={recarregar}>
                Tentar de novo
              </Botao>
            }
          />
        </Painel>
      ) : !dados ? null : dados.quantidadeLancamentos === 0 ? (
        <Painel espacamento="none">
          <EstadoVazio
            icone={ChartPie}
            titulo="Nenhum lançamento neste período"
            descricao="Escolha um recorte maior ou outro intervalo para ver os gráficos deste relatório."
          />
        </Painel>
      ) : (
        <ConteudoDoRelatorio dados={dados} carregando={carregando} empilhado={empilhado} />
      )}
    </div>
  );
}
