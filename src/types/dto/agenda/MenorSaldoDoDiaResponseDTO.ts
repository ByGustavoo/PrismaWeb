import type { SituacaoSaldo } from '@/types/enums/SituacaoSaldo';

export interface MenorSaldoDoDiaResponseDTO {
  data: string;
  saldo: number;
  situacao: SituacaoSaldo;
}
