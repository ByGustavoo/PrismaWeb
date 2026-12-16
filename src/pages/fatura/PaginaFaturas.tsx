import { useCallback, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CreditCard, Receipt } from 'lucide-react';
import { ehVencidaRecente } from '@/components/fatura/aparencia';
import { ValorMonetario, BarraResumo } from '@/components/comum';
import { ModalDetalheFatura, DestaqueFatura, LinhaFatura } from '@/components/fatura';
import { CabecalhoPagina } from '@/components/layout';
import { Botao, Painel, EstadoVazio, BlocoCarregando, CampoSelecao } from '@/components/ui';
import { ehCartaoCredito, TODOS_CARTOES } from '@/constants/cartao/cartao';
import { dentroDosProximosMeses, dentroDosUltimosMeses, filtroFaturasDesde } from '@/constants/fatura/fatura';
import { useDadosAssincronos } from '@/hooks/useDadosAssincronos';
import { PARAMETRO_CARTAO, PARAMETRO_FATURA } from '@/routes/caminhos';
import { cartaoService, faturaService } from '@/services';
import type { CartaoResponseDTO, FaturaCartaoResponseDTO, Opcao } from '@/types';
import { chaveMesPorDeslocamento, hojeISO } from '@/utils/data';
import { capitalizar, formatarRotuloVencimento } from '@/utils/formatacao';
import styles from './PaginaFaturas.module.css';

interface GruposDeFaturas {
  toPay: FaturaCartaoResponseDTO[];
  current: FaturaCartaoResponseDTO[];
  upcoming: FaturaCartaoResponseDTO[];
  past: FaturaCartaoResponseDTO[];
}

interface ResumoFaturas {
  toPay: number;
  current: number;
  upcoming: number;
  upcomingCount: number;
  nextDue: string | undefined;
}

interface SecaoDeLinhasProps {
  titulo: string;
  faturas: FaturaCartaoResponseDTO[];
  opcoes: Opcao[];
  janela: string;
  rotuloJanela: string;
  vazio: ReactNode;
  aoMudarJanela: (janela: string) => void;
  aoAbrir: (fatura: FaturaCartaoResponseDTO) => void;
}

const TODOS_MESES = 'all';

const opcoesJanelaProximas: Opcao[] = [
  { valor: '3', rotulo: 'Próximos 3 meses' },
  { valor: '6', rotulo: 'Próximos 6 meses' },
  { valor: TODOS_MESES, rotulo: 'Todas as futuras' },
];

const opcoesJanelaAnteriores: Opcao[] = [
  { valor: '3', rotulo: 'Últimos 3 meses' },
  { valor: '6', rotulo: 'Últimos 6 meses' },
  { valor: TODOS_MESES, rotulo: 'Todas as anteriores' },
];

function quantidadeDeMeses(range: string): number | null {
  return range === TODOS_MESES ? null : Number(range);
}

function rotuloQuantidade(count: number): string {
  return `${count} ${count === 1 ? 'fatura' : 'faturas'}`;
}

function somarTotal(list: FaturaCartaoResponseDTO[]): number {
  return list.reduce((total, item) => total + item.total, 0);
}

function somarRestante(list: FaturaCartaoResponseDTO[]): number {
  return list.reduce((total, item) => total + item.valorRestante, 0);
}

function gruposDeFaturas(invoices: FaturaCartaoResponseDTO[], today: string): GruposDeFaturas {
  return {
    toPay: invoices.filter((item) => item.situacao === 'FECHADA' || ehVencidaRecente(item, today)),
    current: invoices.filter((item) => item.situacao === 'ABERTA'),
    upcoming: invoices.filter((item) => item.situacao === 'FUTURA'),
    past: invoices
      .filter((item) => item.situacao === 'PAGA' || (item.situacao === 'VENCIDA' && !ehVencidaRecente(item, today)))
      .slice()
      .reverse(),
  };
}

