import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { Dispatch, ReactNode, RefObject, SetStateAction } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Filter, Plus } from 'lucide-react';
import { ValorMonetario } from '@/components/comum';
import { CabecalhoPagina } from '@/components/layout';
import {
  FiltrosLancamentos,
  ModalFormularioLancamento,
  ListaLancamentos,
  OrdenacaoLancamentos,
  TabelaLancamentos,
  ModalFormularioTransferencia,
  AlternadorVisualizacao,
  consultaVazia,
  paraFiltroDoServidor,
  periodoDaUrl,
  temFiltrosAtivos,
  direcaoInicialOrdenacao,
  espacoEntreFiltros,
  largurasDosFiltros,
} from '@/components/lancamento';
import type { ConsultaLancamento, VisualizacaoLancamentos } from '@/components/lancamento';
import { Botao, Painel, DialogoConfirmacao, EstadoVazio, BlocoCarregando, Paginacao } from '@/components/ui';
import { CHAVE_VISUALIZACAO_LANCAMENTOS, ESPERA_ENTRE_TECLAS_MS } from '@/constants/aplicacao';
import {
  TAMANHO_PAGINA_LANCAMENTOS,
  TAMANHO_PAGINA_LANCAMENTOS_CARTOES,
  DURACAO_TROCA_VISUALIZACAO_MS,
  DURACAO_SAIDA_VISUALIZACAO_MS,
  DURACAO_SAIDA_ORDENACAO_MS,
  FOLGA_ORDENACAO_PEQUENA_PX,
  rotuloTipoLancamento,
} from '@/constants/lancamento/lancamento';
import { rotuloFrequencia } from '@/constants/recorrente/recorrente';
import { useCatalogo } from '@/hooks/useCatalogo';
import { useDadosAssincronos } from '@/hooks/useDadosAssincronos';
import { useArmazenamentoLocal } from '@/hooks/useArmazenamentoLocal';
import { useConsultaMidia, useEhCompacto, useEhTablet } from '@/hooks/useConsultaMidia';
import { useTabelaCabe } from '@/hooks/useTabelaCabe';
import { useValorComAtraso } from '@/hooks/useValorComAtraso';
import { useNotificacoes } from '@/providers/ProvedorNotificacoes';
import { useTelas } from '@/providers/ProvedorTelas';
import {
  caminhos,
  PARAMETRO_COMPRA,
  PARAMETRO_INVESTIMENTO,
  PARAMETRO_CONTA,
  PARAMETRO_CATEGORIA,
  PARAMETRO_EDITAR_LANCAMENTO,
  PARAMETRO_NOVO_LANCAMENTO,
  PARAMETRO_BUSCA,
  PARAMETRO_DATA_INICIAL,
  PARAMETRO_DATA_FINAL,
  valoresNovoLancamento,
} from '@/routes/caminhos';
import { lancamentoService } from '@/services';
import type { CategoriaResponseDTO, LancamentoRequestDTO, LancamentoResponseDTO, OrdenacaoLancamento, OrigemResponseDTO, PaginaLancamentosResponseDTO, TipoLancamento } from '@/types';
import { formatarDataCompleta, formatarInteiro } from '@/utils/formatacao';
import { juntarClasses } from '@/utils/juntarClasses';
import styles from './PaginaLancamentos.module.css';

interface PaginaLancamentosProps {
  tipo?: TipoLancamento;
  titulo: string;
  descricao: string;
}

type ModoFormulario = 'RECEITA' | 'DESPESA' | 'TRANSFERENCIA';

interface PedidoDaUrl {
  modo?: ModoFormulario;
  idEdicao: string | null;
  filtros: Partial<ConsultaLancamento> | null;
}

interface EstadoFormulario {
  formMode: ModoFormulario | null;
  editing: LancamentoResponseDTO | null;
  abrirCriacao: (mode: ModoFormulario) => void;
  abrirEdicao: (transaction: LancamentoResponseDTO) => void;
  fechar: () => void;
}

