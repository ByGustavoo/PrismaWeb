import type { FluxoResponseDTO } from '@/types/dto/dashboard/fluxo/FluxoResponseDTO';
import type { GastoCategoriaResponseDTO } from '@/types/dto/dashboard/gasto/categoria/GastoCategoriaResponseDTO';
import type { GastoOrigemResponseDTO } from './GastoOrigemResponseDTO';
import type { PatrimonioResponseDTO } from './PatrimonioResponseDTO';
import type { SaldoResponseDTO } from '@/types/dto/dashboard/saldo/SaldoResponseDTO';
import type { VariacaoResponseDTO } from '@/types/dto/dashboard/variacao/VariacaoResponseDTO';

export interface RelatorioResponseDTO {
  dataInicial: string;
  dataFinal: string;
  receitas: number;
  despesas: number;
  resultado: number;
  investidoNoPeriodo: number;
  variacaoReceitas: VariacaoResponseDTO;
  variacaoDespesas: VariacaoResponseDTO;
  quantidadeLancamentos: number;
  despesasPorCategoria: GastoCategoriaResponseDTO[];
  receitasPorCategoria: GastoCategoriaResponseDTO[];
  fluxoCaixa: FluxoResponseDTO[];
  despesasPorOrigem: GastoOrigemResponseDTO[];
  historicoSaldo: SaldoResponseDTO[];
  patrimonio: PatrimonioResponseDTO[];
}