function resumoDasFaturas(groups: GruposDeFaturas): ResumoFaturas {
  return {
    toPay: somarRestante(groups.toPay),
    current: somarRestante(groups.current),
    upcoming: somarRestante(groups.upcoming),
    upcomingCount: groups.upcoming.length,
    nextDue: groups.toPay[0]?.dataVencimento,
  };
}

function opcoesDeCartao(creditCards: CartaoResponseDTO[]): Opcao[] {
  return [{ valor: TODOS_CARTOES, rotulo: 'Todos' }, ...creditCards.map((card) => ({ valor: card.id, rotulo: card.nome }))];
}

function useFaturasECartoes(pastRange: string) {
  const fetchInvoices = useCallback(
    (signal: AbortSignal) => faturaService.listar(filtroFaturasDesde(quantidadeDeMeses(pastRange)), signal),
    [pastRange],
  );
  const fetchCards = useCallback((signal: AbortSignal) => cartaoService.listar(signal), []);

  const faturas = useDadosAssincronos(fetchInvoices, [pastRange]);
  const cartoes = useDadosAssincronos(fetchCards);
  const recarregarFaturas = faturas.recarregar;
  const recarregarCartoes = cartoes.recarregar;

  const recarregar = useCallback(() => {
    if (faturas.erro) recarregarFaturas();
    if (cartoes.erro) recarregarCartoes();
  }, [faturas.erro, cartoes.erro, recarregarFaturas, recarregarCartoes]);

  return {
    faturas: faturas.dados,
    cartoes: cartoes.dados,
    carregou: faturas.dados !== null && cartoes.dados !== null,
    carregando: faturas.carregando || cartoes.carregando,
    erro: faturas.erro ?? cartoes.erro,
    recarregar,
    recarregarFaturas,
  };
}

function useFaturaPedida(faturas: FaturaCartaoResponseDTO[] | null, setCardId: (id: string) => void, abrir: (fatura: FaturaCartaoResponseDTO | null) => void) {
  const [searchParams, setSearchParams] = useSearchParams();
  const [requestedInvoiceId, setRequestedInvoiceId] = useState<string | null>(null);

  useEffect(() => {
    const requestedCard = searchParams.get(PARAMETRO_CARTAO);
    const requestedInvoice = searchParams.get(PARAMETRO_FATURA);
    if (!requestedCard && !requestedInvoice) return;
    if (requestedCard) setCardId(requestedCard);
    if (requestedInvoice) setRequestedInvoiceId(requestedInvoice);
    setSearchParams({}, { replace: true });
  }, [searchParams, setSearchParams, setCardId]);

  useEffect(() => {
    if (!requestedInvoiceId || !faturas) return;
    abrir(faturas.find((invoice) => invoice.id === requestedInvoiceId) ?? null);
    setRequestedInvoiceId(null);
  }, [requestedInvoiceId, faturas, abrir]);
}

function EsqueletoFaturas() {
  return (
    <div className={styles.stack} aria-busy="true">
      <Painel espacamento="none">
        <BlocoCarregando linhas={2} altura={92} />
      </Painel>
      <Painel espacamento="none">
        <BlocoCarregando linhas={5} altura={300} />
      </Painel>
    </div>
  );
}

function ResumoDasFaturas({ summary }: { summary: ResumoFaturas }) {
  return (
    <BarraResumo
      itens={[
        {
          rotulo: 'A pagar agora',
          valor: <ValorMonetario valor={summary.toPay} tamanho="lg" contarAoAparecer />,
          dica: summary.nextDue ? capitalizar(formatarRotuloVencimento(summary.nextDue)) : 'Nenhuma fatura fechada',
        },
        {
          rotulo: 'Ciclo em aberto',
          valor: <ValorMonetario valor={summary.current} tom="muted" contarAoAparecer />,
          dica: 'Ainda acumulando compras',
        },
        {
          rotulo: 'Já comprometido',
          valor: <ValorMonetario valor={summary.upcoming} tom="muted" contarAoAparecer />,
          dica: `${summary.upcomingCount} ${summary.upcomingCount === 1 ? 'fatura futura' : 'faturas futuras'}`,
        },
      ]}
    />
  );
}