interface OpcoesVisualizacao {
  preferredView: VisualizacaoLancamentos;
  setPreferredView: (visao: VisualizacaoLancamentos) => void;
  view: VisualizacaoLancamentos;
  isCompact: boolean;
  tableFits: boolean;
  movimentoReduzido: boolean;
}

interface OpcoesOrdenacao {
  toolbarRef: RefObject<HTMLDivElement>;
  mostrarOrdenacao: boolean;
  isCompact: boolean;
  movimentoReduzido: boolean;
  medirDeNovo: unknown[];
}

interface ListaDeLancamentosProps {
  transactions: LancamentoResponseDTO[];
  view: VisualizacaoLancamentos;
  isCompact: boolean;
  tipo?: TipoLancamento;
  query: ConsultaLancamento;
  tableRef: RefObject<HTMLDivElement>;
  ordenacao: ReactNode;
  aoOrdenar: (field: OrdenacaoLancamento) => void;
  aoEditar: (transaction: LancamentoResponseDTO) => void;
  aoExcluir: (transaction: LancamentoResponseDTO) => void;
}

function consultaDaUrl(parametros: URLSearchParams): ConsultaLancamento {
  return {
    ...consultaVazia,
    busca: parametros.get(PARAMETRO_BUSCA) ?? consultaVazia.busca,
    idCategoria: parametros.get(PARAMETRO_CATEGORIA) ?? consultaVazia.idCategoria,
    idOrigem: parametros.get(PARAMETRO_CONTA) ?? consultaVazia.idOrigem,
    ...periodoDaUrl(parametros.get(PARAMETRO_DATA_INICIAL), parametros.get(PARAMETRO_DATA_FINAL)),
  };
}

function pedidoDaUrl(parametros: URLSearchParams): PedidoDaUrl | null {
  const requestedForm = parametros.get(PARAMETRO_NOVO_LANCAMENTO);
  const requestedEdit = parametros.get(PARAMETRO_EDITAR_LANCAMENTO);
  const search = parametros.get(PARAMETRO_BUSCA);
  const categoryId = parametros.get(PARAMETRO_CATEGORIA);
  const accountId = parametros.get(PARAMETRO_CONTA);
  const periodo = periodoDaUrl(parametros.get(PARAMETRO_DATA_INICIAL), parametros.get(PARAMETRO_DATA_FINAL));

  if (!requestedForm && !requestedEdit && !search && !categoryId && !accountId && !periodo) return null;

  const modo = requestedForm ? valoresNovoLancamento[requestedForm as keyof typeof valoresNovoLancamento] : undefined;
  const filtros =
    search || categoryId || accountId || periodo
      ? {
          ...(search ? { busca: search } : {}),
          ...(categoryId ? { idCategoria: categoryId } : {}),
          ...(accountId ? { idOrigem: accountId } : {}),
          ...periodo,
        }
      : null;

  return { ...(modo ? { modo } : {}), idEdicao: requestedEdit, filtros };
}

function semFiltros(current: ConsultaLancamento): ConsultaLancamento {
  return { ...consultaVazia, campoOrdenacao: current.campoOrdenacao, direcaoOrdenacao: current.direcaoOrdenacao };
}

function ordenarPor(current: ConsultaLancamento, field: OrdenacaoLancamento): ConsultaLancamento {
  return current.campoOrdenacao === field
    ? { ...current, direcaoOrdenacao: current.direcaoOrdenacao === 'ASC' ? 'DESC' : 'ASC' }
    : { ...current, campoOrdenacao: field, direcaoOrdenacao: direcaoInicialOrdenacao[field] };
}

function destinoDoLancamentoGerado(transaction: LancamentoResponseDTO): string | null {
  if (transaction.parcela) return `${caminhos.parcelamentos}?${PARAMETRO_COMPRA}=${transaction.parcela.idCompra}`;
  if (transaction.investimento) {
    return `${caminhos.investimentos}?${PARAMETRO_INVESTIMENTO}=${transaction.investimento.idInvestimento}`;
  }
  return null;
}

function detalheDoLancamento(payload: LancamentoRequestDTO): string {
  return payload.repeticao ? `${rotuloFrequencia[payload.repeticao]} — ${payload.descricao}` : payload.descricao;
}

