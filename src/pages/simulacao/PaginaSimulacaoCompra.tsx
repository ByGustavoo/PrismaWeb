import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ModalFormularioParcelamento } from '@/components/compraparcelada';
import type { CompraInicial } from '@/components/compraparcelada';
import { ModalFormularioLancamento } from '@/components/lancamento';
import type { LancamentoInicial } from '@/components/lancamento';
import { CabecalhoPagina } from '@/components/layout';
import {
  EsqueletoSimulacao,
  FormasDePagamento,
  FormularioSimulacao,
  GraficoSimulacao,
  SEM_CARTAO,
  entradaInicial,
  errosDaEntrada,
  paraFiltro,
} from '@/components/simulacao';
import type { EntradaSimulacao } from '@/components/simulacao';
import { Botao, EstadoVazio, Painel } from '@/components/ui';
import { CHAVE_SALDO_MINIMO, ESPERA_ENTRE_TECLAS_MS } from '@/constants/aplicacao';
import { ehCartaoCredito } from '@/constants/cartao/cartao';
import type { CartaoCredito } from '@/constants/cartao/cartao';
import { rotuloQuantidadeParcelas } from '@/constants/compraparcelada/compraParcelada';
import { limitesTexto } from '@/constants/validacao';
import { useArmazenamentoLocal } from '@/hooks/useArmazenamentoLocal';
import { useCatalogo } from '@/hooks/useCatalogo';
import { useDadosAssincronos } from '@/hooks/useDadosAssincronos';
import { useSaidaAnimada } from '@/hooks/useSaidaAnimada';
import { useValidacaoFormulario } from '@/hooks/useValidacaoFormulario';
import { useValorComAtraso } from '@/hooks/useValorComAtraso';
import { useAvisos } from '@/providers/ProvedorAvisos';
import { useNotificacoes } from '@/providers/ProvedorNotificacoes';
import { PARAMETRO_META } from '@/routes/caminhos';
import { cartaoService, compraParceladaService, lancamentoService, metaService, simulacaoService } from '@/services';
import type {
  CartaoResponseDTO,
  CompraParceladaRequestDTO,
  FormaCompra,
  LancamentoRequestDTO,
  OpcaoCompraResponseDTO,
  SimulacaoRequestDTO,
  SimulacaoResponseDTO,
} from '@/types';
import { paraEntradaValor } from '@/utils/formatacao';
import styles from './PaginaSimulacaoCompra.module.css';

interface ResultadoDaSimulacaoProps {
  simulacao: SimulacaoResponseDTO;
  carregando: boolean;
  nomeCartao: string | undefined;
  aoCadastrar: (opcao: OpcaoCompraResponseDTO) => void;
}

const limites = { descricao: limitesTexto.descricao };
const TEMPO_MINIMO_DO_ESQUELETO_MS = 650;

function cartoesParaParcelar(cartoes: CartaoResponseDTO[]): CartaoCredito[] {
  return cartoes.filter(ehCartaoCredito).filter((cartao) => cartao.situacao === 'ATIVO');
}

function usePrecoDaMeta(aoChegar: (descricao: string, valor: string) => void) {
  const [searchParams, setSearchParams] = useSearchParams();
  const [idMeta, setIdMeta] = useState<string | null>(null);
  const toast = useNotificacoes();
  const aoChegarRef = useRef(aoChegar);
  aoChegarRef.current = aoChegar;

  useEffect(() => {
    const pedida = searchParams.get(PARAMETRO_META);
    if (!pedida) return;
    setIdMeta(pedida);
    setSearchParams({}, { replace: true });
  }, [searchParams, setSearchParams]);

  useEffect(() => {
    if (!idMeta) return;
    const controller = new AbortController();

    metaService
      .listar({}, controller.signal)
      .then((resumo) => {
        const acompanhamento = resumo.itens.find((item) => item.meta.id === idMeta);
        if (acompanhamento) aoChegarRef.current(acompanhamento.meta.nome, paraEntradaValor(acompanhamento.analise.precoAtual));
      })
      .catch((erro: unknown) => {
        if (!controller.signal.aborted) toast.erro('Não foi possível carregar a meta!', erro);
      });

    return () => controller.abort();
  }, [idMeta, toast]);
}

