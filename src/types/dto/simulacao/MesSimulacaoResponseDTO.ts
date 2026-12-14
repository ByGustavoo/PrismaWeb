export interface MesSimulacaoResponseDTO {
  mes: string;
  rotulo: string;
  saldoSemCompra: number;
  saldoAVista: number;
  saldoParcelado?: number;
}
