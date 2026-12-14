import type { ID } from '@/types/comum/ID';

export interface NegociacaoAcaoRequestDTO {
  quantidade: number;
  precoUnitario: number;
  taxas?: number;
  data: string;
  idConta?: ID;
  descricao?: string;
}
