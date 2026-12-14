import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Plus, TrendingUp } from 'lucide-react';
import { ValorMonetario, BarraResumo, PercentualComSinal } from '@/components/comum';
import {
  GraficoAlocacao,
  CartaoInvestimento,
  ModalDetalheInvestimento,
  ModalFormularioInvestimento,
  GraficoCarteira,
  custoDaCompra,
  tomRendimento,
  valorDaVenda,
} from '@/components/investimento';
import type { AcaoRegistroInvestimento, ResultadoFormularioInvestimento } from '@/components/investimento';
import { nomeDoInvestimento, rotuloQuantidadeAcoes } from '@/constants/investimento/investimento';
import type { AcaoPorQuantidade } from '@/constants/investimento/investimento';
import { CabecalhoPagina } from '@/components/layout';
import { Botao, Painel, DialogoConfirmacao, EstadoVazio, BlocoCarregando } from '@/components/ui';
import { useDadosAssincronos } from '@/hooks/useDadosAssincronos';
import { useAvisos } from '@/providers/ProvedorAvisos';
import { useNotificacoes } from '@/providers/ProvedorNotificacoes';
import { PARAMETRO_INVESTIMENTO } from '@/routes/caminhos';
import { contaService, investimentoService } from '@/services';
import type {
  AporteInvestimentoRequestDTO,
  CarteiraResponseDTO,
  CotacaoAcaoRequestDTO,
  InvestimentoResponseDTO,
  NegociacaoAcaoRequestDTO,
  PosicaoResponseDTO,
  ResgateInvestimentoRequestDTO,
  SaldoInvestimentoRequestDTO,
} from '@/types';
import { formatarMoeda } from '@/utils/formatacao';
import styles from './PaginaInvestimentos.module.css';

interface Confirmacao {
  titulo: string;
  descricao: string;
}

interface DetalheAberto {
  id: string;
  acao: AcaoRegistroInvestimento;
}

type Enviar = (request: () => Promise<Confirmacao | null>, falha: string, depois?: () => void) => Promise<boolean>;

async function salvarCadastro(result: ResultadoFormularioInvestimento, editing: InvestimentoResponseDTO | null): Promise<Confirmacao | null> {
  if (result.modo === 'update') {
    if (!editing) return null;
    await investimentoService.atualizar(editing.id, result.dados);
    return result.dados.codigo
      ? { titulo: 'Ação atualizada com sucesso!', descricao: `${result.dados.codigo} — ${result.dados.nome}` }
      : { titulo: 'Investimento atualizado com sucesso!', descricao: result.dados.nome };
  }

  if (result.modo === 'createAcao') {
    await investimentoService.criarAcao(result.dados);
    return { titulo: 'Ação cadastrada com sucesso!', descricao: `${result.dados.codigo} — ${result.dados.nome}` };
  }

  await investimentoService.criar(result.dados);
  return { titulo: 'Investimento cadastrado com sucesso!', descricao: result.dados.nome };
}

function descricaoDaNegociacao(share: AcaoPorQuantidade, quantidade: number, total: number): string {
  return `${share.codigo} — ${rotuloQuantidadeAcoes(quantidade)} por ${formatarMoeda(total)}`;
}

function dicaDoTotalInvestido(dados: CarteiraResponseDTO): string {
  const posicoes = dados.posicoes.length;
  const tipos = dados.alocacao.length;
  return `${posicoes} ${posicoes === 1 ? 'posição' : 'posições'} em ${tipos} ${tipos === 1 ? 'tipo de ativo' : 'tipos de ativo'}`;
}

function useEnvioInvestimento(aoMudar: () => void) {
  const toast = useNotificacoes();
  const [saving, setSaving] = useState(false);

  const enviar: Enviar = async (request, falha, depois) => {
    setSaving(true);

    try {
      const confirmacao = await request();
      if (confirmacao) toast.sucesso(confirmacao.titulo, confirmacao.descricao);
      depois?.();
      aoMudar();
      return true;
    } catch (causa) {
      toast.erro(falha, causa);
      return false;
    } finally {
      setSaving(false);
    }
  };

  return { saving, setSaving, enviar };
}

