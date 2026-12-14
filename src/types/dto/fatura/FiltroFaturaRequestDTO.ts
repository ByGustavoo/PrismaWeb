import type { ID } from '@/types/comum/ID';

export interface FiltroFaturaRequestDTO {
  idCartao?: ID;
  dataInicial?: string;
  dataFinal?: string;
}
