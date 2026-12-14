import { rotasApi, clienteHttp } from '@/api';
import type { VersaoSistemaResponseDTO } from '@/types';

export const sistemaService = {
  buscarVersao(signal?: AbortSignal): Promise<VersaoSistemaResponseDTO> {
    return clienteHttp.get<VersaoSistemaResponseDTO>(rotasApi.sistema.versao, { signal });
  },
};
