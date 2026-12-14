import type { ClasseAtivo } from '@/types/enums/ClasseAtivo';

export interface AlocacaoResponseDTO {
  classeAtivo: ClasseAtivo;
  aportado: number;
  valorAtual: number;
  rendimento: number;
  participacao: number;
  quantidade: number;
}
