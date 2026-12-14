import type { ID } from '@/types/comum/ID';

export interface AporteInvestimentoRequestDTO {
  valor: number;
  data: string;
  idConta?: ID;
  descricao?: string;
}
