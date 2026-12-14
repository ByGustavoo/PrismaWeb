import { rotasApi, clienteHttp } from '@/api';
import { origensAlteradas } from '@/services/conta/origensAlteradas';
import type { CartaoRequestDTO, CartaoResponseDTO, ID } from '@/types';

export const cartaoService = {
  listar(signal?: AbortSignal): Promise<CartaoResponseDTO[]> {
    return clienteHttp.get<CartaoResponseDTO[]>(rotasApi.cartoes.listar, { signal });
  },

  criar(payload: CartaoRequestDTO, signal?: AbortSignal): Promise<CartaoResponseDTO> {
    return clienteHttp.post<CartaoResponseDTO>(rotasApi.cartoes.criar, payload, { signal }).then(origensAlteradas.marcar);
  },

  atualizar(id: ID, payload: CartaoRequestDTO, signal?: AbortSignal): Promise<CartaoResponseDTO> {
    return clienteHttp.put<CartaoResponseDTO>(rotasApi.cartoes.porId(id), payload, { signal }).then(origensAlteradas.marcar);
  },

  excluir(id: ID, signal?: AbortSignal): Promise<void> {
    return clienteHttp.delete<void>(rotasApi.cartoes.porId(id), { signal }).then(origensAlteradas.marcar);
  },
};
