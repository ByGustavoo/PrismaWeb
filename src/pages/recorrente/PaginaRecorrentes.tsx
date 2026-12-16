import { useCallback, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Plus, Repeat } from 'lucide-react';
import { ValorMonetario, BarraResumo } from '@/components/comum';
import { CabecalhoPagina } from '@/components/layout';
import { CartaoRecorrente, ModalDetalheRecorrente, ModalFormularioRecorrente } from '@/components/recorrente';
import { Botao, Painel, DialogoConfirmacao, EstadoVazio, BlocoCarregando } from '@/components/ui';
import { DIAS_VENCIMENTO_PROXIMO, rotuloFrequencia } from '@/constants/recorrente/recorrente';
import { useDadosAssincronos } from '@/hooks/useDadosAssincronos';
import { useCatalogo } from '@/hooks/useCatalogo';
import { useNotificacoes } from '@/providers/ProvedorNotificacoes';
import { PARAMETRO_RECORRENTE } from '@/routes/caminhos';
import { recorrenteService } from '@/services';
import type { RecorrenteRequestDTO, RecorrenteResponseDTO, ResumoRecorrentesResponseDTO, TipoRecorrente } from '@/types';
import { capitalizar, formatarRotuloVencimento } from '@/utils/formatacao';
import styles from './PaginaRecorrentes.module.css';

interface AcoesDoCartao {
  aoAbrir: (recurring: RecorrenteResponseDTO) => void;
  aoLigarLancamento: (recurring: RecorrenteResponseDTO) => void;
  aoAlternar: (recurring: RecorrenteResponseDTO) => void;
  aoExcluir: (recurring: RecorrenteResponseDTO) => void;
}

const nomeDoTipo: Record<TipoRecorrente, string> = { RECEITA: 'Receita', DESPESA: 'Despesa' };

function paraPayload(recurring: RecorrenteResponseDTO): RecorrenteRequestDTO {
  return {
    tipo: recurring.tipo,
    descricao: recurring.descricao,
    valor: recurring.valor,
    idCategoria: recurring.categoria?.id,
    frequencia: recurring.frequencia,
    proximoVencimento: recurring.proximoVencimento,
    idOrigem: recurring.idOrigem,
    situacao: recurring.situacao,
    lancarAutomaticamente: recurring.lancarAutomaticamente,
    observacoes: recurring.observacoes,
  };
}

function ativas(lista: RecorrenteResponseDTO[]): RecorrenteResponseDTO[] {
  return lista.filter((item) => item.situacao === 'ATIVO');
}

function vencimentoPorExtenso(item: RecorrenteResponseDTO): string {
  return capitalizar(formatarRotuloVencimento(item.proximoVencimento));
}

function dicaDosAumentos(summary: ResumoRecorrentesResponseDTO) {
  if (summary.aumentos === 0) return 'Nenhuma assinatura ficou mais cara';
  const subiram = ativas(summary.itens).filter((item) => item.historico?.mudanca && item.historico.mudanca.diferenca > 0);
  const quem = subiram.length === 1 && subiram[0] ? subiram[0].descricao : `${summary.aumentos} assinaturas`;
  return (
    <>
      {quem} — <ValorMonetario valor={summary.aumentoAnual} tamanho="sm" tom="negative" sinal="plus" /> por ano
    </>
  );
}

function dicaDasEntradas(receitasAtivas: number): string {
  if (receitasAtivas === 0) return 'Nenhuma receita recorrente ativa';
  return `${receitasAtivas} ${receitasAtivas === 1 ? 'receita ativa' : 'receitas ativas'}, convertidas para o mês`;
}

