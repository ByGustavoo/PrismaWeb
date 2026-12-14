import type { ID } from '@/types/comum/ID';

export interface FiltroSimulacaoCompraDTO {
  valorAVista?: number;
  valorParcelado?: number;
  parcelas?: number;
  idCartao?: ID;
  saldoMinimo?: number;
}
