import type { CategoriaResponseDTO } from '@/types/dto/categoria/CategoriaResponseDTO';
import type { Frequencia } from '@/types/enums/Frequencia';
import type { ID } from '@/types/comum/ID';
import type { SituacaoRecorrente } from '@/types/enums/SituacaoRecorrente';
import type { TipoRecorrente } from '@/types/enums/TipoRecorrente';
import type { HistoricoRecorrenteResponseDTO } from './HistoricoRecorrenteResponseDTO';

export interface RecorrenteResponseDTO {
  id: ID;
  tipo: TipoRecorrente;
  descricao: string;
  valor: number;
  categoria: CategoriaResponseDTO | null;
  frequencia: Frequencia;
  proximoVencimento: string;
  idOrigem: ID;
  nomeOrigem: string;
  situacao: SituacaoRecorrente;
  lancarAutomaticamente: boolean;
  observacoes?: string;
  assinatura: boolean;
  custoAnual: number;
  historico?: HistoricoRecorrenteResponseDTO;
}
