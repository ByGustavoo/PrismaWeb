import { rotasApi, clienteHttp } from '@/api';
import type { LimiteGastoRequestDTO, LimiteGastoResponseDTO } from '@/types';

export const limiteGastoService = {
  buscar(signal?: AbortSignal): Promise<LimiteGastoResponseDTO> {
    return clienteHttp.get<LimiteGastoResponseDTO>(rotasApi.limiteGastos.buscar, { signal });
  },

  atualizar(dados: LimiteGastoRequestDTO): Promise<LimiteGastoResponseDTO> {
    return clienteHttp.put<LimiteGastoResponseDTO>(rotasApi.limiteGastos.buscar, dados);
  },
};
