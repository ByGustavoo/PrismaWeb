import type { FaturaCartaoResponseDTO } from './FaturaCartaoResponseDTO';
import type { ItemFaturaResponseDTO } from './ItemFaturaResponseDTO';

export interface DetalheFaturaResponseDTO extends FaturaCartaoResponseDTO {
  itens: ItemFaturaResponseDTO[];
}
