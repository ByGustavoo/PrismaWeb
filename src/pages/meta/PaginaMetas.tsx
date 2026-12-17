import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { RefObject } from 'react';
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
import { useGravacao } from '@/hooks/useGravacao';
import { PARAMETRO_META } from '@/routes/caminhos';
import { metaService } from '@/services';
import type {
  AcompanhamentoMetaResponseDTO,
  AtualizarMetaRequestDTO,
  MetaPrecoRequestDTO,
  MetaResponseDTO,
  ResumoMetasResponseDTO,
  SituacaoMeta,
  Tendencia,
} from '@/types';
import { formatarMoeda, formatarPercentual } from '@/utils/formatacao';
import { juntarClasses } from '@/utils/juntarClasses';
import styles from './PaginaMetas.module.css';

interface ListaDeMetasProps {
  query: ConsultaMeta;
  visible: AcompanhamentoMetaResponseDTO[];
  gridRef: RefObject<HTMLUListElement>;
  calledId: string | null;
  aoLimparFiltros: () => void;
  aoAbrir: (tracking: AcompanhamentoMetaResponseDTO, focusPrice?: boolean) => void;
  aoExcluir: (tracking: AcompanhamentoMetaResponseDTO) => void;
}

const ESPERA_CHAMADO_ANTES_DO_DETALHE_MS = 360;

