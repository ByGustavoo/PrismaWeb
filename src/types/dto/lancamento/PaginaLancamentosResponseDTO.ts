import type { LancamentoResponseDTO } from './LancamentoResponseDTO';

export interface PaginaLancamentosResponseDTO {
  itens: LancamentoResponseDTO[];
  pagina: number;
  tamanho: number;
  quantidadeTotal: number;
  quantidadePaginas: number;
  resultado: number;
}
