import type { CompraQuitadaResponseDTO } from './CompraQuitadaResponseDTO';
import type { MetaCompradaResponseDTO } from './MetaCompradaResponseDTO';

export interface ConclusoesRetrospectivaResponseDTO {
  comprasQuitadas: CompraQuitadaResponseDTO[];
  metasCompradas: MetaCompradaResponseDTO[];
}
