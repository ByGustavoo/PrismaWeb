import { rotasApi, clienteHttp } from '@/api';
import type {
  AtualizarMetaRequestDTO,
  FiltroMetaRequestDTO,
  ID,
  MetaPrecoRequestDTO,
  MetaRequestDTO,
  MetaResponseDTO,
  ResumoMetasResponseDTO,
} from '@/types';

export const metaService = {
  listar(filters: FiltroMetaRequestDTO = {}, signal?: AbortSignal): Promise<ResumoMetasResponseDTO> {
    return clienteHttp.get<ResumoMetasResponseDTO>(rotasApi.metas.listar, {
      consulta: { situacao: filters.situacao, busca: filters.busca },
      signal,
    });
  },

  criar(payload: MetaRequestDTO, signal?: AbortSignal): Promise<MetaResponseDTO> {
    return clienteHttp.post<MetaResponseDTO>(rotasApi.metas.criar, payload, { signal });
  },

  atualizar(id: ID, payload: AtualizarMetaRequestDTO, signal?: AbortSignal): Promise<MetaResponseDTO> {
    return clienteHttp.put<MetaResponseDTO>(rotasApi.metas.porId(id), payload, { signal });
  },

  adicionarPreco(id: ID, payload: MetaPrecoRequestDTO, signal?: AbortSignal): Promise<MetaResponseDTO> {
    return clienteHttp.post<MetaResponseDTO>(rotasApi.metas.precos(id), payload, { signal });
  },

  excluir(id: ID, signal?: AbortSignal): Promise<void> {
    return clienteHttp.delete<void>(rotasApi.metas.porId(id), { signal });
  },
};
