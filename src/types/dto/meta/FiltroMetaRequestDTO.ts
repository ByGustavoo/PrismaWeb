import type { SituacaoMeta } from '@/types/enums/SituacaoMeta';

export interface FiltroMetaRequestDTO {
  situacao?: SituacaoMeta;
  busca?: string;
}
