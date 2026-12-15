import type { VariacaoResponseDTO } from '@/types/dto/dashboard/variacao/VariacaoResponseDTO';

export interface NumerosRetrospectivaResponseDTO {
  entrou: number;
  saiu: number;
  ficou: number;
  quantidadeLancamentos: number;
  variacaoEntrou?: VariacaoResponseDTO;
  variacaoSaiu?: VariacaoResponseDTO;
}
