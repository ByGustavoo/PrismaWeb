import { useCallback, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CreditCard as CreditCardIcon, Plus } from 'lucide-react';
import { ModalFormularioCartao, BlocoCartao } from '@/components/cartao';
import { ValorMonetario, BarraResumo } from '@/components/comum';
import { CabecalhoPagina } from '@/components/layout';
import { Botao, Painel, DialogoConfirmacao, EstadoVazio, BlocoCarregando } from '@/components/ui';
import { rotuloTipoCartao, ehCartaoCredito, limiteComprometido, limiteDisponivel } from '@/constants/cartao/cartao';
import type { CartaoCredito } from '@/constants/cartao/cartao';
import { filtroFaturasAtuais } from '@/constants/fatura/fatura';
import { useDadosAssincronos } from '@/hooks/useDadosAssincronos';
import { useNotificacoes } from '@/providers/ProvedorNotificacoes';
import { useTelas } from '@/providers/ProvedorTelas';
import { PARAMETRO_CARTAO, caminhos } from '@/routes/caminhos';
import { cartaoService, contaService, faturaService } from '@/services';
import type { CartaoRequestDTO, CartaoResponseDTO as CardModel, FaturaCartaoResponseDTO } from '@/types';
import styles from './PaginaCartoes.module.css';

interface ResumoCartoes {
  used: number;
  available: number;
  openTotal: number;
}

interface AcoesDoBloco {
  faturas: Map<string, FaturaCartaoResponseDTO>;
  saldosDasContas: Map<string, number>;
  aoEditar: (card: CardModel) => void;
  aoExcluir: (card: CardModel) => void;
  aoAbrirFaturas?: (card: CardModel) => void;
}

function faturaAtualPorCartao(invoices: FaturaCartaoResponseDTO[]): Map<string, FaturaCartaoResponseDTO> {
  const map = new Map<string, FaturaCartaoResponseDTO>();
  for (const invoice of invoices) {
    if (invoice.situacao !== 'ABERTA' && invoice.situacao !== 'FECHADA') continue;
    const existing = map.get(invoice.idCartao);
    if (!existing || invoice.dataVencimento < existing.dataVencimento) map.set(invoice.idCartao, invoice);
  }
  return map;
}

function resumoDosCartoes(creditCards: CartaoCredito[], currentInvoices: Map<string, FaturaCartaoResponseDTO>): ResumoCartoes {
  const openTotal = [...currentInvoices.values()].reduce((sum, invoice) => sum + invoice.valorRestante, 0);
  return { used: limiteComprometido(creditCards), available: limiteDisponivel(creditCards), openTotal };
}

function useCartoesEContas() {
  const fetchCards = useCallback(
    (signal: AbortSignal) => Promise.all([cartaoService.listar(signal), faturaService.listar(filtroFaturasAtuais(), signal)]),
    [],
  );
  const fetchAccounts = useCallback((signal: AbortSignal) => contaService.listar(signal), []);

  const cartoes = useDadosAssincronos(fetchCards);
  const contas = useDadosAssincronos(fetchAccounts);
  const recarregarCartoes = cartoes.recarregar;
  const recarregarContas = contas.recarregar;

  const recarregar = useCallback(() => {
    if (cartoes.erro) recarregarCartoes();
    if (contas.erro) recarregarContas();
  }, [cartoes.erro, contas.erro, recarregarCartoes, recarregarContas]);

  const cards = useMemo(() => cartoes.dados?.[0] ?? [], [cartoes.dados]);
  const invoices = useMemo(() => cartoes.dados?.[1] ?? [], [cartoes.dados]);
  const accounts = useMemo(() => contas.dados ?? [], [contas.dados]);

  return {
    cards,
    invoices,
    accounts,
    carregou: cartoes.dados !== null && contas.dados !== null,
    carregando: cartoes.carregando || contas.carregando,
    erro: cartoes.erro ?? contas.erro,
    recarregar,
    recarregarCartoes,
  };
}

function useGravacaoCartao(editing: CardModel | null, aoSalvar: () => void, recarregar: () => void) {
  const toast = useNotificacoes();
  const [saving, setSaving] = useState(false);
  const [removing, setRemoving] = useState<CardModel | null>(null);

  const handleSubmit = async (payload: CartaoRequestDTO) => {
    setSaving(true);

    try {
      if (editing) {
        await cartaoService.atualizar(editing.id, payload);
        toast.sucesso('Cartão atualizado com sucesso!', payload.nome);
      } else {
        await cartaoService.criar(payload);
        toast.sucesso('Cartão cadastrado com sucesso!', payload.nome);
      }
      aoSalvar();
    } catch (submitError) {
      toast.erro('Não foi possível salvar o cartão!', submitError);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!removing) return;
    setSaving(true);

    try {
      await cartaoService.excluir(removing.id);
      toast.sucesso('Cartão excluído com sucesso!', removing.nome);
      setRemoving(null);
      recarregar();
    } catch (deleteError) {
      toast.erro('Não foi possível excluir o cartão!', deleteError);
      setRemoving(null);
    } finally {
      setSaving(false);
    }
  };

  return { saving, removing, setRemoving, handleSubmit, handleDelete };
}

