import type { CategoriaResponseDTO } from '@/types/dto/categoria/CategoriaResponseDTO';

export interface GastoCategoriaResponseDTO {
  categoria: CategoriaResponseDTO;
  valor: number;
  participacao: number;
}
