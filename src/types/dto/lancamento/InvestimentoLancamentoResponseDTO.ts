import type { ID } from '@/types/comum/ID';
import type { TipoMovimentacaoInvestimento } from '@/types/enums/TipoMovimentacaoInvestimento';

export interface InvestimentoLancamentoResponseDTO {
  idInvestimento: ID;
  tipo: TipoMovimentacaoInvestimento;
}
