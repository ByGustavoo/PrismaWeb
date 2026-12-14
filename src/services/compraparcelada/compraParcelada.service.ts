import { rotasApi, clienteHttp } from '@/api';
import type { CompraParceladaRequestDTO, CompraParceladaResponseDTO, ID, PagamentoParcelaResponseDTO, PlanoCompraParceladaResponseDTO } from '@/types';

export const compraParceladaService = {
  listar(idCartao?: ID, signal?: AbortSignal): Promise<PlanoCompraParceladaResponseDTO[]> {
    return clienteHttp.get<PlanoCompraParceladaResponseDTO[]>(rotasApi.comprasParceladas.listar, {
      consulta: { idCartao },
      signal,
    });
  },

  criar(payload: CompraParceladaRequestDTO, signal?: AbortSignal): Promise<CompraParceladaResponseDTO> {
    return clienteHttp.post<CompraParceladaResponseDTO>(rotasApi.comprasParceladas.criar, payload, { signal });
  },

  atualizar(id: ID, payload: CompraParceladaRequestDTO, signal?: AbortSignal): Promise<CompraParceladaResponseDTO> {
    return clienteHttp.put<CompraParceladaResponseDTO>(rotasApi.comprasParceladas.porId(id), payload, { signal });
  },

  excluir(id: ID, signal?: AbortSignal): Promise<void> {
    return clienteHttp.delete<void>(rotasApi.comprasParceladas.porId(id), { signal });
  },

  registrarPagamentoParcela(idCompra: ID, numero: number, signal?: AbortSignal): Promise<PagamentoParcelaResponseDTO> {
    return clienteHttp.post<PagamentoParcelaResponseDTO>(rotasApi.comprasParceladas.pagamentoParcela(idCompra, numero), undefined, {
      signal,
    });
  },

  desfazerPagamentoParcela(idCompra: ID, numero: number, signal?: AbortSignal): Promise<void> {
    return clienteHttp.delete<void>(rotasApi.comprasParceladas.pagamentoParcela(idCompra, numero), { signal });
  },
};
