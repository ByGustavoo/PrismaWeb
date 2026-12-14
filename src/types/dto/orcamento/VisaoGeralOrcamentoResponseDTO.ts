import type { ConsumoOrcamentoResponseDTO } from './ConsumoOrcamentoResponseDTO';
import type { GastoCategoriaResponseDTO } from '@/types/dto/dashboard/gasto/categoria/GastoCategoriaResponseDTO';

export interface VisaoGeralOrcamentoResponseDTO {
  mes: string;
  planejado: number;
  gasto: number;
  restante: number;
  consumo: number;
  diasRestantes: number;
  diasDecorridos: number;
  diasNoMes: number;
  itens: ConsumoOrcamentoResponseDTO[];
  foraDoOrcamento: GastoCategoriaResponseDTO[];
}