function visualizacaoDosDados(
  dados: PaginaLancamentosResponseDTO | null,
  ehTablet: boolean,
  preferredView: VisualizacaoLancamentos,
): VisualizacaoLancamentos {
  if (!dados || ehTablet) return preferredView;
  return dados.tamanho === TAMANHO_PAGINA_LANCAMENTOS_CARTOES ? 'cards' : 'table';
}

function ordenacaoCabeNosFiltros(area: HTMLElement, larguraGuardada: { current: number | null }): boolean | null {
  const linha = area.querySelector<HTMLElement>('[data-linha-filtros]');
  const atual = area.querySelector<HTMLElement>('[data-ordenacao]');
  if (!linha || !atual) return null;

  if (linha.contains(atual)) larguraGuardada.current = atual.getBoundingClientRect().width;
  const larguraOrdenacao = larguraGuardada.current ?? atual.getBoundingClientRect().width + FOLGA_ORDENACAO_PEQUENA_PX;
  const necessario = largurasDosFiltros(linha).natural + espacoEntreFiltros(linha) + larguraOrdenacao;
  return necessario <= linha.clientWidth;
}

function useFormularioLancamento(): EstadoFormulario {
  const [formMode, setFormMode] = useState<ModoFormulario | null>(null);
  const [editing, setEditing] = useState<LancamentoResponseDTO | null>(null);

  const abrirCriacao = useCallback((mode: ModoFormulario) => {
    setEditing(null);
    setFormMode(mode);
  }, []);

  const abrirEdicao = useCallback((transaction: LancamentoResponseDTO) => {
    setEditing(transaction);
    setFormMode(transaction.tipo);
  }, []);

  const fechar = useCallback(() => {
    setFormMode(null);
    setEditing(null);
  }, []);

  return { formMode, editing, abrirCriacao, abrirEdicao, fechar };
}

function usePedidoDaUrl(
  [searchParams, setSearchParams]: ReturnType<typeof useSearchParams>,
  abrirCriacao: (mode: ModoFormulario) => void,
  setPendingEditId: Dispatch<SetStateAction<string | null>>,
  setQuery: Dispatch<SetStateAction<ConsultaLancamento>>,
) {
  useEffect(() => {
    const pedido = pedidoDaUrl(searchParams);
    if (!pedido) return;

    if (pedido.modo) abrirCriacao(pedido.modo);
    if (pedido.idEdicao) setPendingEditId(pedido.idEdicao);
    const filtros = pedido.filtros;
    if (filtros) setQuery((current) => ({ ...semFiltros(current), ...filtros }));

    setSearchParams({}, { replace: true });
  }, [searchParams, setSearchParams, abrirCriacao, setPendingEditId, setQuery]);
}

