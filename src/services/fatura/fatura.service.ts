import { rotasApi, clienteHttp } from '@/api';
import type { DetalheFaturaResponseDTO, FaturaCartaoResponseDTO, FiltroFaturaRequestDTO, ID } from '@/types';

export const faturaService = {
  listar(filtro: FiltroFaturaRequestDTO = {}, signal?: AbortSignal): Promise<FaturaCartaoResponseDTO[]> {
    return clienteHttp.get<FaturaCartaoResponseDTO[]>(rotasApi.faturas.listar, {
      consulta: { idCartao: filtro.idCartao, dataInicial: filtro.dataInicial, dataFinal: filtro.dataFinal },
      signal,
    });
  },

  buscar(id: ID, signal?: AbortSignal): Promise<DetalheFaturaResponseDTO> {
    return clienteHttp.get<DetalheFaturaResponseDTO>(rotasApi.faturas.porId(id), { signal });
  },

  registrarPagamento(id: ID, signal?: AbortSignal): Promise<FaturaCartaoResponseDTO> {
    return clienteHttp.post<FaturaCartaoResponseDTO>(rotasApi.faturas.pagamento(id), undefined, { signal });
  },

  desfazerPagamento(id: ID, signal?: AbortSignal): Promise<void> {
    return clienteHttp.delete<void>(rotasApi.faturas.pagamento(id), { signal });
  },
};
