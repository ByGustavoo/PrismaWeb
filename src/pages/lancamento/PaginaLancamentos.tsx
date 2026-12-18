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
  itensQueCabem,
} from '@/components/lancamento';
import type { ConsultaLancamento, MedidasDaLista, VisualizacaoLancamentos } from '@/components/lancamento';
import { Botao, Painel, DialogoConfirmacao, EstadoVazio, BlocoCarregando, Paginacao } from '@/components/ui';
import { CHAVE_VISUALIZACAO_LANCAMENTOS, ESPERA_ENTRE_TECLAS_MS } from '@/constants/aplicacao';
import {
  TAMANHO_PAGINA_LANCAMENTOS,
  TAMANHO_PAGINA_LANCAMENTOS_CARTOES,
  ALTURA_ESTIMADA_CABECALHO_TABELA_PX,
  BORDA_ESTIMADA_LINHA_TABELA_PX,
  ALTURA_ESTIMADA_CARTAO_LANCAMENTO_PX,
  ESPACO_ESTIMADO_CARTOES_LANCAMENTO_PX,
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
import { useGravacao } from '@/hooks/useGravacao';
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

type PaginaDaVisao = PaginaLancamentosResponseDTO & { visao: VisualizacaoLancamentos };

interface MedidaDaLista {
  visao: VisualizacaoLancamentos;
  itens: number;
  altura: number;
}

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
  dados: PaginaDaVisao | null,
  ehTablet: boolean,
  preferredView: VisualizacaoLancamentos,
): VisualizacaoLancamentos {
  if (!dados || ehTablet) return preferredView;
  return dados.visao;
}

function medidasDaTabela(lista: HTMLElement): MedidasDaLista {
  const linha = lista.querySelector('tbody tr');
  const cabecalho = lista.querySelector('thead');
  const altura = parseFloat(getComputedStyle(lista).getPropertyValue('--altura-linha-lancamento')) || 0;
  const borda = linha ? parseFloat(getComputedStyle(linha).borderBottomWidth) || 0 : BORDA_ESTIMADA_LINHA_TABELA_PX;
  return {
    disponivel: lista.clientHeight,
    cabecalho: cabecalho ? cabecalho.getBoundingClientRect().height : ALTURA_ESTIMADA_CABECALHO_TABELA_PX,
    item: altura + borda,
    espaco: 0,
  };
}

function medidasDosCartoes(lista: HTMLElement): MedidasDaLista {
  const conteudo = lista.querySelector<HTMLElement>('[data-conteudo-cartao]');
  const cartao = conteudo?.closest('li');
  const grupo = cartao?.parentElement;
  return {
    disponivel: lista.clientHeight,
    cabecalho: 0,
    item: conteudo && cartao ? conteudo.offsetHeight + cartao.offsetHeight - cartao.clientHeight : ALTURA_ESTIMADA_CARTAO_LANCAMENTO_PX,
    espaco: grupo ? parseFloat(getComputedStyle(grupo).rowGap) || 0 : ESPACO_ESTIMADO_CARTOES_LANCAMENTO_PX,
  };
}

function medidaDaLista(lista: HTMLElement, visao: VisualizacaoLancamentos): MedidaDaLista {
  const medidas = visao === 'cards' ? medidasDosCartoes(lista) : medidasDaTabela(lista);
  const maximo = visao === 'cards' ? TAMANHO_PAGINA_LANCAMENTOS_CARTOES : TAMANHO_PAGINA_LANCAMENTOS;
  return { visao, itens: itensQueCabem(medidas, maximo), altura: medidas.disponivel };
}

function mesmaMedida(atual: MedidaDaLista | null, nova: MedidaDaLista): boolean {
  return atual !== null && atual.visao === nova.visao && atual.itens === nova.itens && atual.altura === nova.altura;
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

function useItensQueCabem(lista: HTMLDivElement | null, visao: VisualizacaoLancamentos | null): MedidaDaLista | null {
  const [medida, setMedida] = useState<MedidaDaLista | null>(null);

  useLayoutEffect(() => {
    if (!lista || !visao) return;
    const medir = () => {
      const nova = medidaDaLista(lista, visao);
      setMedida((atual) => (mesmaMedida(atual, nova) ? atual : nova));
    };
    medir();
    const tamanho = new ResizeObserver(medir);
    tamanho.observe(lista);
    const conteudo = new MutationObserver(medir);
    conteudo.observe(lista, { childList: true, subtree: true });
    return () => {
      tamanho.disconnect();
      conteudo.disconnect();
    };
  }, [lista, visao]);

  return medida && medida.visao === visao ? medida : null;
}

function usePaginaDeLancamentos(
  query: ConsultaLancamento,
  tipo: TipoLancamento | undefined,
  pedido: { tamanho: number | null; visao: VisualizacaoLancamentos },
  lista: HTMLDivElement | null,
  movimentoReduzido: boolean,
) {
  const { tamanho: tamanhoPagina, visao } = pedido;
  const [paginacao, setPaginacao] = useState({ chave: '', inicio: 0 });
  const [alturaReservada, setAlturaReservada] = useState<number | null>(null);

  const buscaComAtraso = useValorComAtraso(query.busca, ESPERA_ENTRE_TECLAS_MS);
  const buscaParaServidor = query.busca.trim() === '' ? '' : buscaComAtraso;
  const consultaServidor = useMemo(() => ({ ...query, busca: buscaParaServidor }), [query, buscaParaServidor]);
  const chaveFiltro = JSON.stringify(paraFiltroDoServidor(consultaServidor, tipo, 0, TAMANHO_PAGINA_LANCAMENTOS));
  if (paginacao.chave !== chaveFiltro) setPaginacao({ chave: chaveFiltro, inicio: 0 });
  const inicio = paginacao.chave === chaveFiltro ? paginacao.inicio : 0;
  const pagina = tamanhoPagina ? Math.floor(inicio / tamanhoPagina) : 0;

  const fetchTransactions = useCallback(
    (signal: AbortSignal): Promise<PaginaDaVisao> =>
      tamanhoPagina === null
        ? new Promise<PaginaDaVisao>(() => undefined)
        : lancamentoService
            .listar(paraFiltroDoServidor(consultaServidor, tipo, pagina, tamanhoPagina), signal)
            .then((dados) => ({ ...dados, visao })),
    [consultaServidor, tipo, pagina, tamanhoPagina, visao],
  );

  const resultado = useDadosAssincronos(fetchTransactions, [chaveFiltro, pagina, tamanhoPagina, visao]);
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
    setAlturaReservada(lista?.offsetHeight ?? null);
    setPaginacao({ chave: chaveFiltro, inicio: destino * (tamanhoPagina ?? TAMANHO_PAGINA_LANCAMENTOS) });
    lista?.scrollIntoView({ block: 'start', behavior: movimentoReduzido ? 'auto' : 'smooth' });
    lista?.focus({ preventScroll: true });
  };

  return { ...resultado, pagina, trocandoPagina, alturaReservada, irParaPagina };
}

