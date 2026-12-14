import { rotasApi, clienteHttp } from '@/api';
import { origensAlteradas } from './origensAlteradas';
import type { ContaRequestDTO, ContaResponseDTO, ID, OrigemResponseDTO } from '@/types';

export const contaService = {
  listar(signal?: AbortSignal): Promise<ContaResponseDTO[]> {
    return clienteHttp.get<ContaResponseDTO[]>(rotasApi.contas.listar, { signal });
  },

  listarOrigens(signal?: AbortSignal): Promise<OrigemResponseDTO[]> {
    return clienteHttp.get<OrigemResponseDTO[]>(rotasApi.contas.origens, { signal });
  },

  criar(payload: ContaRequestDTO, signal?: AbortSignal): Promise<ContaResponseDTO> {
    return clienteHttp.post<ContaResponseDTO>(rotasApi.contas.criar, payload, { signal }).then(origensAlteradas.marcar);
  },

  atualizar(id: ID, payload: ContaRequestDTO, signal?: AbortSignal): Promise<ContaResponseDTO> {
    return clienteHttp.put<ContaResponseDTO>(rotasApi.contas.porId(id), payload, { signal }).then(origensAlteradas.marcar);
  },

  excluir(id: ID, signal?: AbortSignal): Promise<void> {
    return clienteHttp.delete<void>(rotasApi.contas.porId(id), { signal }).then(origensAlteradas.marcar);
  },
};
