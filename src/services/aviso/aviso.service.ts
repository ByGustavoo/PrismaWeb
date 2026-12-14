import { rotasApi, clienteHttp } from '@/api';
import type { AdiarAvisoRequestDTO, AvisoResponseDTO, PreferenciasAvisosRequestDTO, PreferenciasAvisosResponseDTO } from '@/types';

export const avisoService = {
  listar(signal?: AbortSignal): Promise<AvisoResponseDTO[]> {
    return clienteHttp.get<AvisoResponseDTO[]>(rotasApi.avisos.listar, { signal });
  },

  marcarComoLido(id: string): Promise<AvisoResponseDTO> {
    return clienteHttp.post<AvisoResponseDTO>(rotasApi.avisos.leitura(id));
  },

  adiar(id: string, dados: AdiarAvisoRequestDTO): Promise<AvisoResponseDTO> {
    return clienteHttp.post<AvisoResponseDTO>(rotasApi.avisos.adiamento(id), dados);
  },

  devolverAosNovos(id: string): Promise<void> {
    return clienteHttp.delete<void>(rotasApi.avisos.leitura(id));
  },

  marcarTodosComoLidos(): Promise<AvisoResponseDTO[]> {
    return clienteHttp.post<AvisoResponseDTO[]>(rotasApi.avisos.leituraDeTodos);
  },

  devolverTodosAosNovos(): Promise<void> {
    return clienteHttp.delete<void>(rotasApi.avisos.leituraDeTodos);
  },

  buscarPreferencias(signal?: AbortSignal): Promise<PreferenciasAvisosResponseDTO> {
    return clienteHttp.get<PreferenciasAvisosResponseDTO>(rotasApi.avisos.preferencias, { signal });
  },

  atualizarPreferencias(dados: PreferenciasAvisosRequestDTO): Promise<PreferenciasAvisosResponseDTO> {
    return clienteHttp.put<PreferenciasAvisosResponseDTO>(rotasApi.avisos.preferencias, dados);
  },
};
