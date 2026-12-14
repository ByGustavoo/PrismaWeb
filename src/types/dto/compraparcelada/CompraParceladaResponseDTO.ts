import type { CategoriaResponseDTO } from '@/types/dto/categoria/CategoriaResponseDTO';
import type { ID } from '@/types/comum/ID';

export interface CompraParceladaResponseDTO {
  id: ID;
  descricao: string;
  valorTotal: number;
  parcelas: number;
  dataCompra: string;
  primeiroMes: string;
  idCartao: ID;
  nomeCartao: string;
  categoria: CategoriaResponseDTO | null;
  observacoes?: string;
}
