import type { CategoriaResponseDTO } from '@/types/dto/categoria/CategoriaResponseDTO';
import type { ID } from '@/types/comum/ID';

export interface GastoDoDiaResponseDTO {
  id: ID;
  descricao: string;
  valor: number;
  categoria?: CategoriaResponseDTO;
}
