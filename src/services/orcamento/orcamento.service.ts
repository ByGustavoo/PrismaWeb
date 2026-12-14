import { rotasApi, clienteHttp } from '@/api';
import type { ID, OrcamentoRequestDTO, OrcamentoResponseDTO, VisaoGeralOrcamentoResponseDTO } from '@/types';

export const orcamentoService = {
  buscarVisaoGeral(month?: string, signal?: AbortSignal): Promise<VisaoGeralOrcamentoResponseDTO> {
    return clienteHttp.get<VisaoGeralOrcamentoResponseDTO>(rotasApi.orcamentos.visaoGeral, {
      consulta: { mes: month },
      signal,
    });
  },

  criar(payload: OrcamentoRequestDTO, signal?: AbortSignal): Promise<OrcamentoResponseDTO> {
    return clienteHttp.post<OrcamentoResponseDTO>(rotasApi.orcamentos.criar, payload, { signal });
  },

  atualizar(id: ID, payload: OrcamentoRequestDTO, signal?: AbortSignal): Promise<OrcamentoResponseDTO> {
    return clienteHttp.put<OrcamentoResponseDTO>(rotasApi.orcamentos.porId(id), payload, { signal });
  },

  excluir(id: ID, signal?: AbortSignal): Promise<void> {
    return clienteHttp.delete<void>(rotasApi.orcamentos.porId(id), { signal });
  },
};
