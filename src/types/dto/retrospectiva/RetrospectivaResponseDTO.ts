import type { ConclusoesRetrospectivaResponseDTO } from './ConclusoesRetrospectivaResponseDTO';
import type { DiaMaisCaroResponseDTO } from './DiaMaisCaroResponseDTO';
import type { GastoCategoriaResponseDTO } from '@/types/dto/dashboard/gasto/categoria/GastoCategoriaResponseDTO';
import type { MesRetrospectivaResponseDTO } from './MesRetrospectivaResponseDTO';
import type { NumerosRetrospectivaResponseDTO } from './NumerosRetrospectivaResponseDTO';
import type { PatrimonioRetrospectivaResponseDTO } from './PatrimonioRetrospectivaResponseDTO';

export interface RetrospectivaResponseDTO {
  ano: number;
  dataInicial: string;
  dataFinal: string;
  emAndamento: boolean;
  mesesComLancamentos: number;
  numeros?: NumerosRetrospectivaResponseDTO;
  meses?: MesRetrospectivaResponseDTO[];
  melhorMes?: MesRetrospectivaResponseDTO;
  paraOndeFoi?: GastoCategoriaResponseDTO[];
  diaMaisCaro?: DiaMaisCaroResponseDTO;
  concluido?: ConclusoesRetrospectivaResponseDTO;
  patrimonio?: PatrimonioRetrospectivaResponseDTO;
}
