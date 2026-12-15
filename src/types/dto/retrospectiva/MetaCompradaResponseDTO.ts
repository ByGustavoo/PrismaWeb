import type { ID } from '@/types/comum/ID';

export interface MetaCompradaResponseDTO {
  id: ID;
  nome: string;
  precoInicial: number;
  precoFinal: number;
}
