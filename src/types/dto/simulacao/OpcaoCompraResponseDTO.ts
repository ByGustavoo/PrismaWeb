import type { MenorSaldoResponseDTO } from '@/types/dto/previsao/MenorSaldoResponseDTO';
import type { FormaCompra } from '@/types/enums/FormaCompra';
import type { VereditoCompra } from '@/types/enums/VereditoCompra';
import type { LimiteSimulacaoResponseDTO } from './LimiteSimulacaoResponseDTO';

export interface OpcaoCompraResponseDTO {
  forma: FormaCompra;
  veredito: VereditoCompra;
  valorTotal: number;
  parcelas?: number;
  valorParcela?: number;
  primeiroPagamento: string;
  ultimoPagamento: string;
  menorSaldo: MenorSaldoResponseDTO;
  valorMaximo: number;
  cabeAPartirDe?: string;
  limite?: LimiteSimulacaoResponseDTO;
}