function usePaginaDeLancamentos(
  query: ConsultaLancamento,
  tipo: TipoLancamento | undefined,
  tamanhoPagina: number,
  movimentoReduzido: boolean,
) {
  const [paginacao, setPaginacao] = useState({ chave: '', inicio: 0 });
  const [alturaReservada, setAlturaReservada] = useState<number | null>(null);
  const listaRef = useRef<HTMLDivElement>(null);

  const buscaComAtraso = useValorComAtraso(query.busca, ESPERA_ENTRE_TECLAS_MS);
  const buscaParaServidor = query.busca.trim() === '' ? '' : buscaComAtraso;
  const consultaServidor = useMemo(() => ({ ...query, busca: buscaParaServidor }), [query, buscaParaServidor]);
  const chaveFiltro = JSON.stringify(paraFiltroDoServidor(consultaServidor, tipo, 0, TAMANHO_PAGINA_LANCAMENTOS));
  if (paginacao.chave !== chaveFiltro) setPaginacao({ chave: chaveFiltro, inicio: 0 });
  const inicio = paginacao.chave === chaveFiltro ? paginacao.inicio : 0;
  const pagina = Math.floor(inicio / tamanhoPagina);

  const fetchTransactions = useCallback(
    (signal: AbortSignal) =>
      lancamentoService.listar(paraFiltroDoServidor(consultaServidor, tipo, pagina, tamanhoPagina), signal),
    [consultaServidor, tipo, pagina, tamanhoPagina],
  );

  const resultado = useDadosAssincronos(fetchTransactions, [chaveFiltro, pagina, tamanhoPagina]);
  const { dados, carregando } = resultado;
  const trocandoPagina = carregando && dados !== null && dados.tamanho === tamanhoPagina && dados.pagina !== pagina;

  useEffect(() => {
    if (!trocandoPagina) setAlturaReservada(null);
  }, [trocandoPagina]);

  useEffect(() => {
    if (!dados || dados.itens.length > 0 || dados.quantidadeTotal === 0 || pagina === 0) return;
    setPaginacao({ chave: chaveFiltro, inicio: Math.max(0, dados.quantidadePaginas - 1) * dados.tamanho });
  }, [dados, pagina, chaveFiltro]);

  const irParaPagina = (destino: number) => {
    setAlturaReservada(listaRef.current?.offsetHeight ?? null);
    setPaginacao({ chave: chaveFiltro, inicio: destino * tamanhoPagina });
    listaRef.current?.scrollIntoView({ block: 'start', behavior: movimentoReduzido ? 'auto' : 'smooth' });
    listaRef.current?.focus({ preventScroll: true });
  };

  return { ...resultado, pagina, trocandoPagina, alturaReservada, listaRef, irParaPagina };
}

function useAberturaDoLancamento(
  abrirEdicao: (transaction: LancamentoResponseDTO) => void,
  dados: PaginaLancamentosResponseDTO | null,
  pendingEditId: string | null,
  setPendingEditId: Dispatch<SetStateAction<string | null>>,
) {
  const navigate = useNavigate();
  const toast = useNotificacoes();
  const { estaOculto } = useTelas();

  const openEdit = useCallback(
    (transaction: LancamentoResponseDTO) => {
      const destino = destinoDoLancamentoGerado(transaction);
      if (destino === null) {
        abrirEdicao(transaction);
      } else if (!estaOculto(destino)) {
        navigate(destino);
      }
    },
    [abrirEdicao, navigate, estaOculto],
  );

  useEffect(() => {
    if (!pendingEditId || !dados) return;

    const found = dados.itens.find((item) => item.id === pendingEditId);
    setPendingEditId(null);

    if (found) {
      openEdit(found);
      return;
    }

    lancamentoService
      .buscar(pendingEditId)
      .then(openEdit)
      .catch((causa: unknown) => toast.erro('Não foi possível abrir o lançamento!', causa));
  }, [pendingEditId, dados, openEdit, toast, setPendingEditId]);

  return openEdit;
}

function useTrocaDeVisualizacao({ preferredView, setPreferredView, view, isCompact, tableFits, movimentoReduzido }: OpcoesVisualizacao) {
  const [visaoPedida, setVisaoPedida] = useState<VisualizacaoLancamentos | null>(null);
  const visaoAlvo = visaoPedida ?? preferredView;
  const emTroca = !isCompact && tableFits && visaoAlvo !== view;

  useEffect(() => {
    if (!visaoPedida) return;
    const espera = window.setTimeout(() => {
      setPreferredView(visaoPedida);
      setVisaoPedida(null);
    }, DURACAO_SAIDA_VISUALIZACAO_MS);
    return () => window.clearTimeout(espera);
  }, [visaoPedida, setPreferredView]);

  const alterarVisualizacao = (visao: VisualizacaoLancamentos) => {
    if (visao === preferredView) {
      setVisaoPedida(null);
      return;
    }
    if (movimentoReduzido) {
      setPreferredView(visao);
      return;
    }
    setVisaoPedida(visao);
  };

  const [visaoExibida, setVisaoExibida] = useState(view);
  const [animandoTroca, setAnimandoTroca] = useState(false);
  if (visaoExibida !== view) {
    setVisaoExibida(view);
    setAnimandoTroca(true);
  }

  useEffect(() => {
    if (!animandoTroca) return;
    const espera = window.setTimeout(() => setAnimandoTroca(false), DURACAO_TROCA_VISUALIZACAO_MS);
    return () => window.clearTimeout(espera);
  }, [animandoTroca]);

  return { visaoAlvo, emTroca, alterarVisualizacao, animandoTroca };
}

