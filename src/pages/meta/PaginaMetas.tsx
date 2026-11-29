import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Plus, ShoppingBag } from 'lucide-react';
import { ValorMonetario, BarraResumo, ResultadoFiltros } from '@/components/comum';
import {
  CartaoMeta,
  ModalDetalheMeta,
  FiltrosMetas,
  ModalFormularioMeta,
  aplicarConsultaMeta,
  consultaMetaVazia,
  temFiltrosMetaAtivos,
  tomPreco,
  classeTendenciaPreco,
  iconeTendenciaPreco,
  rotuloResultadoMetas,
} from '@/components/meta';
import type { ResultadoFormularioMeta, ConsultaMeta } from '@/components/meta';
import { CabecalhoPagina } from '@/components/layout';
import { Botao, Painel, DialogoConfirmacao, EstadoVazio, BlocoCarregando } from '@/components/ui';
import { notificacaoSituacaoMeta } from '@/constants/meta/meta';
import { useDadosAssincronos } from '@/hooks/useDadosAssincronos';
import { useFiltrosEmpilhados } from '@/hooks/useConsultaMidia';
import { useAvisos } from '@/providers/ProvedorAvisos';
import { useNotificacoes } from '@/providers/ProvedorNotificacoes';
import { PARAMETRO_META } from '@/routes/caminhos';
import { metaService } from '@/services';
import type { AcompanhamentoMetaDTO, MetaDTO, SalvarMetaPrecoDTO, SituacaoMeta, Tendencia } from '@/types';
import { formatarMoeda, formatarPercentual } from '@/utils/formatacao';
import { juntarClasses } from '@/utils/juntarClasses';
import styles from './PaginaMetas.module.css';

const ESPERA_CHAMADO_ANTES_DO_DETALHE_MS = 360;

