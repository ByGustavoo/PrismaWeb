import type { ID } from '@/types/comum/ID';

export interface CompraQuitadaResponseDTO {
  id: ID;
  descricao: string;
  valorTotal: number;
  parcelas: number;
  quitadaEm: string;
}