function useLugarDaOrdenacao({ toolbarRef, mostrarOrdenacao, isCompact, movimentoReduzido, medirDeNovo }: OpcoesOrdenacao) {
  const [ordenacaoMontada, setOrdenacaoMontada] = useState(mostrarOrdenacao);
  if (mostrarOrdenacao && !ordenacaoMontada) setOrdenacaoMontada(true);

  const [ordenacaoNosFiltros, setOrdenacaoNosFiltros] = useState(true);
  const larguraOrdenacaoRef = useRef<number | null>(null);

  useLayoutEffect(() => {
    const area = toolbarRef.current;
    if (!area || !ordenacaoMontada || isCompact) return;

    const medir = () => {
      const cabe = ordenacaoCabeNosFiltros(area, larguraOrdenacaoRef);
      if (cabe !== null) setOrdenacaoNosFiltros(cabe);
    };

    medir();
    const observador = new ResizeObserver(medir);
    observador.observe(area);
    const linha = area.querySelector('[data-linha-filtros]');
    if (linha) [...linha.children].forEach((filho) => observador.observe(filho));
    return () => observador.disconnect();
  }, [toolbarRef, ordenacaoMontada, ordenacaoNosFiltros, isCompact, ...medirDeNovo]);

  useEffect(() => {
    if (mostrarOrdenacao || !ordenacaoMontada) return;
    const espera = window.setTimeout(() => setOrdenacaoMontada(false), movimentoReduzido ? 0 : DURACAO_SAIDA_ORDENACAO_MS);
    return () => window.clearTimeout(espera);
  }, [mostrarOrdenacao, ordenacaoMontada, movimentoReduzido]);

  return { ordenacaoMontada, ordenacaoNosFiltros };
}

function useGravacaoLancamento(editing: LancamentoResponseDTO | null, aoSalvar: () => void, aoExcluir: () => void) {
  const toast = useNotificacoes();
  const [saving, setSaving] = useState(false);
  const [removing, setRemoving] = useState<LancamentoResponseDTO | null>(null);

  const handleSubmit = async (payload: LancamentoRequestDTO) => {
    setSaving(true);
    const noun = rotuloTipoLancamento[payload.tipo];

    try {
      if (editing) {
        await lancamentoService.atualizar(editing.id, payload);
        toast.sucesso(`${noun} atualizada com sucesso!`, detalheDoLancamento(payload));
      } else {
        await lancamentoService.criar(payload);
        toast.sucesso(`${noun} cadastrada com sucesso!`, detalheDoLancamento(payload));
      }
      aoSalvar();
    } catch (submitError) {
      toast.erro('Não foi possível salvar o lançamento!', submitError);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!removing) return;
    setSaving(true);

    try {
      await lancamentoService.excluir(removing.id);
      toast.sucesso(`${rotuloTipoLancamento[removing.tipo]} excluída com sucesso!`, removing.descricao);
      setRemoving(null);
      aoExcluir();
    } catch (deleteError) {
      toast.erro('Não foi possível excluir o lançamento!', deleteError);
    } finally {
      setSaving(false);
    }
  };

  return { saving, removing, setRemoving, handleSubmit, handleDelete };
}

function AcoesNovoLancamento({ tipo, aoCriar }: { tipo?: TipoLancamento; aoCriar: (mode: ModoFormulario) => void }) {
  if (tipo) {
    return (
      <Botao tamanho="sm" icone={Plus} onClick={() => aoCriar(tipo)}>
        Nova {rotuloTipoLancamento[tipo].toLowerCase()}
      </Botao>
    );
  }

  return (
    <div className={styles.newButtons}>
      <Botao variante="secondary" tamanho="sm" icone={Plus} onClick={() => aoCriar('RECEITA')}>
        Receita
      </Botao>
      <Botao variante="secondary" tamanho="sm" icone={Plus} onClick={() => aoCriar('DESPESA')}>
        Despesa
      </Botao>
      <Botao tamanho="sm" icone={Plus} onClick={() => aoCriar('TRANSFERENCIA')}>
        Transferência
      </Botao>
    </div>
  );
}