function useGravacaoRecorrente(editing: RecorrenteResponseDTO | null, aoSalvar: () => void, recarregar: () => void) {
  const toast = useNotificacoes();
  const [saving, setSaving] = useState(false);
  const [removing, setRemoving] = useState<RecorrenteResponseDTO | null>(null);

  const handleSubmit = async (payload: RecorrenteRequestDTO) => {
    const nome = nomeDoTipo[payload.tipo];
    setSaving(true);

    try {
      if (editing) {
        await recorrenteService.atualizar(editing.id, payload);
        toast.sucesso(`${nome} recorrente atualizada com sucesso!`, payload.descricao);
      } else {
        await recorrenteService.criar(payload);
        toast.sucesso(`${nome} recorrente cadastrada com sucesso!`, `${rotuloFrequencia[payload.frequencia]} — ${payload.descricao}`);
      }
      aoSalvar();
    } catch (submitError) {
      toast.erro(`Não foi possível salvar a ${nome.toLowerCase()} recorrente!`, submitError);
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (recurring: RecorrenteResponseDTO) => {
    const status = recurring.situacao === 'ATIVO' ? 'PAUSADO' : 'ATIVO';
    const nome = nomeDoTipo[recurring.tipo];
    setSaving(true);

    try {
      await recorrenteService.atualizar(recurring.id, { ...paraPayload(recurring), situacao: status });
      toast.sucesso(status === 'PAUSADO' ? `${nome} recorrente pausada!` : `${nome} recorrente retomada!`, recurring.descricao);
      recarregar();
    } catch (toggleError) {
      toast.erro(`Não foi possível alterar a ${nome.toLowerCase()} recorrente!`, toggleError);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!removing) return;
    const nome = nomeDoTipo[removing.tipo];
    setSaving(true);

    try {
      await recorrenteService.excluir(removing.id);
      toast.sucesso(`${nome} recorrente excluída com sucesso!`, removing.descricao);
      setRemoving(null);
      recarregar();
    } catch (deleteError) {
      toast.erro(`Não foi possível excluir a ${nome.toLowerCase()} recorrente!`, deleteError);
      setRemoving(null);
    } finally {
      setSaving(false);
    }
  };

  return { saving, removing, setRemoving, handleSubmit, handleToggle, handleDelete };
}

function EsqueletoRecorrentes() {
  return (
    <div className={styles.stack} aria-busy="true">
      <Painel espacamento="none">
        <BlocoCarregando linhas={2} altura={92} />
      </Painel>
      <Painel espacamento="none">
        <BlocoCarregando linhas={5} altura={280} />
      </Painel>
    </div>
  );
}

function ResumoDasRecorrentes({ summary }: { summary: ResumoRecorrentesResponseDTO }) {
  const items = summary.itens;
  const nextDue = ativas(items.filter((item) => item.tipo === 'DESPESA'))[0];
  const receitasAtivas = ativas(items.filter((item) => item.tipo === 'RECEITA')).length;

  return (
    <BarraResumo
      itens={[
        {
          rotulo: 'Custo mensal',
          valor: <ValorMonetario valor={summary.custoMensal} tamanho="lg" animar contarAoAparecer />,
          dica: 'Anuais e semestrais diluídas',
        },
        {
          rotulo: 'Custo por ano',
          valor: <ValorMonetario valor={summary.custoAnual} animar contarAoAparecer />,
          dica: 'Despesas ativas em 12 meses',
        },
        {
          rotulo: 'Entradas por mês',
          valor: <ValorMonetario valor={summary.receitaMensal} animar contarAoAparecer />,
          dica: dicaDasEntradas(receitasAtivas),
        },
        {
          rotulo: 'Aumentos em 12 meses',
          valor: <span className={styles.count}>{summary.aumentos}</span>,
          dica: dicaDosAumentos(summary),
        },
        {
          rotulo: 'Próximo vencimento',
          valor: nextDue ? <ValorMonetario valor={nextDue.valor} contarAoAparecer /> : <span className={styles.count}>—</span>,
          dica: nextDue ? `${nextDue.descricao} — ${vencimentoPorExtenso(nextDue)}` : 'Nenhuma despesa ativa',
        },
      ]}
    />
  );
}

function VencendoEmBreve({ vencendo }: { vencendo: RecorrenteResponseDTO[] }) {
  if (vencendo.length === 0) return null;

  return (
    <div data-onda="peca" className={styles.dueSoon} role="status">
      <span className={styles.dueSoonTitle}>
        {vencendo.length === 1 ? '1 despesa vence nos próximos' : `${vencendo.length} despesas vencem nos próximos`}{' '}
        {DIAS_VENCIMENTO_PROXIMO} dias
      </span>
      <span className={styles.dueSoonList}>
        {vencendo.map((item) => `${item.descricao} (${vencimentoPorExtenso(item)})`).join(' — ')}
      </span>
    </div>
  );
}

function SecaoDeRecorrentes({
  titulo,
  descricao,
  lista,
  acoes,
}: {
  titulo: string;
  descricao: ReactNode;
  lista: RecorrenteResponseDTO[];
  acoes: AcoesDoCartao;
}) {
  if (lista.length === 0) return null;

  return (
    <section className={styles.section}>
      <div data-onda="peca" className={styles.sectionText}>
        <h2 className={styles.sectionTitle}>{titulo}</h2>
        <span className={styles.sectionMeta}>{descricao}</span>
      </div>
      <ul className={styles.grid}>
        {lista.map((recurring) => (
          <CartaoRecorrente
            key={recurring.id}
            recorrente={recurring}
            aoAbrir={acoes.aoAbrir}
            aoLigarLancamento={acoes.aoLigarLancamento}
            aoAlternar={acoes.aoAlternar}
            aoExcluir={acoes.aoExcluir}
          />
        ))}
      </ul>
    </section>
  );
}

function ConteudoDaExclusao({ removing }: { removing: RecorrenteResponseDTO }) {
  return (
    <>
      <strong className={styles.confirmTitle}>{removing.descricao}</strong>
      <span className={styles.confirmMeta}>
        {rotuloFrequencia[removing.frequencia]} — {removing.nomeOrigem}
      </span>
      <ValorMonetario valor={removing.valor} />
    </>
  );
}

function useDetalheDaRecorrente(items: RecorrenteResponseDTO[], carregado: boolean) {
  const [searchParams, setSearchParams] = useSearchParams();
  const [detailId, setDetailId] = useState<string | null>(null);
  const [pedido, setPedido] = useState<string | null>(null);

  useEffect(() => {
    const requested = searchParams.get(PARAMETRO_RECORRENTE);
    if (!requested) return;
    setPedido(requested);
    setSearchParams({}, { replace: true });
  }, [searchParams, setSearchParams]);

  useEffect(() => {
    if (!pedido || !carregado) return;
    if (items.some((item) => item.id === pedido)) setDetailId(pedido);
    setPedido(null);
  }, [pedido, carregado, items]);

  const detalhe = detailId ? (items.find((item) => item.id === detailId) ?? null) : null;

  return { detalhe, abrir: (recurring: RecorrenteResponseDTO) => setDetailId(recurring.id), fechar: () => setDetailId(null) };
}

export function PaginaRecorrentes() {
  const [editing, setEditing] = useState<RecorrenteResponseDTO | null>(null);
  const [creating, setCreating] = useState(false);

  const fetchData = useCallback((signal: AbortSignal) => recorrenteService.buscarResumo(signal), []);
  const { dados: summary, carregando, erro, recarregar } = useDadosAssincronos(fetchData);
  const { categorias: categories, origens: sources } = useCatalogo();

  const items = useMemo(() => summary?.itens ?? [], [summary]);
  const incomes = useMemo(() => items.filter((item) => item.tipo === 'RECEITA'), [items]);
  const subscriptions = useMemo(() => items.filter((item) => item.tipo === 'DESPESA' && item.assinatura), [items]);
  const expenses = useMemo(() => items.filter((item) => item.tipo === 'DESPESA' && !item.assinatura), [items]);
  const detalhe = useDetalheDaRecorrente(items, summary !== null);

  const closeForm = () => {
    setCreating(false);
    setEditing(null);
  };

  const gravacao = useGravacaoRecorrente(
    editing,
    () => {
      closeForm();
      recarregar();
    },
    recarregar,
  );

  const acoes: AcoesDoCartao = {
    aoAbrir: detalhe.abrir,
    aoLigarLancamento: (recurring) => setEditing({ ...recurring, lancarAutomaticamente: true }),
    aoAlternar: gravacao.handleToggle,
    aoExcluir: gravacao.setRemoving,
  };
  const subscriptionsCost = ativas(subscriptions).reduce((total, item) => total + item.custoAnual, 0);
  const removing = gravacao.removing;

  return (
    <>
      <CabecalhoPagina
        titulo="Recorrentes"
        descricao="O que entra e o que sai todo mês, quanto soma e quando acontece"
        acoes={
          <Botao tamanho="sm" icone={Plus} onClick={() => setCreating(true)}>
            Nova recorrente
          </Botao>
        }
      />

      {carregando && !summary ? (
        <EsqueletoRecorrentes />
      ) : erro ? (
        <Painel espacamento="none">
          <EstadoVazio
            titulo="Não foi possível carregar as recorrentes"
            descricao={erro.message}
            acao={
              <Botao variante="secondary" onClick={recarregar}>
                Tentar de novo
              </Botao>
            }
          />
        </Painel>
      ) : !summary || items.length === 0 ? (
        <Painel espacamento="none">
          <EstadoVazio
            icone={Repeat}
            titulo="Nenhuma recorrente"
            descricao="Cadastre salário, aluguel, assinaturas e contas fixas para saber quanto entra e quanto sai por mês e ver a previsão dos próximos meses."
            acao={
              <Botao icone={Plus} onClick={() => setCreating(true)}>
                Nova recorrente
              </Botao>
            }
          />
        </Painel>
      ) : (
        <div className={`${styles.stack} refreshing`} aria-busy={carregando}>
          <ResumoDasRecorrentes summary={summary} />
          <VencendoEmBreve vencendo={summary.vencendoEmBreve} />
          <SecaoDeRecorrentes titulo="Receitas" descricao="Salário, vales e o que chega sempre na mesma data" lista={incomes} acoes={acoes} />
          <SecaoDeRecorrentes
            titulo="Assinaturas"
            descricao={
              <>
                O valor de cada cobrança ao longo do tempo — <ValorMonetario valor={subscriptionsCost} tamanho="sm" /> por ano nas ativas
              </>
            }
            lista={subscriptions}
            acoes={acoes}
          />
          <SecaoDeRecorrentes titulo="Despesas" descricao="Contas fixas e o resto do mês" lista={expenses} acoes={acoes} />
        </div>
      )}

      <ModalDetalheRecorrente
        recorrente={detalhe.detalhe}
        salvando={gravacao.saving}
        aoFechar={detalhe.fechar}
        aoEditar={(recurring) => {
          detalhe.fechar();
          setEditing(recurring);
        }}
        aoExcluir={(recurring) => {
          detalhe.fechar();
          gravacao.setRemoving(recurring);
        }}
        aoAlternar={gravacao.handleToggle}
      />

      <ModalFormularioRecorrente
        aberto={creating || editing !== null}
        recorrente={editing}
        categorias={categories}
        origens={sources}
        salvando={gravacao.saving}
        aoEnviar={gravacao.handleSubmit}
        aoFechar={closeForm}
      />

      <DialogoConfirmacao
        aberto={removing !== null}
        titulo={removing ? `Excluir ${nomeDoTipo[removing.tipo].toLowerCase()} recorrente` : 'Excluir recorrente'}
        descricao={
          removing?.tipo === 'RECEITA'
            ? 'Os próximos recebimentos deixam de ser lançados. Os lançamentos que já aconteceram continuam no histórico.'
            : 'Ela sai da previsão dos próximos meses. Os lançamentos que já aconteceram continuam no histórico.'
        }
        rotuloConfirmar="Excluir"
        carregando={gravacao.saving}
        aoConfirmar={gravacao.handleDelete}
        aoCancelar={() => gravacao.setRemoving(null)}
      >
        {removing ? <ConteudoDaExclusao removing={removing} /> : null}
      </DialogoConfirmacao>
    </>
  );
}