function useEntradaDaSimulacao(cartoes: CartaoCredito[], cartoesProntos: boolean) {
  const [saldoGuardado, guardarSaldo] = useArmazenamentoLocal(CHAVE_SALDO_MINIMO, '');
  const [entrada, setEntrada] = useState<EntradaSimulacao>(() => entradaInicial(String(saldoGuardado)));
  const [precoDaMeta, setPrecoDaMeta] = useState(false);

  useEffect(() => {
    if (!cartoesProntos) return;
    setEntrada((atual) => (atual.idCartao ? atual : { ...atual, idCartao: cartoes[0]?.id ?? SEM_CARTAO }));
  }, [cartoes, cartoesProntos]);

  const alterar = (mudanca: Partial<EntradaSimulacao>) => {
    setEntrada((atual) => ({ ...atual, ...mudanca }));
    if (mudanca.valorAVista !== undefined) setPrecoDaMeta(false);
    if (mudanca.saldoMinimo !== undefined) guardarSaldo(mudanca.saldoMinimo);
  };

  const limpar = () => alterar({ descricao: '', valorAVista: '', valorParcelado: '' });

  usePrecoDaMeta((descricao, valorAVista) => {
    alterar({ descricao, valorAVista, valorParcelado: '' });
    setPrecoDaMeta(true);
  });

  return { entrada, precoDaMeta, alterar, limpar };
}

function useSimulacao(filtro: SimulacaoRequestDTO | null) {
  const chave = JSON.stringify(filtro);
  const chavePedida = useValorComAtraso(chave, ESPERA_ENTRE_TECLAS_MS);

  const resultado = useDadosAssincronos<SimulacaoResponseDTO | null>(
    (signal) => {
      const pedido = JSON.parse(chavePedida) as SimulacaoRequestDTO | null;
      return pedido ? simulacaoService.simularCompra(pedido, signal) : Promise.resolve(null);
    },
    [chavePedida],
  );

  return { ...resultado, carregando: resultado.carregando || chave !== chavePedida };
}

function useEsqueletoVisto(): boolean {
  const [visto, setVisto] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  useEffect(() => {
    const timer = window.setTimeout(() => setVisto(true), TEMPO_MINIMO_DO_ESQUELETO_MS);
    return () => window.clearTimeout(timer);
  }, []);

  return visto;
}

function useCadastroDaCompra(aoSalvar: () => void) {
  const toast = useNotificacoes();
  const { atualizarAvisos } = useAvisos();
  const [salvando, setSalvando] = useState(false);

  const gravar = async (pedido: () => Promise<unknown>, titulo: string, detalhe: string) => {
    setSalvando(true);

    try {
      await pedido();
      toast.sucesso(titulo, detalhe);
      atualizarAvisos();
      aoSalvar();
    } catch (erro) {
      toast.erro('Não foi possível cadastrar a compra!', erro);
    } finally {
      setSalvando(false);
    }
  };

  const cadastrarAVista = (payload: LancamentoRequestDTO) =>
    gravar(() => lancamentoService.criar(payload), 'Despesa cadastrada com sucesso!', payload.descricao);

  const cadastrarNoCartao = (payload: CompraParceladaRequestDTO) =>
    gravar(
      () => compraParceladaService.criar(payload),
      payload.parcelas === 1 ? 'Compra à vista cadastrada com sucesso!' : 'Compra parcelada cadastrada com sucesso!',
      `${rotuloQuantidadeParcelas(payload.parcelas)} — ${payload.descricao}`,
    );

  return { salvando, cadastrarAVista, cadastrarNoCartao };
}

function ResultadoDaSimulacao({ simulacao, carregando, nomeCartao, aoCadastrar }: ResultadoDaSimulacaoProps) {
  const [destaque, setDestaque] = useState<FormaCompra | null>(null);

  return (
    <div className={`${styles.resultado} refreshing`} aria-busy={carregando} data-destaque={destaque ?? undefined}>
      <GraficoSimulacao simulacao={simulacao} className={styles.grafico} />
      <FormasDePagamento simulacao={simulacao} nomeCartao={nomeCartao} aoCadastrar={aoCadastrar} aoDestacar={setDestaque} />
    </div>
  );
}

