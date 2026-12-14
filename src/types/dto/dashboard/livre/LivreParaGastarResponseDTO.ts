export interface LivreParaGastarResponseDTO {
  valor: number;
  porDia?: number;
  diasRestantes: number;
  dataFinal: string;
  saldoAtual: number;
  receitas: number;
  comprometido: number;
  faturas: number;
  recorrentes: number;
  agendados: number;
  aportes: number;
  proximasFaturas: number;
}