function movimentoReduzido(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function tendenciaTotal(change: number, base: number): Tendencia {
  if (base <= 0 || Math.abs(change / base) <= 0.005) return 'ESTAVEL';
  return change > 0 ? 'ALTA' : 'BAIXA';
}

function dicaDaTendencia(trend: Tendencia): string {
  if (trend === 'ALTA') return 'A lista ficou mais cara';
  if (trend === 'BAIXA') return 'A lista ficou mais barata';
  return 'A lista não mudou de preço';
}

function metaComSituacao(goal: MetaResponseDTO, status: SituacaoMeta): AtualizarMetaRequestDTO {
  return {
    nome: goal.nome,
    situacao: status,
    ...(goal.url ? { url: goal.url } : {}),
    ...(goal.urlImagem ? { urlImagem: goal.urlImagem } : {}),
    ...(goal.observacoes ? { observacoes: goal.observacoes } : {}),
  };
}

function cartaoDaMeta(grid: HTMLElement | null, id: string): HTMLElement | null {
  return grid?.querySelector<HTMLElement>(`[data-meta-id="${CSS.escape(id)}"]`) ?? null;
}

function entradaDoCartao(card: HTMLElement): Promise<unknown> {
  return Promise.all(card.getAnimations().map((animation) => animation.finished.catch(() => undefined)));
}

function useDetalheDaMeta(items: AcompanhamentoMetaResponseDTO[], dados: ResumoMetasResponseDTO | null) {
  const [searchParams, setSearchParams] = useSearchParams();
  const [detailId, setDetailId] = useState<string | null>(null);
  const [detailOrigin, setDetailOrigin] = useState<DOMRect | null>(null);
  const [arrivingId, setArrivingId] = useState<string | null>(null);
  const [calledId, setCalledId] = useState<string | null>(null);
  const [focusPriceForm, setFocusPriceForm] = useState(false);
  const gridRef = useRef<HTMLUListElement>(null);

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

  useEffect(() => {
    if (!arrivingId || !dados) return;

    const card = cartaoDaMeta(gridRef.current, arrivingId);
    if (!card || movimentoReduzido()) {
      setArrivingId(null);
      setDetailId(arrivingId);
      return;
    }

    let cancelled = false;
    let timer = 0;

    void entradaDoCartao(card).then(() => {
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

  const fechar = () => {
    setDetailId(null);
    setDetailOrigin(null);
    setCalledId(null);
  };

  const abrir = (tracking: AcompanhamentoMetaResponseDTO, focusPrice = false) => {
    setArrivingId(null);
    setCalledId(null);
    setDetailOrigin(null);
    setDetailId(tracking.meta.id);
    setFocusPriceForm(focusPrice);
  };

  return { detail, detailOrigin, calledId, focusPriceForm, gridRef, abrir, fechar };
}

function pedidoDaMeta(result: ResultadoFormularioMeta, editing: MetaResponseDTO | null): (() => Promise<unknown>) | null {
  if (result.modo === 'create') return () => metaService.criar(result.dados);
  if (!editing) return null;
  return () => metaService.atualizar(editing.id, result.dados);
}

function useGravacaoMeta(editing: MetaResponseDTO | null, aoSalvar: () => void, recarregar: () => void) {
  const { atualizarAvisos } = useAvisos();
  const { salvando, gravar } = useGravacao();
  const [removing, setRemoving] = useState<AcompanhamentoMetaResponseDTO | null>(null);

  const handleSubmit = async (result: ResultadoFormularioMeta) => {
    const pedido = pedidoDaMeta(result, editing);
    if (!pedido) return aoSalvar();
    const gravou = await gravar(
      pedido,
      { titulo: result.modo === 'create' ? 'Meta cadastrada com sucesso!' : 'Meta atualizada com sucesso!', descricao: result.dados.nome },
      'Não foi possível salvar a meta!',
    );
    if (gravou) aoSalvar();
  };

  const handleAddPrice = async (tracking: AcompanhamentoMetaResponseDTO, payload: MetaPrecoRequestDTO): Promise<boolean> => {
    const registrou = await gravar(
      () => metaService.adicionarPreco(tracking.meta.id, payload),
      { titulo: 'Preço registrado com sucesso!', descricao: `${tracking.meta.nome} — ${formatarMoeda(payload.preco)}` },
      'Não foi possível registrar o preço!',
    );
    if (!registrou) return false;
    recarregar();
    atualizarAvisos();
    return true;
  };

  const handleStatusChange = async (tracking: AcompanhamentoMetaResponseDTO, status: SituacaoMeta) => {
    const alterou = await gravar(
      () => metaService.atualizar(tracking.meta.id, metaComSituacao(tracking.meta, status)),
      { titulo: notificacaoSituacaoMeta[status], descricao: tracking.meta.nome },
      'Não foi possível alterar a meta!',
    );
    if (!alterou) return;
    recarregar();
    atualizarAvisos();
  };

  const handleDelete = async () => {
    if (!removing) return;
    const excluiu = await gravar(
      () => metaService.excluir(removing.meta.id),
      { titulo: 'Meta excluída com sucesso!', descricao: removing.meta.nome },
      'Não foi possível excluir a meta!',
    );
    setRemoving(null);
    if (!excluiu) return;
    atualizarAvisos();
    recarregar();
  };

  return { saving: salvando, removing, setRemoving, handleSubmit, handleAddPrice, handleStatusChange, handleDelete };
}

function VariacaoDaLista({ dados }: { dados: ResumoMetasResponseDTO }) {
  const change = dados.variacaoTotal;
  const trend = tendenciaTotal(change, dados.totalInicial);
  const changePercent = dados.totalInicial > 0 ? (change / dados.totalInicial) * 100 : 0;
  const TrendIcon = iconeTendenciaPreco[trend];

  return (
    <span className={styles.changeBox}>
      <span className={juntarClasses(styles.pair, styles[classeTendenciaPreco[trend]])}>
        <TrendIcon className={styles.trendIcon} size={18} strokeWidth={2.25} aria-hidden="true" />
        <ValorMonetario valor={change} tom={tomPreco(trend)} sinal="auto" contarAoAparecer />
        <span className={styles.separator} aria-hidden="true">
          —
        </span>
        <span className={`${styles.percent} tabular`}>{formatarPercentual(Math.abs(changePercent))}</span>
      </span>
    </span>
  );
}

function ResumoDasMetas({ dados }: { dados: ResumoMetasResponseDTO }) {
  const compradas = dados.quantidadeCompradas;

  return (
    <BarraResumo
      itens={[
        {
          rotulo: 'Em acompanhamento',
          valor: <span className={`${styles.count} tabular`}>{dados.quantidadeAcompanhando}</span>,
          dica: compradas > 0 ? `${compradas} ${compradas === 1 ? 'já comprada' : 'já compradas'}` : 'Metas ainda em observação',
        },
        {
          rotulo: 'Custo da lista hoje',
          valor: <ValorMonetario valor={dados.totalAtual} tamanho="lg" animar contarAoAparecer />,
          dica: 'Soma dos preços atuais das metas em acompanhamento',
        },
        {
          rotulo: 'Desde o primeiro registro',
          valor: <VariacaoDaLista dados={dados} />,
          dica: dicaDaTendencia(tendenciaTotal(dados.variacaoTotal, dados.totalInicial)),
        },
        {
          rotulo: 'Abaixo do maior preço',
          valor: <ValorMonetario valor={dados.economiaTotal} tom={dados.economiaTotal > 0 ? 'positive' : 'muted'} contarAoAparecer />,
          dica: 'O quanto os preços de hoje estão abaixo dos picos já registrados',
        },
      ]}
    />
  );
}

function EsqueletoMetas() {
  return (
    <div className={styles.stack} aria-busy="true">
      <Painel espacamento="none">
        <BlocoCarregando linhas={2} altura={92} />
      </Painel>
      <Painel espacamento="none">
        <BlocoCarregando linhas={4} altura={320} />
      </Painel>
    </div>
  );
}

function ListaDeMetas({ query, visible, gridRef, calledId, aoLimparFiltros, aoAbrir, aoExcluir }: ListaDeMetasProps) {
  const filtrando = temFiltrosMetaAtivos(query);

  return (
    <section className={styles.section}>
      <ResultadoFiltros
        texto={rotuloResultadoMetas(query, visible.length)}
        visivel={filtrando && visible.length > 0}
        aoLimpar={aoLimparFiltros}
      />

      {visible.length === 0 ? (
        <Painel espacamento="none">
          <EstadoVazio
            icone={ShoppingBag}
            titulo="Nenhuma meta encontrada"
            descricao="Nenhuma meta corresponde à busca e aos filtros escolhidos."
            acao={
              filtrando ? (
                <Botao variante="secondary" onClick={aoLimparFiltros}>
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
              aoAbrir={(item) => aoAbrir(item)}
              aoRegistrarPreco={(item) => aoAbrir(item, true)}
              aoExcluir={aoExcluir}
            />
          ))}
        </ul>
      )}
    </section>
  );
}

function ConteudoDaExclusao({ removing }: { removing: AcompanhamentoMetaResponseDTO }) {
  return (
    <>
      <strong className={styles.confirmTitle}>{removing.meta.nome}</strong>
      <span className={styles.confirmMeta}>
        {removing.analise.quantidadeRegistros}{' '}
        {removing.analise.quantidadeRegistros === 1 ? 'preço registrado' : 'preços registrados'}
      </span>
      <ValorMonetario valor={removing.analise.precoAtual} />
    </>
  );
}

export function PaginaMetas() {
  const [query, setQuery] = useState<ConsultaMeta>(consultaMetaVazia);
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<MetaResponseDTO | null>(null);
  const filtrosEmpilhados = useFiltrosEmpilhados();
  const searchRef = useRef<HTMLInputElement>(null);

  const fetchData = useCallback((signal: AbortSignal) => metaService.listar({}, signal), []);
  const { dados, carregando, erro, recarregar } = useDadosAssincronos(fetchData);

  const items = useMemo(() => dados?.itens ?? [], [dados]);
  const visible = useMemo(() => aplicarConsultaMeta(items, query), [items, query]);
  const detalhe = useDetalheDaMeta(items, dados);

  const closeForm = () => {
    setCreating(false);
    setEditing(null);
  };

  const gravacao = useGravacaoMeta(
    editing,
    () => {
      closeForm();
      recarregar();
    },
    recarregar,
  );

  const limparFiltros = () => {
    setQuery(consultaMetaVazia);
    searchRef.current?.focus();
  };

  const newGoalButton = (
    <Botao tamanho="sm" icone={Plus} onClick={() => setCreating(true)}>
      Nova meta
    </Botao>
  );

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
        <EsqueletoMetas />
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
          <ResumoDasMetas dados={dados} />
          <ListaDeMetas
            query={query}
            visible={visible}
            gridRef={detalhe.gridRef}
            calledId={detalhe.calledId}
            aoLimparFiltros={limparFiltros}
            aoAbrir={detalhe.abrir}
            aoExcluir={gravacao.setRemoving}
          />
        </div>
      )}

      <ModalFormularioMeta
        aberto={creating || editing !== null}
        meta={editing}
        salvando={gravacao.saving}
        aoEnviar={gravacao.handleSubmit}
        aoFechar={closeForm}
      />

      <ModalDetalheMeta
        acompanhamento={detalhe.detail}
        origem={detalhe.detailOrigin}
        salvando={gravacao.saving}
        focarFormularioPreco={detalhe.focusPriceForm}
        aoFechar={detalhe.fechar}
        aoEditar={(tracking) => {
          detalhe.fechar();
          setEditing(tracking.meta);
        }}
        aoExcluir={(tracking) => {
          detalhe.fechar();
          gravacao.setRemoving(tracking);
        }}
        aoMudarSituacao={gravacao.handleStatusChange}
        aoAdicionarPreco={gravacao.handleAddPrice}
      />

      <DialogoConfirmacao
        aberto={gravacao.removing !== null}
        titulo="Excluir meta"
        descricao="O histórico de preços dessa meta é apagado junto. Se a ideia é só tirá-la da lista, marque como comprada ou cancelada."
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
