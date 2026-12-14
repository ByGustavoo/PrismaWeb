import type { ID } from '@/types/comum/ID';

export interface ResgateInvestimentoRequestDTO {
  valor: number;
  data: string;
  idConta?: ID;
  descricao?: string;
}