function ResultadoDoPeriodo({ tipo, total }: { tipo?: TipoLancamento; total: number }) {
  if (tipo === 'TRANSFERENCIA') {
    return <span className={styles.summaryLabel}>Transferências não entram no resultado do período</span>;
  }

  return (
    <span className={styles.summaryTotal}>
      <span className={styles.summaryLabel}>Resultado do período</span>
      <ValorMonetario valor={total} tom={total >= 0 ? 'positive' : 'negative'} sinal="auto" />
    </span>
  );
}

function ListaSemLancamentos({
  filtered,
  aoLimpar,
  aoCriar,
}: {
  filtered: boolean;
  aoLimpar: () => void;
  aoCriar: () => void;
}) {
  return (
    <EstadoVazio
      icone={Filter}
      titulo={filtered ? 'Nenhum lançamento encontrado' : 'Nada registrado por aqui ainda'}
      descricao={
        filtered
          ? 'Nenhum lançamento atende aos filtros selecionados.'
          : 'Cadastre o primeiro lançamento para acompanhar suas movimentações.'
      }
      acao={
        filtered ? (
          <Botao variante="secondary" onClick={aoLimpar}>
            Limpar filtros
          </Botao>
        ) : (
          <Botao icone={Plus} onClick={aoCriar}>
            Novo lançamento
          </Botao>
        )
      }
    />
  );
}

function ListaDeLancamentos({
  transactions,
  view,
  isCompact,
  tipo,
  query,
  tableRef,
  ordenacao,
  aoOrdenar,
  aoEditar,
  aoExcluir,
}: ListaDeLancamentosProps) {
  if (view === 'cards') {
    return (
      <>
        {isCompact ? <div className={styles.ordenacaoCompacta}>{ordenacao}</div> : null}
        <ListaLancamentos
          lancamentos={transactions}
          mostrarCategoria={tipo !== 'TRANSFERENCIA'}
          aoEditar={aoEditar}
          aoExcluir={aoExcluir}
        />
      </>
    );
  }

  return (
    <div ref={tableRef} className={styles.tabela}>
      <TabelaLancamentos
        lancamentos={transactions}
        campoOrdenacao={query.campoOrdenacao}
        direcaoOrdenacao={query.direcaoOrdenacao}
        aoOrdenar={aoOrdenar}
        mostrarCategoria={tipo !== 'TRANSFERENCIA'}
        aoEditar={aoEditar}
        aoExcluir={aoExcluir}
      />
    </div>
  );
}

function ConteudoDaExclusao({ removing }: { removing: LancamentoResponseDTO }) {
  return (
    <>
      <strong className={styles.confirmTitle}>{removing.descricao}</strong>
      <span className={styles.confirmMeta}>
        {rotuloTipoLancamento[removing.tipo]} — {formatarDataCompleta(removing.data)} — {removing.nomeOrigem}
      </span>
      <ValorMonetario valor={removing.valor} tom={removing.tipo === 'DESPESA' ? 'negative' : 'default'} />
    </>
  );
}

function FormulariosDoLancamento({
  formulario,
  categories,
  sources,
  saving,
  aoEnviar,
}: {
  formulario: EstadoFormulario;
  categories: CategoriaResponseDTO[];
  sources: OrigemResponseDTO[];
  saving: boolean;
  aoEnviar: (payload: LancamentoRequestDTO) => Promise<void>;
}) {
  const { formMode, editing, fechar } = formulario;

  return (
    <>
      <ModalFormularioLancamento
        aberto={formMode === 'RECEITA' || formMode === 'DESPESA'}
        tipo={formMode === 'RECEITA' ? 'RECEITA' : 'DESPESA'}
        lancamento={editing}
        categorias={categories}
        origens={sources}
        salvando={saving}
        aoEnviar={aoEnviar}
        aoFechar={fechar}
      />

      <ModalFormularioTransferencia
        aberto={formMode === 'TRANSFERENCIA'}
        lancamento={editing}
        origens={sources}
        salvando={saving}
        aoEnviar={aoEnviar}
        aoFechar={fechar}
      />
    </>
  );
}

