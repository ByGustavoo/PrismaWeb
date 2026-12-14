import type { CategoriaResponseDTO } from '@/types/dto/categoria/CategoriaResponseDTO';
import type { ID } from '@/types/comum/ID';
import type { ParcelaItemFaturaResponseDTO } from './ParcelaItemFaturaResponseDTO';

export interface ItemFaturaResponseDTO {
  id: ID;
  descricao: string;
  data: string;
  valor: number;
  categoria: CategoriaResponseDTO | null;
  parcela?: ParcelaItemFaturaResponseDTO;
  idRecorrente?: ID;
  paga: boolean;
}