function useAberturaDoLancamento(
  abrirEdicao: (transaction: LancamentoResponseDTO) => void,
  dados: PaginaDaVisao | null,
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
  const { salvando, gravar } = useGravacao();
  const [removing, setRemoving] = useState<LancamentoResponseDTO | null>(null);

  const handleSubmit = async (payload: LancamentoRequestDTO) => {
    const noun = rotuloTipoLancamento[payload.tipo];
    const gravou = await gravar(
      () => (editing ? lancamentoService.atualizar(editing.id, payload) : lancamentoService.criar(payload)),
      {
        titulo: editing ? `${noun} atualizada com sucesso!` : `${noun} cadastrada com sucesso!`,
        descricao: detalheDoLancamento(payload),
      },
      'Não foi possível salvar o lançamento!',
    );
    if (gravou) aoSalvar();
  };

  const handleDelete = async () => {
    if (!removing) return;
    const excluiu = await gravar(
      () => lancamentoService.excluir(removing.id),
      { titulo: `${rotuloTipoLancamento[removing.tipo]} excluída com sucesso!`, descricao: removing.descricao },
      'Não foi possível excluir o lançamento!',
    );
    if (!excluiu) return;
    setRemoving(null);
    aoExcluir();
  };

  return { saving: salvando, removing, setRemoving, handleSubmit, handleDelete };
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
  const [lista, setLista] = useState<HTMLDivElement | null>(null);
  const [tabelaNaoCabe, setTabelaNaoCabe] = useState(false);
  const visaoDoPedido: VisualizacaoLancamentos = preferredView === 'cards' || tabelaNaoCabe ? 'cards' : 'table';
  const medida = useItensQueCabem(lista, ehTablet ? null : visaoDoPedido);
  const tamanhoPagina = ehTablet ? TAMANHO_PAGINA_LANCAMENTOS : (medida?.itens ?? null);

  const { dados, carregando, erro, recarregar, pagina, trocandoPagina, alturaReservada, irParaPagina } =
    usePaginaDeLancamentos(query, tipo, { tamanho: tamanhoPagina, visao: visaoDoPedido }, lista, movimentoReduzido);
  const openEdit = useAberturaDoLancamento(formulario.abrirEdicao, dados, pendingEditId, setPendingEditId);

  const transactions = useMemo(() => dados?.itens ?? [], [dados]);
  const quantidadeTotal = dados?.quantidadeTotal ?? 0;
  const { areaRef: toolbarRef, tabelaRef: tableRef, cabe, cabeNaLargura } = useTabelaCabe(transactions);
  if (tabelaNaoCabe === cabeNaLargura) setTabelaNaoCabe(!cabeNaLargura);
  const tableFits = cabe && cabeNaLargura;
  const paginaDesatualizada = dados !== null && tamanhoPagina !== null && dados.tamanho !== tamanhoPagina;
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

        {erro ? (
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
            ref={setLista}
            className={juntarClasses(
              dados && 'refreshing',
              styles.lista,
              transactions.length === dados?.tamanho && (view === 'cards' ? styles.preencherCartoes : styles.preencher),
              animandoTroca && styles.trocaVisao,
              emTroca && styles.saidaVisao,
            )}
            aria-busy={carregando || tamanhoPagina === null || paginaDesatualizada}
            aria-label={`Lançamentos, página ${pagina + 1} de ${Math.max(1, dados?.quantidadePaginas ?? 1)}`}
            tabIndex={-1}
            style={alturaReservada ? { minHeight: alturaReservada } : undefined}
          >
            {!dados ? (
              <BlocoCarregando linhas={6} altura={medida?.altura ?? 320} />
            ) : trocandoPagina ? (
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

      {dados && !erro && dados.quantidadePaginas > 1 ? (
        <Paginacao
          pagina={pagina}
          quantidadePaginas={dados.quantidadePaginas}
          quantidadeTotal={quantidadeTotal}
          tamanho={dados.tamanho}
          rotulo="Páginas dos lançamentos"
          aoMudar={irParaPagina}
          className={styles.paginacao}
        />
      ) : erro ? null : (
        <div className={styles.paginacao} aria-hidden="true" />
      )}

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
