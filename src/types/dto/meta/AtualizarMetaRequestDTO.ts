import type { SituacaoMeta } from '@/types/enums/SituacaoMeta';

export interface AtualizarMetaRequestDTO {
  nome: string;
  url?: string;
  urlImagem?: string;
  situacao: SituacaoMeta;
  observacoes?: string;
}