function SecaoDeDestaques({
  titulo,
  descricao,
  faturas,
  aoAbrir,
}: {
  titulo: string;
  descricao: string;
  faturas: FaturaCartaoResponseDTO[];
  aoAbrir: (fatura: FaturaCartaoResponseDTO) => void;
}) {
  if (faturas.length === 0) return null;

  return (
    <section className={styles.section}>
      <div data-onda="peca" className={styles.sectionHeader}>
        <div className={styles.sectionText}>
          <h2 className={styles.sectionTitle}>{titulo}</h2>
          <span className={styles.sectionMeta}>{descricao}</span>
        </div>
      </div>
      <div className={styles.highlights}>
        {faturas.map((invoice) => (
          <DestaqueFatura key={invoice.id} fatura={invoice} aoAbrir={aoAbrir} />
        ))}
      </div>
    </section>
  );
}

function SecaoDeLinhas({ titulo, faturas, opcoes, janela, rotuloJanela, vazio, aoMudarJanela, aoAbrir }: SecaoDeLinhasProps) {
  return (
    <section className={styles.section}>
      <div data-onda="peca" className={styles.sectionHeader}>
        <div className={styles.sectionText}>
          <h2 className={styles.sectionTitle}>{titulo}</h2>
          <span className={styles.sectionMeta}>
            {rotuloQuantidade(faturas.length)}
            <span className={styles.separator} aria-hidden="true">
              —
            </span>
            Total <ValorMonetario valor={somarTotal(faturas)} tamanho="sm" tom="muted" />
          </span>
        </div>
        <CampoSelecao
          className={styles.rangeFilter}
          larguraPelaMaiorOpcao
          opcoes={opcoes}
          value={janela}
          onChange={aoMudarJanela}
          aria-label={rotuloJanela}
        />
      </div>
      {faturas.length > 0 ? (
        <ul className={styles.rows}>
          {faturas.map((invoice) => (
            <LinhaFatura key={invoice.id} fatura={invoice} aoAbrir={aoAbrir} />
          ))}
        </ul>
      ) : (
        <p className={styles.sectionEmpty}>{vazio}</p>
      )}
    </section>
  );
}

