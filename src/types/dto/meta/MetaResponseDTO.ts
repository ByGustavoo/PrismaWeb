import type { ID } from '@/types/comum/ID';
import type { MetaPrecoResponseDTO } from '@/types/dto/metapreco/MetaPrecoResponseDTO';
import type { SituacaoMeta } from '@/types/enums/SituacaoMeta';

export interface MetaResponseDTO {
  id: ID;
  nome: string;
  url?: string;
  urlImagem?: string;
  situacao: SituacaoMeta;
  observacoes?: string;
  dataCriacao: string;
  historico: MetaPrecoResponseDTO[];
}
