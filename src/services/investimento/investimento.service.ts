import { rotasApi, clienteHttp } from '@/api';
import type {
  AcaoRequestDTO,
  AporteInvestimentoRequestDTO,
  AtualizarInvestimentoRequestDTO,
  CarteiraResponseDTO,
  CotacaoAcaoRequestDTO,
  ExtratoInvestimentoResponseDTO,
  ID,
  InvestimentoRequestDTO,
  InvestimentoResponseDTO,
  NegociacaoAcaoRequestDTO,
  ResgateInvestimentoRequestDTO,
  SaldoInvestimentoRequestDTO,
} from '@/types';

export const investimentoService = {
  buscarCarteira(signal?: AbortSignal): Promise<CarteiraResponseDTO> {
    return clienteHttp.get<CarteiraResponseDTO>(rotasApi.investimentos.carteira, { signal });
  },

  buscarExtrato(id: ID, signal?: AbortSignal): Promise<ExtratoInvestimentoResponseDTO> {
    return clienteHttp.get<ExtratoInvestimentoResponseDTO>(rotasApi.investimentos.extrato(id), { signal });
  },

  criar(payload: InvestimentoRequestDTO, signal?: AbortSignal): Promise<InvestimentoResponseDTO> {
    return clienteHttp.post<InvestimentoResponseDTO>(rotasApi.investimentos.criar, payload, { signal });
  },

  criarAcao(payload: AcaoRequestDTO, signal?: AbortSignal): Promise<InvestimentoResponseDTO> {
    return clienteHttp.post<InvestimentoResponseDTO>(rotasApi.investimentos.criarAcao, payload, { signal });
  },

  atualizar(id: ID, payload: AtualizarInvestimentoRequestDTO, signal?: AbortSignal): Promise<InvestimentoResponseDTO> {
    return clienteHttp.put<InvestimentoResponseDTO>(rotasApi.investimentos.porId(id), payload, { signal });
  },

  adicionarAporte(id: ID, payload: AporteInvestimentoRequestDTO, signal?: AbortSignal): Promise<InvestimentoResponseDTO> {
    return clienteHttp.post<InvestimentoResponseDTO>(rotasApi.investimentos.aportes(id), payload, { signal });
  },

  registrarResgate(id: ID, payload: ResgateInvestimentoRequestDTO, signal?: AbortSignal): Promise<InvestimentoResponseDTO> {
    return clienteHttp.post<InvestimentoResponseDTO>(rotasApi.investimentos.resgates(id), payload, { signal });
  },

  atualizarSaldo(id: ID, payload: SaldoInvestimentoRequestDTO, signal?: AbortSignal): Promise<InvestimentoResponseDTO> {
    return clienteHttp.post<InvestimentoResponseDTO>(rotasApi.investimentos.saldos(id), payload, { signal });
  },

  registrarCompra(id: ID, payload: NegociacaoAcaoRequestDTO, signal?: AbortSignal): Promise<InvestimentoResponseDTO> {
    return clienteHttp.post<InvestimentoResponseDTO>(rotasApi.investimentos.compras(id), payload, { signal });
  },

  registrarVenda(id: ID, payload: NegociacaoAcaoRequestDTO, signal?: AbortSignal): Promise<InvestimentoResponseDTO> {
    return clienteHttp.post<InvestimentoResponseDTO>(rotasApi.investimentos.vendas(id), payload, { signal });
  },

  registrarCotacao(id: ID, payload: CotacaoAcaoRequestDTO, signal?: AbortSignal): Promise<InvestimentoResponseDTO> {
    return clienteHttp.post<InvestimentoResponseDTO>(rotasApi.investimentos.cotacoes(id), payload, { signal });
  },

  excluir(id: ID, signal?: AbortSignal): Promise<void> {
    return clienteHttp.delete<void>(rotasApi.investimentos.porId(id), { signal });
  },
};