function useMovimentacoes(enviar: Enviar) {
  const movimentar = (request: () => Promise<unknown>, confirmacao: Confirmacao, falha: string) =>
    enviar(async () => {
      await request();
      return confirmacao;
    }, falha);

  return {
    aoRegistrarAporte: (investment: InvestimentoResponseDTO, payload: AporteInvestimentoRequestDTO) =>
      movimentar(
        () => investimentoService.adicionarAporte(investment.id, payload),
        { titulo: 'Aporte adicionado com sucesso!', descricao: `${investment.nome} — ${formatarMoeda(payload.valor)}` },
        'Não foi possível adicionar o aporte!',
      ),
    aoRegistrarResgate: (investment: InvestimentoResponseDTO, payload: ResgateInvestimentoRequestDTO) =>
      movimentar(
        () => investimentoService.registrarResgate(investment.id, payload),
        { titulo: 'Resgate registrado com sucesso!', descricao: `${investment.nome} — ${formatarMoeda(payload.valor)}` },
        'Não foi possível registrar o resgate!',
      ),
    aoAtualizarSaldo: (investment: InvestimentoResponseDTO, payload: SaldoInvestimentoRequestDTO) =>
      movimentar(
        () => investimentoService.atualizarSaldo(investment.id, payload),
        { titulo: 'Saldo atualizado com sucesso!', descricao: `${investment.nome} — ${formatarMoeda(payload.valorAtual)}` },
        'Não foi possível atualizar o saldo!',
      ),
    aoRegistrarCompra: (share: AcaoPorQuantidade, payload: NegociacaoAcaoRequestDTO) =>
      movimentar(
        () => investimentoService.registrarCompra(share.id, payload),
        {
          titulo: 'Compra registrada com sucesso!',
          descricao: descricaoDaNegociacao(share, payload.quantidade, custoDaCompra(payload.quantidade, payload.precoUnitario, payload.taxas)),
        },
        'Não foi possível registrar a compra!',
      ),
    aoRegistrarVenda: (share: AcaoPorQuantidade, payload: NegociacaoAcaoRequestDTO) =>
      movimentar(
        () => investimentoService.registrarVenda(share.id, payload),
        {
          titulo: 'Venda registrada com sucesso!',
          descricao: descricaoDaNegociacao(share, payload.quantidade, valorDaVenda(payload.quantidade, payload.precoUnitario, payload.taxas)),
        },
        'Não foi possível registrar a venda!',
      ),
    aoRegistrarCotacao: (share: AcaoPorQuantidade, payload: CotacaoAcaoRequestDTO) =>
      movimentar(
        () => investimentoService.registrarCotacao(share.id, payload),
        { titulo: 'Cotação atualizada com sucesso!', descricao: `${share.codigo} — ${formatarMoeda(payload.cotacao)} por ação` },
        'Não foi possível atualizar a cotação!',
      ),
  };
}

function useExclusaoInvestimento(setSaving: (saving: boolean) => void, aoExcluir: () => void) {
  const toast = useNotificacoes();
  const [removing, setRemoving] = useState<PosicaoResponseDTO | null>(null);

  const handleDelete = async () => {
    if (!removing) return;
    setSaving(true);

    try {
      await investimentoService.excluir(removing.investimento.id);
      toast.sucesso('Investimento excluído com sucesso!', nomeDoInvestimento(removing.investimento));
      setRemoving(null);
      aoExcluir();
    } catch (deleteError) {
      toast.erro('Não foi possível excluir o investimento!', deleteError);
      setRemoving(null);
    } finally {
      setSaving(false);
    }
  };

  return { removing, setRemoving, handleDelete };
}

function EsqueletoInvestimentos() {
  return (
    <div className={styles.stack} aria-busy="true">
      <Painel espacamento="none">
        <BlocoCarregando linhas={2} altura={92} />
      </Painel>
      <div className={styles.chartsFrame}>
        <div className={styles.charts}>
          <Painel espacamento="none">
            <BlocoCarregando linhas={3} altura={280} />
          </Painel>
          <Painel espacamento="none">
            <BlocoCarregando linhas={3} altura={280} />
          </Painel>
        </div>
      </div>
    </div>
  );
}

