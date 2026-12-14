import { rotasApi, clienteHttp } from '@/api';
import type { AgendaResponseDTO } from '@/types';

export const agendaService = {
  buscar(mes: string, signal?: AbortSignal): Promise<AgendaResponseDTO> {
    return clienteHttp.get<AgendaResponseDTO>(rotasApi.agenda.buscar, {
      consulta: { mes },
      signal,
    });
  },
};
