import type { RecorrenteResponseDTO } from './RecorrenteResponseDTO';

export interface ResumoRecorrentesResponseDTO {
  itens: RecorrenteResponseDTO[];
  custoMensal: number;
  custoAnual: number;
  receitaMensal: number;
  vencendoEmBreve: RecorrenteResponseDTO[];
  aumentos: number;
  aumentoAnual: number;
}