function EsqueletoCartoes() {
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

function ResumoDosCartoes({ summary }: { summary: ResumoCartoes }) {
  return (
    <BarraResumo
      itens={[
        {
          rotulo: 'Limite disponível',
          valor: <ValorMonetario valor={summary.available} tamanho="lg" contarAoAparecer />,
          dica: 'Somando os cartões de crédito ativos',
        },
        {
          rotulo: 'Limite comprometido',
          valor: <ValorMonetario valor={summary.used} tom="muted" contarAoAparecer />,
          dica: 'Faturas em aberto e parcelas a vencer',
        },
        {
          rotulo: 'Faturas atuais',
          valor: <ValorMonetario valor={summary.openTotal} tom="muted" contarAoAparecer />,
          dica: 'O que falta pagar dos ciclos em aberto',
        },
      ]}
    />
  );
}

function SecaoDeCartoes({ titulo, cartoes, acoes }: { titulo: string; cartoes: CardModel[]; acoes: AcoesDoBloco }) {
  if (cartoes.length === 0) return null;

  return (
    <section className={styles.section}>
      <h2 className={styles.sectionTitle}>{titulo}</h2>
      <ul className={styles.grid}>
        {cartoes.map((card) => (
          <BlocoCartao
            key={card.id}
            cartao={card}
            fatura={acoes.faturas.get(card.id)}
            saldoConta={card.idConta ? acoes.saldosDasContas.get(card.idConta) : undefined}
            aoEditar={acoes.aoEditar}
            aoExcluir={acoes.aoExcluir}
            {...(acoes.aoAbrirFaturas ? { aoAbrirFaturas: acoes.aoAbrirFaturas } : {})}
          />
        ))}
      </ul>
    </section>
  );
}

function ConteudoDaExclusao({ removing }: { removing: CardModel }) {
  return (
    <>
      <strong className={styles.confirmTitle}>{removing.nome}</strong>
      <span className={styles.confirmMeta}>
        {removing.instituicao} — {rotuloTipoCartao[removing.tipo]}
      </span>
    </>
  );
}

export function PaginaCartoes() {
  const [editing, setEditing] = useState<CardModel | null>(null);
  const [creating, setCreating] = useState(false);
  const navigate = useNavigate();
  const { estaOculto } = useTelas();

  const { cards, invoices, accounts, carregou, carregando, erro, recarregar, recarregarCartoes } = useCartoesEContas();

  const currentInvoices = useMemo(() => faturaAtualPorCartao(invoices), [invoices]);
  const creditCards = useMemo(() => cards.filter(ehCartaoCredito), [cards]);
  const otherCards = useMemo(() => cards.filter((card) => card.tipo !== 'CREDITO'), [cards]);
  const summary = useMemo(() => resumoDosCartoes(creditCards, currentInvoices), [creditCards, currentInvoices]);

  const closeForm = () => {
    setCreating(false);
    setEditing(null);
  };

  const gravacao = useGravacaoCartao(
    editing,
    () => {
      closeForm();
      recarregarCartoes();
    },
    recarregarCartoes,
  );

  const acoes: AcoesDoBloco = {
    faturas: currentInvoices,
    saldosDasContas: new Map(accounts.map((account) => [account.id, account.saldo])),
    aoEditar: setEditing,
    aoExcluir: gravacao.setRemoving,
    ...(estaOculto(caminhos.faturas)
      ? {}
      : { aoAbrirFaturas: (card: CardModel) => navigate(`${caminhos.faturas}?${PARAMETRO_CARTAO}=${card.id}`) }),
  };

  return (
    <>
      <CabecalhoPagina
        titulo="Cartões"
        descricao="Limites, faturas e saldos dos seus cartões"
        acoes={
          <Botao tamanho="sm" icone={Plus} onClick={() => setCreating(true)}>
            Novo cartão
          </Botao>
        }
      />

      {carregando && !carregou ? (
        <EsqueletoCartoes />
      ) : erro ? (
        <Painel espacamento="none">
          <EstadoVazio
            titulo="Não foi possível carregar os cartões"
            descricao={erro.message}
            acao={
              <Botao variante="secondary" onClick={recarregar}>
                Tentar de novo
              </Botao>
            }
          />
        </Painel>
      ) : cards.length === 0 ? (
        <Painel espacamento="none">
          <EstadoVazio
            icone={CreditCardIcon}
            titulo="Nenhum cartão cadastrado"
            descricao="Cadastre um cartão de crédito, débito ou vale para acompanhar limites, faturas e saldos."
            acao={
              <Botao icone={Plus} onClick={() => setCreating(true)}>
                Novo cartão
              </Botao>
            }
          />
        </Painel>
      ) : (
        <div className={`${styles.stack} refreshing`} aria-busy={carregando}>
          {creditCards.length > 0 ? <ResumoDosCartoes summary={summary} /> : null}
          <SecaoDeCartoes titulo="Cartões de crédito" cartoes={creditCards} acoes={acoes} />
          <SecaoDeCartoes titulo="Débito e vales" cartoes={otherCards} acoes={acoes} />
        </div>
      )}

      <ModalFormularioCartao
        aberto={creating || editing !== null}
        cartao={editing}
        contas={accounts}
        salvando={gravacao.saving}
        aoEnviar={gravacao.handleSubmit}
        aoFechar={closeForm}
      />

      <DialogoConfirmacao
        aberto={gravacao.removing !== null}
        titulo="Excluir cartão"
        descricao="Esta ação não pode ser desfeita."
        rotuloConfirmar="Excluir"
        carregando={gravacao.saving}
        aoConfirmar={gravacao.handleDelete}
        aoCancelar={() => gravacao.setRemoving(null)}
      >
        {gravacao.removing ? <ConteudoDaExclusao removing={gravacao.removing} /> : null}
      </DialogoConfirmacao>
    </>
  );
}
