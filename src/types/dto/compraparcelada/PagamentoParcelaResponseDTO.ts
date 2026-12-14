import type { ID } from '@/types/comum/ID';

export interface PagamentoParcelaResponseDTO {
  idCompra: ID;
  numero: number;
  dataPagamento: string;
}
