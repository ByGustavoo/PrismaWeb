import { rotasApi, clienteHttp } from '@/api';
import type { DashboardRequestDTO, DashboardResponseDTO } from '@/types';

export const dashboardService = {
  buscarResumo(period?: DashboardRequestDTO, signal?: AbortSignal): Promise<DashboardResponseDTO> {
    return clienteHttp.get<DashboardResponseDTO>(rotasApi.dashboard.resumo, {
      consulta: { dataInicial: period?.dataInicial, dataFinal: period?.dataFinal },
      signal,
    });
  },
};