export function PaginaFaturas() {
  const [cardId, setCardId] = useState<string>(TODOS_CARTOES);
  const [upcomingRange, setUpcomingRange] = useState('3');
  const [pastRange, setPastRange] = useState('3');
  const [openInvoice, setOpenInvoice] = useState<FaturaCartaoResponseDTO | null>(null);

  const { faturas, cartoes, carregou, carregando, erro, recarregar, recarregarFaturas } = useFaturasECartoes(pastRange);
  useFaturaPedida(faturas, setCardId, setOpenInvoice);

  const allInvoices = useMemo(() => faturas ?? [], [faturas]);
  const creditCards = useMemo(() => (cartoes ?? []).filter(ehCartaoCredito), [cartoes]);
  const cardOptions = useMemo(() => opcoesDeCartao(creditCards), [creditCards]);

  const invoices = useMemo(
    () => (cardId === TODOS_CARTOES ? allInvoices : allInvoices.filter((invoice) => invoice.idCartao === cardId)),
    [allInvoices, cardId],
  );
  const groups = useMemo(() => gruposDeFaturas(invoices, hojeISO()), [invoices]);
  const summary = useMemo(() => resumoDasFaturas(groups), [groups]);

  const thisMonth = chaveMesPorDeslocamento(0);

  const visibleUpcoming = useMemo(
    () => groups.upcoming.filter((invoice) => dentroDosProximosMeses(invoice.mes, thisMonth, quantidadeDeMeses(upcomingRange))),
    [groups.upcoming, thisMonth, upcomingRange],
  );

  const visiblePast = useMemo(
    () => groups.past.filter((invoice) => dentroDosUltimosMeses(invoice.mes, thisMonth, quantidadeDeMeses(pastRange))),
    [groups.past, thisMonth, pastRange],
  );

  return (
    <>
      <CabecalhoPagina
        titulo="Faturas"
        descricao="O ciclo em aberto, o que ainda vem e o que já foi pago"
        acoes={
          carregou && !erro && creditCards.length > 1 ? (
            <CampoSelecao
              className={styles.filter}
              larguraPelaMaiorOpcao
              tamanho="sm"
              prefixo="Cartão:"
              icone={CreditCard}
              opcoes={cardOptions}
              value={cardId}
              onChange={setCardId}
              aria-label="Filtrar faturas por cartão"
            />
          ) : null
        }
      />

      {carregando && !carregou ? (
        <EsqueletoFaturas />
      ) : erro ? (
        <Painel espacamento="none">
          <EstadoVazio
            titulo="Não foi possível carregar as faturas"
            descricao={erro.message}
            acao={
              <Botao variante="secondary" onClick={recarregar}>
                Tentar de novo
              </Botao>
            }
          />
        </Painel>
      ) : creditCards.length === 0 ? (
        <Painel espacamento="none">
          <EstadoVazio
            icone={CreditCard}
            titulo="Nenhum cartão de crédito cadastrado"
            descricao="Faturas nascem de um cartão de crédito. Cadastre um em Cartões para acompanhar fechamento, vencimento e compras."
          />
        </Painel>
      ) : (
        <div className={`${styles.stack} refreshing`} aria-busy={carregando}>
          <ResumoDasFaturas summary={summary} />

          {invoices.length === 0 ? (
            <Painel espacamento="none">
              <EstadoVazio
                icone={Receipt}
                titulo="Nenhuma fatura para este cartão"
                descricao="Assim que houver uma compra, a fatura do ciclo aparece aqui."
              />
            </Painel>
          ) : null}

          <SecaoDeDestaques
            titulo="A pagar"
            descricao="Ciclo fechado, aguardando pagamento"
            faturas={groups.toPay}
            aoAbrir={setOpenInvoice}
          />
          <SecaoDeDestaques
            titulo="Fatura atual"
            descricao="Ciclo em andamento, ainda aceita compras"
            faturas={groups.current}
            aoAbrir={setOpenInvoice}
          />

          {groups.upcoming.length > 0 ? (
            <SecaoDeLinhas
              titulo="Próximas faturas"
              faturas={visibleUpcoming}
              opcoes={opcoesJanelaProximas}
              janela={upcomingRange}
              rotuloJanela="Período das próximas faturas"
              vazio={
                <>
                  Nenhuma fatura futura nesse período. As {groups.upcoming.length} restantes aparecem em &ldquo;Todas as
                  futuras&rdquo;.
                </>
              }
              aoMudarJanela={setUpcomingRange}
              aoAbrir={setOpenInvoice}
            />
          ) : null}

          {groups.past.length > 0 ? (
            <SecaoDeLinhas
              titulo="Faturas anteriores"
              faturas={visiblePast}
              opcoes={opcoesJanelaAnteriores}
              janela={pastRange}
              rotuloJanela="Período das faturas anteriores"
              vazio={
                <>
                  Nenhuma fatura nesse período. As {groups.past.length} anteriores aparecem em &ldquo;Todas as
                  anteriores&rdquo;.
                </>
              }
              aoMudarJanela={setPastRange}
              aoAbrir={setOpenInvoice}
            />
          ) : null}
        </div>
      )}

      <ModalDetalheFatura fatura={openInvoice} aoAlterar={recarregarFaturas} aoFechar={() => setOpenInvoice(null)} />
    </>
  );
}
