import { rotasApi, clienteHttp } from '@/api';
import type { SimulacaoRequestDTO, SimulacaoResponseDTO } from '@/types';

export const simulacaoService = {
  simularCompra(filtro: SimulacaoRequestDTO, signal?: AbortSignal): Promise<SimulacaoResponseDTO> {
    return clienteHttp.get<SimulacaoResponseDTO>(rotasApi.simulacoes.compra, {
      consulta: {
        valorAVista: filtro.valorAVista,
        valorParcelado: filtro.valorParcelado,
        parcelas: filtro.parcelas,
        idCartao: filtro.idCartao,
        saldoMinimo: filtro.saldoMinimo,
      },
      signal,
    });
  },
};
