import { caminhos } from '@/routes/caminhos';
import type { LivreParaGastarResponseDTO } from '@/types';
import { deslocarChaveMes } from '@/utils/data';
import { formatarDiaEMes, formatarNomeMes } from '@/utils/formatacao';

export type ChaveTrecho = 'faturas' | 'recorrentes' | 'agendados' | 'aportes' | 'feito' | 'previsto' | 'livre';

export interface TrechoDaConta {
  chave: ChaveTrecho;
  rotulo: string;
  valor: number;
  destino?: string;
}

export interface TermoDaConta {
  rotulo: string;
  valor: number;
  operador?: '+' | '−' | '=';
}

export function seguePeloLimite(livre: LivreParaGastarResponseDTO): boolean {
  return livre.regra !== 'SALDO';
}

export function trechosDaConta(livre: LivreParaGastarResponseDTO): TrechoDaConta[] {
  const trechos: TrechoDaConta[] = seguePeloLimite(livre)
    ? [
        { chave: 'feito', rotulo: 'Já gastou', valor: livre.gastoFeito },
        { chave: 'previsto', rotulo: 'Ainda vai sair', valor: livre.gastoPrevisto },
      ]
    : [
        { chave: 'faturas', rotulo: 'Faturas', valor: livre.faturas, destino: caminhos.faturas },
        { chave: 'recorrentes', rotulo: 'Recorrentes', valor: livre.recorrentes, destino: caminhos.recorrentes },
        { chave: 'agendados', rotulo: 'Agendados', valor: livre.agendados, destino: caminhos.lancamentos },
        { chave: 'aportes', rotulo: 'Aportes', valor: livre.aportes, destino: caminhos.transferencias },
      ];

  return [...trechos, { chave: 'livre' as const, rotulo: 'Livre', valor: livre.valor }].filter((trecho) => trecho.valor > 0);
}

export function termosDaConta(livre: LivreParaGastarResponseDTO): TermoDaConta[] {
  if (seguePeloLimite(livre)) {
    return [
      { rotulo: rotuloDoLimite(livre), valor: livre.limite ?? 0 },
      { rotulo: 'Já gastou', valor: livre.gastoFeito, operador: '−' },
      { rotulo: 'Ainda vai sair', valor: livre.gastoPrevisto, operador: '−' },
      { rotulo: livre.valor < 0 ? 'Passou' : 'Livre', valor: livre.valor, operador: '=' },
    ];
  }

  return [
    { rotulo: 'Saldo de hoje', valor: livre.saldoAtual },
    { rotulo: 'A receber', valor: livre.receitas, operador: '+' },
    { rotulo: 'Comprometido', valor: livre.comprometido, operador: '−' },
    { rotulo: livre.valor < 0 ? 'Falta' : 'Livre', valor: livre.valor, operador: '=' },
  ];
}

function mesDoLivre(livre: LivreParaGastarResponseDTO): string {
  return formatarNomeMes(livre.dataFinal.slice(0, 7));
}

export function rotuloDoLimite(livre: LivreParaGastarResponseDTO): string {
  return `Limite de ${mesDoLivre(livre)}`;
}

export function regraPorExtenso({ regra, percentual = 0 }: LivreParaGastarResponseDTO): string {
  if (regra === 'RENDA') return percentual === 100 ? 'Tudo o que você ganha no mês' : `${percentual}% do que você ganha no mês`;
  return percentual === 0 ? 'O mesmo que você costuma gastar' : `${percentual}% menos que o seu costume`;
}

export function notaDoLimite(livre: LivreParaGastarResponseDTO): string {
  if (seguePeloLimite(livre)) {
    const regra = regraPorExtenso(livre);
    return `Limite: ${regra.charAt(0).toLowerCase()}${regra.slice(1)}`;
  }
  return livre.limite === undefined ? 'Sem limite de gastos' : 'O seu saldo é menor que o limite de gastos';
}

export function tituloDoLivre(livre: LivreParaGastarResponseDTO): string {
  if (livre.valor >= 0) return `Livre para gastar até ${formatarDiaEMes(livre.dataFinal)}`;
  return seguePeloLimite(livre) ? `Passou do limite de ${mesDoLivre(livre)}` : `Falta para fechar ${mesDoLivre(livre)}`;
}

export function resumoDaConta(livre: LivreParaGastarResponseDTO): string {
  if (livre.valor >= 0) return `Quanto ainda dá para gastar até ${formatarDiaEMes(livre.dataFinal)}`;
  return seguePeloLimite(livre)
    ? `Quanto você passou do limite de ${mesDoLivre(livre)}`
    : `Quanto falta para fechar ${mesDoLivre(livre)}`;
}

export function rotuloDosDias(livre: LivreParaGastarResponseDTO): string {
  return livre.diasRestantes === 1 ? 'dia' : 'dias';
}

export function mesDasProximasFaturas(livre: LivreParaGastarResponseDTO): string {
  return formatarNomeMes(deslocarChaveMes(livre.dataFinal.slice(0, 7), 1));
}
