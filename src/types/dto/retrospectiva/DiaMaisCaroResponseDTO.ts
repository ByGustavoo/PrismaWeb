import type { GastoDoDiaResponseDTO } from './GastoDoDiaResponseDTO';

export interface DiaMaisCaroResponseDTO {
  data: string;
  valor: number;
  gastos: GastoDoDiaResponseDTO[];
}
