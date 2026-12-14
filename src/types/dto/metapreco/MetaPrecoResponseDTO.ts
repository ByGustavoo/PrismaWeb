import type { ID } from '@/types/comum/ID';

export interface MetaPrecoResponseDTO {
  id: ID;
  data: string;
  preco: number;
  observacao?: string;
}