function DicaDaReserva({ dados }: { dados: CarteiraResponseDTO }) {
  const { quantidade, rendimento } = dados.reserva;
  if (quantidade === 0) return <>Nenhum investimento marcado como reserva</>;

  return (
    <>
      {quantidade} {quantidade === 1 ? 'investimento' : 'investimentos'} — Rendeu{' '}
      <ValorMonetario valor={rendimento} tamanho="sm" tom={tomRendimento(rendimento)} sinal="auto" />
    </>
  );
}

function ResumoDaCarteira({ dados }: { dados: CarteiraResponseDTO }) {
  return (
    <BarraResumo
      itens={[
        {
          rotulo: 'Total investido',
          valor: <ValorMonetario valor={dados.aportado} contarAoAparecer />,
          dica: dicaDoTotalInvestido(dados),
        },
        {
          rotulo: 'Valor atual',
          valor: <ValorMonetario valor={dados.valorAtual} tamanho="lg" animar contarAoAparecer />,
          dica: 'Soma do valor de mercado das posições',
        },
        {
          rotulo: dados.rendimento >= 0 ? 'Lucro' : 'Prejuízo',
          valor: <ValorMonetario valor={dados.rendimento} tom={tomRendimento(dados.rendimento)} sinal="auto" contarAoAparecer />,
          dica: 'Diferença entre o valor atual e o aportado',
        },
        {
          rotulo: 'Rentabilidade',
          valor: (
            <PercentualComSinal
              valor={dados.rentabilidade * 100}
              className={`${styles.percent} ${dados.rendimento >= 0 ? styles.up : styles.down}`}
            />
          ),
          dica: 'Sobre o total aportado, desde o primeiro aporte',
        },
        {
          rotulo: 'Reserva de emergência',
          valor: <ValorMonetario valor={dados.reserva.valorAtual} animar contarAoAparecer />,
          dica: <DicaDaReserva dados={dados} />,
        },
      ]}
    />
  );
}

function ListaDePosicoes({
  positions,
  aoAbrir,
  aoExcluir,
}: {
  positions: PosicaoResponseDTO[];
  aoAbrir: (detalhe: DetalheAberto) => void;
  aoExcluir: (position: PosicaoResponseDTO) => void;
}) {
  return (
    <section className={styles.section}>
      <h2 className={styles.sectionTitle}>Posições</h2>
      <ul className={styles.grid}>
        {positions.map((position) => (
          <CartaoInvestimento
            key={position.investimento.id}
            posicao={position}
            aoAbrir={(item) => aoAbrir({ id: item.investimento.id, acao: 'saldo' })}
            aoAdicionarAporte={(item) => aoAbrir({ id: item.investimento.id, acao: 'aporte' })}
            aoExcluir={aoExcluir}
          />
        ))}
      </ul>
    </section>
  );
}

function ConteudoDaExclusao({ removing }: { removing: PosicaoResponseDTO }) {
  return (
    <>
      <strong className={styles.confirmTitle}>{nomeDoInvestimento(removing.investimento)}</strong>
      <span className={styles.confirmMeta}>{removing.investimento.instituicao}</span>
      <ValorMonetario valor={removing.investimento.valorAtual} />
    </>
  );
}

