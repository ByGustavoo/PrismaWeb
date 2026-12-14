export interface MesSimulacaoDTO {
  mes: string;
  rotulo: string;
  saldoSemCompra: number;
  saldoAVista: number;
  saldoParcelado?: number;
}
