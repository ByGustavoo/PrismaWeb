import { rotasApi, clienteHttp } from '@/api';
import type { RecorrenteResponseDTO, ID, ResumoRecorrentesResponseDTO, RecorrenteRequestDTO } from '@/types';

export const recorrenteService = {
  buscarResumo(signal?: AbortSignal): Promise<ResumoRecorrentesResponseDTO> {
    return clienteHttp.get<ResumoRecorrentesResponseDTO>(rotasApi.recorrentes.listar, { signal });
  },

  criar(payload: RecorrenteRequestDTO, signal?: AbortSignal): Promise<RecorrenteResponseDTO> {
    return clienteHttp.post<RecorrenteResponseDTO>(rotasApi.recorrentes.criar, payload, { signal });
  },

  atualizar(id: ID, payload: RecorrenteRequestDTO, signal?: AbortSignal): Promise<RecorrenteResponseDTO> {
    return clienteHttp.put<RecorrenteResponseDTO>(rotasApi.recorrentes.porId(id), payload, { signal });
  },

  excluir(id: ID, signal?: AbortSignal): Promise<void> {
    return clienteHttp.delete<void>(rotasApi.recorrentes.porId(id), { signal });
  },
};
