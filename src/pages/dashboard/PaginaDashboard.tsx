import { useCallback, useEffect, useRef } from 'react';
import { CreditCard, PiggyBank, RefreshCw, TrendingDown, TrendingUp } from 'lucide-react';
import { CabecalhoPagina, SeletorPeriodo } from '@/components/layout';
import { ConviteRetrospectiva } from '@/components/retrospectiva/ConviteRetrospectiva';
import {
  PainelSaldo,
  LivreParaGastar,
  GraficoFluxoCaixa,
  DistribuicaoCategorias,
  UltimosLancamentos,
  CalendarioGastos,
  BlocoIndicador,
} from '@/components/dashboard';
import { Botao, Painel, EstadoVazio, BlocoCarregando, Esqueleto } from '@/components/ui';
import { useDadosAssincronos } from '@/hooks/useDadosAssincronos';
import { useEhMobile } from '@/hooks/useConsultaMidia';
import { usePeriodo } from '@/providers/ProvedorPeriodo';
import { useNotificacoes } from '@/providers/ProvedorNotificacoes';
import { notaDaFatura, valorEmDestaqueDaFatura } from '@/constants/fatura/fatura';
import { legendaVariacaoGasto, legendaVariacaoReceita } from '@/constants/lancamento/lancamento';
import { dashboardService } from '@/services';
import { chaveMesPorDeslocamento } from '@/utils/data';
import { capitalizar, formatarRotuloMes, formatarRotuloPeriodo, formatarHora } from '@/utils/formatacao';
import type { DashboardResponseDTO } from '@/types';
import styles from './PaginaDashboard.module.css';

interface RecorteExibido {
  dataInicial: string;
  dataFinal: string;
  mesCorrente: boolean;
  rotulo: string;
  substantivo: string;
}

function mesPorExtenso(mes: string): string {
  return capitalizar(formatarRotuloMes(mes));
}

function recorteExibido(dados: DashboardResponseDTO | null, from: string, to: string, thisMonth: string): RecorteExibido {
  const dataInicial = dados?.dataInicial ?? from;
  const dataFinal = dados?.dataFinal ?? to;

  return {
    dataInicial,
    dataFinal,
    mesCorrente: dataInicial === thisMonth && dataFinal === thisMonth,
    rotulo: formatarRotuloPeriodo(dataInicial, dataFinal),
    substantivo: dataInicial === dataFinal ? 'mês' : 'período',
  };
}

function rotuloDaFatura(invoiceMonth: string | undefined, recorte: RecorteExibido): string {
  if (invoiceMonth && invoiceMonth !== recorte.dataFinal) return `Fatura de ${mesPorExtenso(invoiceMonth)}`;
  return recorte.dataInicial === recorte.dataFinal ? 'Fatura do mês' : `Fatura de ${mesPorExtenso(recorte.dataFinal)}`;
}

function descricaoDoFluxo(recorte: RecorteExibido): string {
  if (recorte.dataInicial !== recorte.dataFinal) return `Comparativo mês a mês de ${recorte.rotulo}`;
  return recorte.mesCorrente ? 'Comparativo dos últimos seis meses' : `Seis meses até ${mesPorExtenso(recorte.dataFinal)}`;
}

function descricaoDoCalendario(recorte: RecorteExibido): string {
  if (recorte.dataInicial !== recorte.dataFinal) return `Cada dia de ${recorte.rotulo}`;
  return recorte.mesCorrente ? 'Cada dia dos últimos seis meses' : `Cada dia dos seis meses até ${mesPorExtenso(recorte.dataFinal)}`;
}

function useAtualizacaoComAviso(carregando: boolean, erro: Error | null, recarregar: () => void) {
  const toast = useNotificacoes();
  const refreshRequested = useRef(false);

  useEffect(() => {
    if (carregando || !refreshRequested.current) return;
    refreshRequested.current = false;
    if (erro) return;
    toast.sucesso('Dados atualizados!', `Consulta feita às ${formatarHora()}`);
  }, [carregando, erro, toast]);

  return () => {
    refreshRequested.current = true;
    recarregar();
  };
}

function IndicadoresDoPeriodo({ dados, recorte }: { dados: DashboardResponseDTO; recorte: RecorteExibido }) {
  const fatura = dados.faturaAtual ?? null;

  return (
    <div className={styles.tiles}>
      <BlocoIndicador
        rotulo={`Receitas do ${recorte.substantivo}`}
        valor={dados.receitasMes}
        icone={TrendingUp}
        variacao={dados.variacaoReceitas}
        legendaVariacao={legendaVariacaoReceita(dados.variacaoReceitas.tendencia)}
        iconeSegueVariacao
      />
      <BlocoIndicador
        rotulo={`Despesas do ${recorte.substantivo}`}
        valor={dados.despesasMes}
        icone={TrendingDown}
        variacao={dados.variacaoDespesas}
        legendaVariacao={legendaVariacaoGasto(dados.variacaoDespesas.tendencia)}
        sentidoFavoravel="BAIXA"
        iconeSegueVariacao
      />
      <BlocoIndicador
        rotulo="Investimentos"
        valor={dados.totalInvestido}
        icone={PiggyBank}
        variacao={dados.variacaoInvestimentos}
        notaRodape="Rentabilidade acumulada"
      />
      <BlocoIndicador
        rotulo={rotuloDaFatura(dados.faturaAtual?.mes, recorte)}
        valor={valorEmDestaqueDaFatura(fatura)}
        icone={CreditCard}
        notaRodape={notaDaFatura(fatura)}
      />
    </div>
  );
}

