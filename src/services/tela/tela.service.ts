import { rotasApi, clienteHttp } from '@/api';
import type { TelasOcultasRequestDTO, TelasOcultasResponseDTO } from '@/types';

export const telaService = {
  buscarOcultas(signal?: AbortSignal): Promise<TelasOcultasResponseDTO> {
    return clienteHttp.get<TelasOcultasResponseDTO>(rotasApi.telas.ocultas, { signal });
  },

  atualizarOcultas(dados: TelasOcultasRequestDTO): Promise<TelasOcultasResponseDTO> {
    return clienteHttp.put<TelasOcultasResponseDTO>(rotasApi.telas.ocultas, dados);
  },
};
