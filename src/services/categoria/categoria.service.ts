import { rotasApi, clienteHttp } from '@/api';
import type { CategoriaResponseDTO, TipoCategoria } from '@/types';

export const categoriaService = {
  listar(kind?: TipoCategoria, signal?: AbortSignal): Promise<CategoriaResponseDTO[]> {
    return clienteHttp.get<CategoriaResponseDTO[]>(rotasApi.categorias.listar, {
      consulta: { tipo: kind },
      signal,
    });
  },
};