export function PaginaLancamentos({ tipo, titulo, descricao }: PaginaLancamentosProps) {
  const parametrosDaUrl = useSearchParams();
  const [query, setQuery] = useState<ConsultaLancamento>(() => consultaDaUrl(parametrosDaUrl[0]));
  const buscaRef = useRef<HTMLInputElement>(null);
  const formulario = useFormularioLancamento();
  const [pendingEditId, setPendingEditId] = useState<string | null>(null);
  usePedidoDaUrl(parametrosDaUrl, formulario.abrirCriacao, setPendingEditId, setQuery);

  const isCompact = useEhCompacto();
  const movimentoReduzido = useConsultaMidia('(prefers-reduced-motion: reduce)');
  const { categorias: categories, origens: sources } = useCatalogo();
  const [preferredView, setPreferredView] = useArmazenamentoLocal<VisualizacaoLancamentos>(
    CHAVE_VISUALIZACAO_LANCAMENTOS,
    'table',
  );
  const ehTablet = useEhTablet();
  const tamanhoPagina =
    !ehTablet && preferredView === 'cards' ? TAMANHO_PAGINA_LANCAMENTOS_CARTOES : TAMANHO_PAGINA_LANCAMENTOS;

  const { dados, carregando, erro, recarregar, pagina, trocandoPagina, alturaReservada, listaRef, irParaPagina } =
    usePaginaDeLancamentos(query, tipo, tamanhoPagina, movimentoReduzido);
  const openEdit = useAberturaDoLancamento(formulario.abrirEdicao, dados, pendingEditId, setPendingEditId);

  const transactions = useMemo(() => dados?.itens ?? [], [dados]);
  const quantidadeTotal = dados?.quantidadeTotal ?? 0;
  const { areaRef: toolbarRef, tabelaRef: tableRef, cabe: tableFits } = useTabelaCabe(transactions);
  const view = isCompact || !tableFits ? 'cards' : visualizacaoDosDados(dados, ehTablet, preferredView);
  const filtered = temFiltrosAtivos(query);

  const { visaoAlvo, emTroca, alterarVisualizacao, animandoTroca } = useTrocaDeVisualizacao({
    preferredView,
    setPreferredView,
    view,
    isCompact,
    tableFits,
    movimentoReduzido,
  });

  const mostrarOrdenacao = view === 'cards' && !isCompact && !emTroca;
  const { ordenacaoMontada, ordenacaoNosFiltros } = useLugarDaOrdenacao({
    toolbarRef,
    mostrarOrdenacao,
    isCompact,
    movimentoReduzido,
    medirDeNovo: [categories, sources, tipo],
  });

  const { saving, removing, setRemoving, handleSubmit, handleDelete } = useGravacaoLancamento(
    formulario.editing,
    () => {
      formulario.fechar();
      recarregar();
    },
    recarregar,
  );

  const patchQuery = (patch: Partial<ConsultaLancamento>) => setQuery((current) => ({ ...current, ...patch }));
  const clearFilters = () => {
    setQuery(semFiltros);
    buscaRef.current?.focus();
  };
  const handleSort = (field: OrdenacaoLancamento) => setQuery((current) => ordenarPor(current, field));

  const ordenacao = (saindo = false, tamanho: 'sm' | 'md' = 'md') => (
    <OrdenacaoLancamentos
      campoOrdenacao={query.campoOrdenacao}
      direcaoOrdenacao={query.direcaoOrdenacao}
      aoOrdenar={handleSort}
      saindo={saindo}
      tamanho={tamanho}
    />
  );

  return (
    <div className={styles.tela}>
      <CabecalhoPagina
        titulo={titulo}
        descricao={descricao}
        acoes={<AcoesNovoLancamento tipo={tipo} aoCriar={formulario.abrirCriacao} />}
      />

      <Painel espacamento="sm" className={styles.painel}>
        <div className={styles.toolbar} ref={toolbarRef}>
          <FiltrosLancamentos
            buscaRef={buscaRef}
            consulta={query}
            aoAlterar={patchQuery}
            aoLimpar={clearFilters}
            categorias={categories}
            origens={sources}
            tipoCategoria={tipo === 'RECEITA' || tipo === 'DESPESA' ? tipo : undefined}
            mostrarFiltroTipo={!tipo}
            mostrarFiltroCategoria={tipo !== 'TRANSFERENCIA'}
            ordenacao={ordenacaoMontada && ordenacaoNosFiltros ? ordenacao(!mostrarOrdenacao) : null}
          />

          <div className={styles.summary}>
            <div className={styles.summaryCount}>
              <span className={styles.summaryLabel}>
                {formatarInteiro(quantidadeTotal)} {quantidadeTotal === 1 ? 'lançamento' : 'lançamentos'}
              </span>

              {isCompact || !tableFits ? null : (
                <AlternadorVisualizacao valor={visaoAlvo} aoAlterar={alterarVisualizacao} />
              )}

              {ordenacaoMontada && !ordenacaoNosFiltros ? ordenacao(!mostrarOrdenacao, 'sm') : null}
            </div>
            <ResultadoDoPeriodo tipo={tipo} total={dados?.resultado ?? 0} />
          </div>
        </div>

        {carregando && !dados ? (
          <BlocoCarregando linhas={6} altura={320} />
        ) : erro ? (
          <EstadoVazio
            titulo="Não foi possível carregar os lançamentos"
            descricao={erro.message}
            acao={
              <Botao variante="secondary" onClick={recarregar}>
                Tentar de novo
              </Botao>
            }
          />
        ) : (
          <div
            ref={listaRef}
            className={juntarClasses(
              'refreshing',
              styles.lista,
              transactions.length === dados?.tamanho && (view === 'cards' ? styles.preencherCartoes : styles.preencher),
              animandoTroca && styles.trocaVisao,
              emTroca && styles.saidaVisao,
            )}
            aria-busy={carregando}
            aria-label={`Lançamentos, página ${pagina + 1} de ${Math.max(1, dados?.quantidadePaginas ?? 1)}`}
            tabIndex={-1}
            style={alturaReservada ? { minHeight: alturaReservada } : undefined}
          >
            {trocandoPagina ? (
              <BlocoCarregando linhas={10} altura={alturaReservada ?? 320} />
            ) : transactions.length === 0 ? (
              <ListaSemLancamentos
                filtered={filtered}
                aoLimpar={clearFilters}
                aoCriar={() => formulario.abrirCriacao(tipo ?? 'DESPESA')}
              />
            ) : (
              <ListaDeLancamentos
                transactions={transactions}
                view={view}
                isCompact={isCompact}
                tipo={tipo}
                query={query}
                tableRef={tableRef}
                ordenacao={ordenacao()}
                aoOrdenar={handleSort}
                aoEditar={openEdit}
                aoExcluir={setRemoving}
              />
            )}
          </div>
        )}
      </Painel>

      {dados && !erro ? (
        <Paginacao
          pagina={pagina}
          quantidadePaginas={dados.quantidadePaginas}
          quantidadeTotal={quantidadeTotal}
          tamanho={tamanhoPagina}
          rotulo="Páginas dos lançamentos"
          aoMudar={irParaPagina}
          className={styles.paginacao}
        />
      ) : null}

      <FormulariosDoLancamento
        formulario={formulario}
        categories={categories}
        sources={sources}
        saving={saving}
        aoEnviar={handleSubmit}
      />

      <DialogoConfirmacao
        aberto={removing !== null}
        titulo="Excluir lançamento"
        descricao="Esta ação não pode ser desfeita."
        rotuloConfirmar="Excluir"
        carregando={saving}
        aoConfirmar={handleDelete}
        aoCancelar={() => setRemoving(null)}
      >
        {removing ? <ConteudoDaExclusao removing={removing} /> : null}
      </DialogoConfirmacao>
    </div>
  );
}