export function PaginaInvestimentos() {
  const [editing, setEditing] = useState<InvestimentoResponseDTO | null>(null);
  const [creating, setCreating] = useState(false);
  const [detail, setDetail] = useState<DetalheAberto | null>(null);
  const [detailVersion, setDetailVersion] = useState(0);
  const { atualizarAvisos } = useAvisos();
  const [searchParams, setSearchParams] = useSearchParams();

  useEffect(() => {
    const requested = searchParams.get(PARAMETRO_INVESTIMENTO);
    if (!requested) return;
    setDetail({ id: requested, acao: 'saldo' });
    setSearchParams({}, { replace: true });
  }, [searchParams, setSearchParams]);

  const fetchData = useCallback((signal: AbortSignal) => investimentoService.buscarCarteira(signal), []);
  const { dados, carregando, erro, recarregar } = useDadosAssincronos(fetchData);

  const fetchAccounts = useCallback((signal: AbortSignal) => contaService.listar(signal), []);
  const { dados: contas } = useDadosAssincronos(fetchAccounts);
  const accounts = useMemo(() => contas ?? [], [contas]);

  const positions = useMemo(() => dados?.posicoes ?? [], [dados]);

  const { saving, setSaving, enviar } = useEnvioInvestimento(() => {
    recarregar();
    atualizarAvisos();
    setDetailVersion((value) => value + 1);
  });
  const movimentacoes = useMovimentacoes(enviar);
  const exclusao = useExclusaoInvestimento(setSaving, () => {
    recarregar();
    atualizarAvisos();
  });

  const closeForm = () => {
    setCreating(false);
    setEditing(null);
  };

  const handleSubmit = (result: ResultadoFormularioInvestimento) =>
    enviar(() => salvarCadastro(result, editing), 'Não foi possível salvar o investimento!', closeForm);

  return (
    <>
      <CabecalhoPagina
        titulo="Investimentos"
        descricao="Quanto você aportou, quanto a carteira vale hoje e onde o dinheiro está"
        acoes={
          <Botao tamanho="sm" icone={Plus} onClick={() => setCreating(true)}>
            Novo investimento
          </Botao>
        }
      />

      {carregando && !dados ? (
        <EsqueletoInvestimentos />
      ) : erro ? (
        <Painel espacamento="none">
          <EstadoVazio
            titulo="Não foi possível carregar a carteira"
            descricao={erro.message}
            acao={
              <Botao variante="secondary" onClick={recarregar}>
                Tentar de novo
              </Botao>
            }
          />
        </Painel>
      ) : !dados || positions.length === 0 ? (
        <Painel espacamento="none">
          <EstadoVazio
            icone={TrendingUp}
            titulo="Nenhum investimento cadastrado"
            descricao="Cadastre suas posições para acompanhar quanto rendem, como o patrimônio evolui e em que tipo de ativo o dinheiro está."
            acao={
              <Botao icone={Plus} onClick={() => setCreating(true)}>
                Novo investimento
              </Botao>
            }
          />
        </Painel>
      ) : (
        <div className={`${styles.stack} refreshing`} aria-busy={carregando}>
          <ResumoDaCarteira dados={dados} />

          <div className={styles.chartsFrame}>
            <div className={styles.charts}>
              <GraficoCarteira dados={dados.historico} />
              <GraficoAlocacao dados={dados.alocacao} total={dados.valorAtual} />
            </div>
          </div>

          <ListaDePosicoes positions={positions} aoAbrir={setDetail} aoExcluir={exclusao.setRemoving} />
        </div>
      )}

      <ModalDetalheInvestimento
        investimentoId={detail?.id ?? null}
        acaoInicial={detail?.acao ?? 'aporte'}
        versao={detailVersion}
        contas={accounts}
        salvando={saving}
        aoFechar={() => setDetail(null)}
        aoEditar={(investment) => {
          setDetail(null);
          setEditing(investment);
        }}
        aoExcluir={(statement) => {
          setDetail(null);
          exclusao.setRemoving(statement.posicao);
        }}
        {...movimentacoes}
      />

      <ModalFormularioInvestimento
        aberto={creating || editing !== null}
        investimento={editing}
        contas={accounts}
        salvando={saving}
        aoEnviar={(result) => void handleSubmit(result)}
        aoFechar={closeForm}
      />

      <DialogoConfirmacao
        aberto={exclusao.removing !== null}
        titulo="Excluir investimento"
        descricao="A posição sai da carteira com todo o histórico, e as transferências que ela fez nas suas contas também saem. Esta ação não pode ser desfeita."
        rotuloConfirmar="Excluir"
        carregando={saving}
        aoConfirmar={exclusao.handleDelete}
        aoCancelar={() => exclusao.setRemoving(null)}
      >
        {exclusao.removing ? <ConteudoDaExclusao removing={exclusao.removing} /> : null}
      </DialogoConfirmacao>
    </>
  );
}