function movimentoReduzido(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function tendenciaTotal(change: number, base: number): Tendencia {
  if (base <= 0 || Math.abs(change / base) <= 0.005) return 'ESTAVEL';
  return change > 0 ? 'ALTA' : 'BAIXA';
}

export function PaginaMetas() {
  const [query, setQuery] = useState<ConsultaMeta>(consultaMetaVazia);
  const [creating, setCreating] = useState(false);
  const filtrosEmpilhados = useFiltrosEmpilhados();
  const newGoalButton = (
    <Botao tamanho="sm" icone={Plus} onClick={() => setCreating(true)}>
      Nova meta
    </Botao>
  );
  const [editing, setEditing] = useState<MetaDTO | null>(null);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [detailOrigin, setDetailOrigin] = useState<DOMRect | null>(null);
  const [arrivingId, setArrivingId] = useState<string | null>(null);
  const [calledId, setCalledId] = useState<string | null>(null);
  const gridRef = useRef<HTMLUListElement>(null);
  const [focusPriceForm, setFocusPriceForm] = useState(false);
  const [removing, setRemoving] = useState<AcompanhamentoMetaDTO | null>(null);
  const [saving, setSaving] = useState(false);
  const toast = useNotificacoes();
  const { atualizarAvisos } = useAvisos();
  const [searchParams, setSearchParams] = useSearchParams();
  const searchRef = useRef<HTMLInputElement>(null);

  const limparFiltros = () => {
    setQuery(consultaMetaVazia);
    searchRef.current?.focus();
  };

  useEffect(() => {
    const requested = searchParams.get(PARAMETRO_META);
    if (!requested) return;
    setDetailId(null);
    setDetailOrigin(null);
    setCalledId(null);
    setArrivingId(requested);
    setFocusPriceForm(true);
    setSearchParams({}, { replace: true });
  }, [searchParams, setSearchParams]);

  const fetchData = useCallback((signal: AbortSignal) => metaService.listar({}, signal), []);
  const { dados, carregando, erro, recarregar } = useDadosAssincronos(fetchData);

  const items = useMemo(() => dados?.itens ?? [], [dados]);
  const visible = useMemo(() => aplicarConsultaMeta(items, query), [items, query]);

  useEffect(() => {
    if (!arrivingId || !dados) return;

    const card = gridRef.current?.querySelector<HTMLElement>(`[data-meta-id="${CSS.escape(arrivingId)}"]`);
    if (!card || movimentoReduzido()) {
      setArrivingId(null);
      setDetailId(arrivingId);
      return;
    }

    let cancelled = false;
    let timer = 0;
    const entrances = card.getAnimations().map((animation) => animation.finished.catch(() => undefined));

    void Promise.all(entrances).then(() => {
      if (cancelled) return;
      card.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      setCalledId(arrivingId);

      timer = window.setTimeout(() => {
        card.querySelector<HTMLButtonElement>('button')?.focus({ preventScroll: true });
        setDetailOrigin(card.getBoundingClientRect());
        setDetailId(arrivingId);
        setArrivingId(null);
      }, ESPERA_CHAMADO_ANTES_DO_DETALHE_MS);
    });

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [arrivingId, dados]);

  const detail = useMemo(
    () => (detailId ? items.find((item) => item.meta.id === detailId) ?? null : null),
    [detailId, items],
  );

  const formOpen = creating || editing !== null;

  const closeForm = () => {
    setCreating(false);
    setEditing(null);
  };

  const closeDetail = () => {
    setDetailId(null);
    setDetailOrigin(null);
    setCalledId(null);
  };

  const openDetail = (tracking: AcompanhamentoMetaDTO, focusPrice = false) => {
    setArrivingId(null);
    setCalledId(null);
    setDetailOrigin(null);
    setDetailId(tracking.meta.id);
    setFocusPriceForm(focusPrice);
  };

  const handleSubmit = async (result: ResultadoFormularioMeta) => {
    setSaving(true);

    try {
      if (result.modo === 'update' && editing) {
        await metaService.atualizar(editing.id, result.dados);
        toast.sucesso('Meta atualizada com sucesso!', result.dados.nome);
      } else if (result.modo === 'create') {
        await metaService.criar(result.dados);
        toast.sucesso('Meta cadastrada com sucesso!', result.dados.nome);
      }
      closeForm();
      recarregar();
    } catch (submitError) {
      toast.erro('Não foi possível salvar a meta.', submitError);
    } finally {
      setSaving(false);
    }
  };

  const handleAddPrice = async (tracking: AcompanhamentoMetaDTO, payload: SalvarMetaPrecoDTO): Promise<boolean> => {
    setSaving(true);

    try {
      await metaService.adicionarPreco(tracking.meta.id, payload);
      toast.sucesso('Preço registrado com sucesso!', `${tracking.meta.nome} — ${formatarMoeda(payload.preco)}`);
      recarregar();
      atualizarAvisos();
      return true;
    } catch (priceError) {
      toast.erro('Não foi possível registrar o preço.', priceError);
      return false;
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (tracking: AcompanhamentoMetaDTO, status: SituacaoMeta) => {
    const { meta: goal } = tracking;
    setSaving(true);

    try {
      await metaService.atualizar(goal.id, {
        nome: goal.nome,
        situacao: status,
        ...(goal.url ? { url: goal.url } : {}),
        ...(goal.urlImagem ? { urlImagem: goal.urlImagem } : {}),
        ...(goal.observacoes ? { observacoes: goal.observacoes } : {}),
      });
      toast.sucesso(notificacaoSituacaoMeta[status], goal.nome);
      recarregar();
      atualizarAvisos();
    } catch (statusError) {
      toast.erro('Não foi possível alterar a meta.', statusError);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!removing) return;
    setSaving(true);

    try {
      await metaService.excluir(removing.meta.id);
      toast.sucesso('Meta excluída com sucesso!', removing.meta.nome);
      atualizarAvisos();
      setRemoving(null);
      recarregar();
    } catch (deleteError) {
      toast.erro('Não foi possível excluir a meta.', deleteError);
      setRemoving(null);
    } finally {
      setSaving(false);
    }
  };

  const change = dados?.variacaoTotal ?? 0;
  const trend = tendenciaTotal(change, dados?.totalInicial ?? 0);
  const changePercent = dados && dados.totalInicial > 0 ? (change / dados.totalInicial) * 100 : 0;
  const TrendIcon = iconeTendenciaPreco[trend];

  return (
    <>
      <CabecalhoPagina
        titulo="Metas e desejos"
        descricao="O que você pretende comprar, por quanto viu da primeira vez e para onde o preço está indo"
        acoes={
          <>
            {filtrosEmpilhados ? newGoalButton : null}
            {items.length > 0 ? (
              <FiltrosMetas
                consulta={query}
                aoAlterar={(patch) => setQuery((current) => ({ ...current, ...patch }))}
                refBusca={searchRef}
              />
            ) : null}
            {filtrosEmpilhados ? null : newGoalButton}
          </>
        }
      />

      {carregando && !dados ? (
        <div className={styles.stack} aria-busy="true">
          <Painel espacamento="none">
            <BlocoCarregando linhas={2} altura={92} />
          </Painel>
          <Painel espacamento="none">
            <BlocoCarregando linhas={4} altura={320} />
          </Painel>
        </div>
      ) : erro ? (
        <Painel espacamento="none">
          <EstadoVazio
            titulo="Não foi possível carregar as metas"
            descricao={erro.message}
            acao={
              <Botao variante="secondary" onClick={recarregar}>
                Tentar de novo
              </Botao>
            }
          />
        </Painel>
      ) : !dados || items.length === 0 ? (
        <Painel espacamento="none">
          <EstadoVazio
            icone={ShoppingBag}
            titulo="Nenhuma meta cadastrada"
            descricao="Cadastre o que você pretende comprar e registre o preço sempre que consultar. Com dois ou três registros a tela já mostra se o momento é bom."
            acao={
              <Botao icone={Plus} onClick={() => setCreating(true)}>
                Nova meta
              </Botao>
            }
          />
        </Painel>
      ) : (
        <div className={`${styles.stack} refreshing`} aria-busy={carregando}>
          <BarraResumo
            itens={[
              {
                rotulo: 'Em acompanhamento',
                valor: <span className={`${styles.count} tabular`}>{dados.quantidadeAcompanhando}</span>,
                dica:
                  dados.quantidadeCompradas > 0
                    ? `${dados.quantidadeCompradas} ${dados.quantidadeCompradas === 1 ? 'já comprada' : 'já compradas'}`
                    : 'Metas ainda em observação',
              },
              {
                rotulo: 'Custo da lista hoje',
                valor: <ValorMonetario valor={dados.totalAtual} tamanho="lg" animar contarAoAparecer />,
                dica: 'Soma dos preços atuais das metas em acompanhamento',
              },
              {
                rotulo: 'Desde o primeiro registro',
                valor: (
                  <span className={styles.changeBox}>
                    <span className={juntarClasses(styles.pair, styles[classeTendenciaPreco[trend]])}>
                      <TrendIcon className={styles.trendIcon} size={18} strokeWidth={2.25} aria-hidden="true" />
                      <ValorMonetario valor={change} tom={tomPreco(trend)} sinal="auto" sinalJuntoAosAlgarismos contarAoAparecer />
                      <span className={styles.separator} aria-hidden="true">
                        —
                      </span>
                      <span className={`${styles.percent} tabular`}>{formatarPercentual(Math.abs(changePercent))}</span>
                    </span>
                  </span>
                ),
                dica: trend === 'ALTA' ? 'A lista ficou mais cara' : trend === 'BAIXA' ? 'A lista ficou mais barata' : 'A lista não mudou de preço',
              },
              {
                rotulo: 'Abaixo do maior preço',
                valor: <ValorMonetario valor={dados.economiaTotal} tom={dados.economiaTotal > 0 ? 'positive' : 'muted'} contarAoAparecer />,
                dica: 'O quanto os preços de hoje estão abaixo dos picos já registrados',
              },
            ]}
          />

          <section className={styles.section}>
            <ResultadoFiltros
              texto={rotuloResultadoMetas(query, visible.length)}
              visivel={temFiltrosMetaAtivos(query) && visible.length > 0}
              aoLimpar={limparFiltros}
            />

            {visible.length === 0 ? (
              <Painel espacamento="none">
                <EstadoVazio
                  icone={ShoppingBag}
                  titulo="Nenhuma meta encontrada"
                  descricao="Nenhuma meta corresponde à busca e aos filtros escolhidos."
                  acao={
                    temFiltrosMetaAtivos(query) ? (
                      <Botao variante="secondary" onClick={limparFiltros}>
                        Limpar filtros
                      </Botao>
                    ) : null
                  }
                />
              </Painel>
            ) : (
              <ul ref={gridRef} className={styles.grid}>
                {visible.map((tracking, index) => (
                  <CartaoMeta
                    key={tracking.meta.id}
                    acompanhamento={tracking}
                    indice={index}
                    chamado={calledId === tracking.meta.id}
                    aoAbrir={(item) => openDetail(item)}
                    aoRegistrarPreco={(item) => openDetail(item, true)}
                    aoExcluir={setRemoving}
                  />
                ))}
              </ul>
            )}
          </section>
        </div>
      )}

      <ModalFormularioMeta
        aberto={formOpen}
        meta={editing}
        salvando={saving}
        aoEnviar={handleSubmit}
        aoFechar={closeForm}
      />

      <ModalDetalheMeta
        acompanhamento={detail}
        origem={detailOrigin}
        salvando={saving}
        focarFormularioPreco={focusPriceForm}
        aoFechar={closeDetail}
        aoEditar={(tracking) => {
          closeDetail();
          setEditing(tracking.meta);
        }}
        aoExcluir={(tracking) => {
          closeDetail();
          setRemoving(tracking);
        }}
        aoMudarSituacao={handleStatusChange}
        aoAdicionarPreco={handleAddPrice}
      />

      <DialogoConfirmacao
        aberto={removing !== null}
        titulo="Excluir meta"
        descricao="O histórico de preços dessa meta é apagado junto. Se a ideia é só tirá-la da lista, marque como comprada ou cancelada."
        rotuloConfirmar="Excluir"
        carregando={saving}
        aoConfirmar={handleDelete}
        aoCancelar={() => setRemoving(null)}
      >
        {removing ? (
          <>
            <strong className={styles.confirmTitle}>{removing.meta.nome}</strong>
            <span className={styles.confirmMeta}>
              {removing.analise.quantidadeRegistros}{' '}
              {removing.analise.quantidadeRegistros === 1 ? 'preço registrado' : 'preços registrados'}
            </span>
            <ValorMonetario valor={removing.analise.precoAtual} />
          </>
        ) : null}
      </DialogoConfirmacao>
    </>
  );
}
