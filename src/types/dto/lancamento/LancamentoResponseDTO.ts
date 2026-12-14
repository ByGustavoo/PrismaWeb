import type { CategoriaResponseDTO } from '@/types/dto/categoria/CategoriaResponseDTO';
import type { FormaLancamento } from '@/types/enums/FormaLancamento';
import type { ID } from '@/types/comum/ID';
import type { InvestimentoLancamentoResponseDTO } from './InvestimentoLancamentoResponseDTO';
import type { ParcelaLancamentoResponseDTO } from './ParcelaLancamentoResponseDTO';
import type { RecorrenteLancamentoResponseDTO } from './RecorrenteLancamentoResponseDTO';
import type { SituacaoLancamento } from '@/types/enums/SituacaoLancamento';
import type { TipoLancamento } from '@/types/enums/TipoLancamento';

export interface LancamentoResponseDTO {
  id: ID;
  descricao: string;
  valor: number;
  tipo: TipoLancamento;
  situacao: SituacaoLancamento;
  forma: FormaLancamento;
  data: string;
  categoria: CategoriaResponseDTO | null;
  idOrigem: ID;
  nomeOrigem: string;
  idContaDestino?: ID;
  nomeContaDestino?: string;
  parcela?: ParcelaLancamentoResponseDTO;
  investimento?: InvestimentoLancamentoResponseDTO;
  recorrente?: RecorrenteLancamentoResponseDTO;
  observacoes?: string;
}