export function PaginaSimulacaoCompra() {
  const telaRef = useSaidaAnimada<HTMLDivElement>('dar-lugar');
  const buscarCartoes = useCallback((signal: AbortSignal) => cartaoService.listar(signal), []);
  const cartoesCarregados = useDadosAssincronos(buscarCartoes);
  const todosCartoes = useMemo(() => cartoesCarregados.dados ?? [], [cartoesCarregados.dados]);
  const cartoes = useMemo(() => cartoesParaParcelar(todosCartoes), [todosCartoes]);
  const { categorias, origens } = useCatalogo();

  const { entrada, precoDaMeta, alterar, limpar } = useEntradaDaSimulacao(cartoes, !cartoesCarregados.carregando);
  const { erros, tocar, reiniciar } = useValidacaoFormulario(entrada, errosDaEntrada, { limites });
  const simulacao = useSimulacao(paraFiltro(entrada));
  const esqueletoVisto = useEsqueletoVisto();

  const [compraInicial, setCompraInicial] = useState<CompraInicial | null>(null);
  const [lancamentoInicial, setLancamentoInicial] = useState<LancamentoInicial | null>(null);

  const fecharCadastro = () => {
    setCompraInicial(null);
    setLancamentoInicial(null);
  };

  const cadastro = useCadastroDaCompra(() => {
    fecharCadastro();
    limpar();
    reiniciar();
  });

  const abrirCadastro = (opcao: OpcaoCompraResponseDTO) => {
    const descricao = entrada.descricao.trim();
    const valor = paraEntradaValor(opcao.valorTotal);

    if (opcao.forma === 'A_VISTA') setLancamentoInicial({ descricao, valor });
    else setCompraInicial({ descricao, valorTotal: valor, parcelas: String(opcao.parcelas ?? 1), idCartao: entrada.idCartao });
  };

  return (
    <>
      <div ref={telaRef} className={styles.tela}>
        <CabecalhoPagina
          titulo="Posso comprar?"
          descricao="Simule uma compra e veja o que ela faz com os próximos meses, sem gravar nada"
        />

        <div className={styles.layout}>
          <FormularioSimulacao
            entrada={entrada}
            erros={erros}
            cartoes={cartoes}
            carregandoCartoes={cartoesCarregados.carregando && !cartoesCarregados.dados}
            precoDaMeta={precoDaMeta}
            aoAlterar={alterar}
            aoTocar={tocar}
          />

          {simulacao.erro ? (
            <Painel espacamento="none" className={styles.centro}>
              <EstadoVazio
                titulo="Não foi possível simular a compra"
                descricao={simulacao.erro.message}
                acao={
                  <Botao variante="secondary" onClick={simulacao.recarregar}>
                    Tentar de novo
                  </Botao>
                }
              />
            </Painel>
          ) : simulacao.dados && esqueletoVisto ? (
            <ResultadoDaSimulacao
              simulacao={simulacao.dados}
              carregando={simulacao.carregando}
              nomeCartao={cartoes.find((cartao) => cartao.id === entrada.idCartao)?.nome}
              aoCadastrar={abrirCadastro}
            />
          ) : (
            <EsqueletoSimulacao className={styles.resultado} classNameGrafico={styles.grafico} />
          )}
        </div>
      </div>

      <ModalFormularioLancamento
        aberto={lancamentoInicial !== null}
        tipo="DESPESA"
        lancamento={null}
        inicial={lancamentoInicial}
        categorias={categorias}
        origens={origens}
        salvando={cadastro.salvando}
        aoEnviar={(payload) => void cadastro.cadastrarAVista(payload)}
        aoFechar={fecharCadastro}
      />

      <ModalFormularioParcelamento
        aberto={compraInicial !== null}
        compra={null}
        inicial={compraInicial}
        cartoes={todosCartoes}
        categorias={categorias}
        salvando={cadastro.salvando}
        aoEnviar={(payload) => void cadastro.cadastrarNoCartao(payload)}
        aoFechar={fecharCadastro}
      />
    </>
  );
}