function ConteudoDashboard({ dados, recorte, carregando }: { dados: DashboardResponseDTO; recorte: RecorteExibido; carregando: boolean }) {
  return (
    <div className={`${styles.grid} refreshing`} aria-busy={carregando}>
      <PainelSaldo
        rotulo={recorte.mesCorrente ? 'Saldo atual' : `Saldo no fim de ${mesPorExtenso(recorte.dataFinal)}`}
        saldo={dados.saldoAtual}
        variacao={dados.variacaoSaldo}
        patrimonio={dados.patrimonio}
        variacaoPatrimonio={dados.variacaoPatrimonio}
        entradas={dados.receitasMes}
        saidas={dados.despesasMes}
        substantivoPeriodo={recorte.substantivo}
        historico={dados.historicoSaldo}
      />

      <LivreParaGastar livre={dados.livreParaGastar ?? null} />

      <IndicadoresDoPeriodo dados={dados} recorte={recorte} />

      <div className={styles.charts}>
        <GraficoFluxoCaixa dados={dados.fluxoCaixa} descricao={descricaoDoFluxo(recorte)} className="card-hover-accent" />
        <DistribuicaoCategorias
          dados={dados.gastoPorCategoria}
          substantivoPeriodo={recorte.substantivo}
          manterAlturaAoExpandir
          className="card-hover-accent"
        />
      </div>

      <CalendarioGastos dias={dados.gastoDiario} descricao={descricaoDoCalendario(recorte)} />

      <UltimosLancamentos
        lancamentos={dados.lancamentosRecentes}
        descricao={recorte.mesCorrente ? 'Movimentações mais recentes das suas contas' : `Movimentações de ${recorte.rotulo}`}
      />
    </div>
  );
}

export function PaginaDashboard() {
  const { periodo } = usePeriodo();
  const { dataInicial: from, dataFinal: to } = periodo;
  const isMobile = useEhMobile();

  const fetchSummary = useCallback(
    (signal: AbortSignal) => dashboardService.buscarResumo({ dataInicial: from, dataFinal: to }, signal),
    [from, to],
  );
  const { dados, carregando, erro, recarregar } = useDadosAssincronos(fetchSummary, [from, to]);
  const handleRefresh = useAtualizacaoComAviso(carregando, erro, recarregar);
  const recorte = recorteExibido(dados, from, to, chaveMesPorDeslocamento(0));

  return (
    <>
      <CabecalhoPagina
        titulo="Dashboard"
        descricao={`Visão geral de ${formatarRotuloPeriodo(from, to)}`}
        acoes={
          <>
            {isMobile ? <SeletorPeriodo /> : null}
            <Botao variante="secondary" tamanho="sm" icone={RefreshCw} onClick={handleRefresh} carregando={carregando}>
              {carregando ? 'Atualizando' : 'Atualizar'}
            </Botao>
          </>
        }
      />

      <ConviteRetrospectiva />

      {erro ? (
        <Painel espacamento="none">
          <EstadoVazio
            titulo="Não foi possível carregar o resumo"
            descricao={erro.message}
            acao={
              <Botao variante="secondary" icone={RefreshCw} onClick={recarregar}>
                Tentar de novo
              </Botao>
            }
          />
        </Painel>
      ) : !dados ? (
        <EsqueletoDashboard mesCorrente={recorte.mesCorrente} />
      ) : (
        <ConteudoDashboard dados={dados} recorte={recorte} carregando={carregando} />
      )}
    </>
  );
}

function EsqueletoDashboard({ mesCorrente }: { mesCorrente: boolean }) {
  return (
    <div className={styles.grid} aria-busy="true">
      <Painel espacamento="none">
        <div className={styles.skeletonHero}>
          <div className={styles.skeletonColumn}>
            <Esqueleto largura={120} altura={14} />
            <Esqueleto largura={260} altura={44} raio="var(--radius-sm)" />
            <Esqueleto largura={180} altura={14} />
          </div>
          <Esqueleto altura={200} raio="var(--radius-md)" />
        </div>
      </Painel>

      {mesCorrente ? (
        <Painel espacamento="none">
          <div className={styles.skeletonFree}>
            <div className={styles.skeletonFreeColumn}>
              <Esqueleto altura={28} raio="var(--radius-xs)" />
              <Esqueleto altura={28} raio="var(--radius-xs)" />
              <Esqueleto altura={28} raio="var(--radius-xs)" />
            </div>
            <div className={styles.skeletonFreeColumn}>
              <Esqueleto largura="60%" altura={36} raio="var(--radius-sm)" />
              <Esqueleto altura={14} raio="var(--radius-xs)" />
              <Esqueleto largura="80%" altura={14} />
            </div>
          </div>
        </Painel>
      ) : null}

      <div className={styles.tiles}>
        {Array.from({ length: 4 }).map((_, index) => (
          <Painel key={index} espacamento="sm">
            <Esqueleto largura={110} altura={13} />
            <Esqueleto largura={150} altura={26} className={styles.skeletonGap} />
          </Painel>
        ))}
      </div>

      <div className={styles.charts}>
        <Painel espacamento="none">
          <BlocoCarregando linhas={4} altura={320} />
        </Painel>
        <Painel espacamento="none">
          <BlocoCarregando linhas={5} altura={320} />
        </Painel>
      </div>

      <Painel espacamento="none">
        <BlocoCarregando linhas={3} altura={200} />
      </Painel>
    </div>
  );
}
