import { rotasApi, clienteHttp } from '@/api';
import type { PrevisaoResponseDTO } from '@/types';

export const previsaoService = {
  buscarResumo(months?: number, signal?: AbortSignal): Promise<PrevisaoResponseDTO> {
    return clienteHttp.get<PrevisaoResponseDTO>(rotasApi.previsao.resumo, {
      consulta: { meses: months },
      signal,
    });
  },
};
