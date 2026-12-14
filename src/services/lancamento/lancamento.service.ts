import { rotasApi, clienteHttp } from '@/api';
import type { FiltroLancamentoRequestDTO, ID, LancamentoRequestDTO, LancamentoResponseDTO, PaginaLancamentosResponseDTO } from '@/types';

export const lancamentoService = {
  listar(filtro: FiltroLancamentoRequestDTO = {}, signal?: AbortSignal): Promise<PaginaLancamentosResponseDTO> {
    return clienteHttp.get<PaginaLancamentosResponseDTO>(rotasApi.lancamentos.listar, {
      consulta: {
        tipo: filtro.tipo,
        busca: filtro.busca,
        dataInicial: filtro.dataInicial,
        dataFinal: filtro.dataFinal,
        idCategoria: filtro.idCategoria,
        idOrigem: filtro.idOrigem,
        situacao: filtro.situacao,
        pagina: filtro.pagina,
        tamanho: filtro.tamanho,
        ordenacao: filtro.ordenacao,
        direcao: filtro.direcao,
      },
      signal,
    });
  },

  buscar(id: ID, signal?: AbortSignal): Promise<LancamentoResponseDTO> {
    return clienteHttp.get<LancamentoResponseDTO>(rotasApi.lancamentos.porId(id), { signal });
  },

  criar(payload: LancamentoRequestDTO, signal?: AbortSignal): Promise<LancamentoResponseDTO> {
    return clienteHttp.post<LancamentoResponseDTO>(rotasApi.lancamentos.criar, payload, { signal });
  },

  atualizar(id: ID, payload: LancamentoRequestDTO, signal?: AbortSignal): Promise<LancamentoResponseDTO> {
    return clienteHttp.put<LancamentoResponseDTO>(rotasApi.lancamentos.porId(id), payload, { signal });
  },

  excluir(id: ID, signal?: AbortSignal): Promise<void> {
    return clienteHttp.delete<void>(rotasApi.lancamentos.porId(id), { signal });
  },
};
