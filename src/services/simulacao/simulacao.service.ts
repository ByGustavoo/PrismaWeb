import { rotasApi, clienteHttp } from '@/api';
import type { FiltroSimulacaoCompraDTO, SimulacaoCompraDTO } from '@/types';

export const simulacaoService = {
  simularCompra(filtro: FiltroSimulacaoCompraDTO, signal?: AbortSignal): Promise<SimulacaoCompraDTO> {
    return clienteHttp.get<SimulacaoCompraDTO>(rotasApi.simulacoes.compra, {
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
