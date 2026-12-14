import { rotasApi, clienteHttp } from '@/api';
import type { RelatorioRequestDTO, RelatorioResponseDTO } from '@/types';

export const relatorioService = {
  buscarResumo(range: RelatorioRequestDTO, signal?: AbortSignal): Promise<RelatorioResponseDTO> {
    return clienteHttp.get<RelatorioResponseDTO>(rotasApi.relatorios.resumo, {
      consulta: { dataInicial: range.dataInicial, dataFinal: range.dataFinal },
      signal,
    });
  },
};
