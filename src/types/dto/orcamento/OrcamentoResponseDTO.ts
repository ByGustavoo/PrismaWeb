import type { CategoriaResponseDTO } from '@/types/dto/categoria/CategoriaResponseDTO';
import type { ID } from '@/types/comum/ID';

export interface OrcamentoResponseDTO {
  id: ID;
  categoria: CategoriaResponseDTO;
  limiteMensal: number;
}
