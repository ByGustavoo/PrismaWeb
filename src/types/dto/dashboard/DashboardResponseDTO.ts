import type { FaturaResponseDTO } from '@/types/dto/dashboard/fatura/FaturaResponseDTO';
import type { FluxoResponseDTO } from '@/types/dto/dashboard/fluxo/FluxoResponseDTO';
import type { GastoCategoriaResponseDTO } from '@/types/dto/dashboard/gasto/categoria/GastoCategoriaResponseDTO';
import type { GastoDiarioResponseDTO } from '@/types/dto/dashboard/gasto/diario/GastoDiarioResponseDTO';
import type { LivreParaGastarResponseDTO } from '@/types/dto/dashboard/livre/LivreParaGastarResponseDTO';
import type { LancamentoResponseDTO } from '@/types/dto/lancamento/LancamentoResponseDTO';
import type { SaldoResponseDTO } from '@/types/dto/dashboard/saldo/SaldoResponseDTO';
import type { VariacaoResponseDTO } from '@/types/dto/dashboard/variacao/VariacaoResponseDTO';

export interface DashboardResponseDTO {
  dataInicial: string;
  dataFinal: string;
  saldoAtual: number;
  variacaoSaldo: VariacaoResponseDTO;
  receitasMes: number;
  variacaoReceitas: VariacaoResponseDTO;
  despesasMes: number;
  variacaoDespesas: VariacaoResponseDTO;
  totalInvestido: number;
  variacaoInvestimentos: VariacaoResponseDTO;
  patrimonio: number;
  variacaoPatrimonio: VariacaoResponseDTO;
  faturaAtual: FaturaResponseDTO | null;
  livreParaGastar?: LivreParaGastarResponseDTO;
  historicoSaldo: SaldoResponseDTO[];
  fluxoCaixa: FluxoResponseDTO[];
  gastoDiario: GastoDiarioResponseDTO[];
  gastoPorCategoria: GastoCategoriaResponseDTO[];
  lancamentosRecentes: LancamentoResponseDTO[];
}
