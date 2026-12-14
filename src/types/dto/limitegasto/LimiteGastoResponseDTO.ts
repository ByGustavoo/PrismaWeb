export interface LimiteGastoResponseDTO {
  rendaAtiva: boolean;
  percentualRenda: number;
  costumeAtivo: boolean;
  percentualCostume: number;
  mes: string;
  renda?: number;
  costume?: number;
}
