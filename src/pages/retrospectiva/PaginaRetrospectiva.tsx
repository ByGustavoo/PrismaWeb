import { useCallback, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { CalendarRange, LayoutDashboard, RefreshCw } from 'lucide-react';
import { HistoriaDoAno, MolduraRetrospectiva, PaginaUnicaDoAno } from '@/components/retrospectiva';
import { Botao, EstadoVazio, IndicadorGiratorio } from '@/components/ui';
import { NOME_APLICACAO } from '@/constants/aplicacao';
import {
  MINIMO_DE_MESES_RETROSPECTIVA,
  anoDaRetrospectiva,
  cenasDaRetrospectiva,
} from '@/constants/retrospectiva/retrospectiva';
import { useConsultaMidia } from '@/hooks/useConsultaMidia';
import { useDadosAssincronos } from '@/hooks/useDadosAssincronos';
import { caminhos } from '@/routes/caminhos';
import { retrospectivaService } from '@/services';
import styles from './PaginaRetrospectiva.module.css';

export function PaginaRetrospectiva() {
  const ano = anoDaRetrospectiva();
  const movimentoReduzido = useConsultaMidia('(prefers-reduced-motion: reduce)');
  const buscar = useCallback((signal: AbortSignal) => retrospectivaService.buscar(ano, signal), [ano]);
  const { dados, erro, recarregar } = useDadosAssincronos(buscar, [buscar]);
  const aoSair = useSaida();
  const navigate = useNavigate();
  const aoVerRelatorios = useCallback(() => navigate(caminhos.relatorios), [navigate]);
  const cenas = dados ? cenasDaRetrospectiva(dados) : [];

  useTituloDaAba(ano);

  if (dados && cenas.length > 0) {
    return movimentoReduzido ? (
      <PaginaUnicaDoAno dados={dados} cenas={cenas} aoSair={aoSair} aoVerRelatorios={aoVerRelatorios} />
    ) : (
      <HistoriaDoAno dados={dados} cenas={cenas} aoSair={aoSair} aoVerRelatorios={aoVerRelatorios} />
    );
  }

  return (
    <MolduraRetrospectiva ano={ano} aoSair={aoSair}>
      <main id="conteudo" tabIndex={-1} className={styles.estado}>
        {erro ? (
          <EstadoVazio
            nivelTitulo={1}
            titulo="Não foi possível carregar a retrospectiva"
            descricao={erro.message}
            acao={
              <Botao variante="secondary" icone={RefreshCw} onClick={recarregar}>
                Tentar de novo
              </Botao>
            }
          />
        ) : dados ? (
          <EstadoVazio
            nivelTitulo={1}
            icone={CalendarRange}
            titulo={`Ainda não há retrospectiva de ${ano}`}
            descricao={motivoSemRetrospectiva(dados.mesesComLancamentos)}
            acao={
              <Botao icone={LayoutDashboard} onClick={() => navigate(caminhos.dashboard)}>
                Ir para o Dashboard
              </Botao>
            }
          />
        ) : (
          <div className={styles.carregando}>
            <IndicadorGiratorio tamanho={28} rotulo="Montando a retrospectiva" />
            <p>Montando o seu {ano}…</p>
          </div>
        )}
      </main>
    </MolduraRetrospectiva>
  );
}

function motivoSemRetrospectiva(meses: number): string {
  const lancados = meses === 0 ? 'nenhum mês tem' : meses === 1 ? 'só 1 mês tem' : `só ${meses} meses têm`;
  return `Ela precisa de ao menos ${MINIMO_DE_MESES_RETROSPECTIVA} meses com lançamentos, e ${lancados} receitas ou despesas.`;
}

function useSaida() {
  const navigate = useNavigate();
  const location = useLocation();
  const temHistorico = location.key !== 'default';

  return useCallback(() => {
    if (temHistorico) navigate(-1);
    else navigate(caminhos.dashboard);
  }, [navigate, temHistorico]);
}

function useTituloDaAba(ano: number) {
  useEffect(() => {
    const anterior = document.title;
    document.title = `Retrospectiva de ${ano} — ${NOME_APLICACAO}`;
    return () => {
      document.title = anterior;
    };
  }, [ano]);
}