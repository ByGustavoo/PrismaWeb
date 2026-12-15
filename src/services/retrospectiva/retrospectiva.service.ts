import { rotasApi, clienteHttp } from '@/api';
import type { RetrospectivaResponseDTO } from '@/types';

export const retrospectivaService = {
  buscar(ano: number, signal?: AbortSignal): Promise<RetrospectivaResponseDTO> {
    return clienteHttp.get<RetrospectivaResponseDTO>(rotasApi.retrospectivas.porAno(ano), { signal });
  },
};
