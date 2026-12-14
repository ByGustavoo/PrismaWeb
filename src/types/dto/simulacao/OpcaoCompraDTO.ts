import type { MenorSaldoDTO } from '@/types/dto/previsao/MenorSaldoDTO';
import type { FormaCompra } from '@/types/enums/FormaCompra';
import type { VereditoCompra } from '@/types/enums/VereditoCompra';
import type { LimiteSimulacaoDTO } from './LimiteSimulacaoDTO';

export interface OpcaoCompraDTO {
  forma: FormaCompra;
  veredito: VereditoCompra;
  valorTotal: number;
  parcelas?: number;
  valorParcela?: number;
  primeiroPagamento: string;
  ultimoPagamento: string;
  menorSaldo: MenorSaldoDTO;
  valorMaximo: number;
  cabeAPartirDe?: string;
  limite?: LimiteSimulacaoDTO;
}
