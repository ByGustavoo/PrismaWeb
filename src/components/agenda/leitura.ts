import type { AgendaResponseDTO, DiaAgendaResponseDTO, EventoAgendaResponseDTO, SituacaoSaldo } from '@/types';
import { deDataISO, diasEntre, paraDataISO, somarDias } from '@/utils/data';
import { formatarDiaDaSemana, formatarDiaEMes, formatarMoeda, formatarNomeMes } from '@/utils/formatacao';

type MomentoDoMes = 'passado' | 'atual' | 'futuro';

interface NumeroDoMes {
  rotulo: string;
  valor: number;
  entrada?: boolean;
}

export interface FaixaDeDias {
  rotulo: string;
  saldo: number;
  proporcao: number;
}

export interface MovimentoSeguinte {
  data: string;
  evento: EventoAgendaResponseDTO;
}

export interface CasaDoMes {
  data: string;
  dia: DiaAgendaResponseDTO | null;
}

const DIAS_NA_SEMANA = 7;
const PROPORCAO_MAXIMA_DE_POUCO = 0.75;

export function numeroDoDia(data: string): number {
  return deDataISO(data).getDate();
}

export function nomeDoDia(data: string): string {
  return `${formatarDiaDaSemana(data)}, ${formatarDiaEMes(data)}`;
}

export function momentoDoMes({ mes, hoje }: Pick<AgendaResponseDTO, 'mes' | 'hoje'>): MomentoDoMes {
  const mesAtual = hoje.slice(0, 7);
  if (mes === mesAtual) return 'atual';
  return mes < mesAtual ? 'passado' : 'futuro';
}

function diasQueContam(agenda: AgendaResponseDTO): DiaAgendaResponseDTO[] {
  return momentoDoMes(agenda) === 'atual' ? agenda.dias.filter((dia) => dia.data >= agenda.hoje) : agenda.dias;
}

export function diaEmDestaque(agenda: AgendaResponseDTO): DiaAgendaResponseDTO | null {
  const dias = diasQueContam(agenda);
  const negativo = dias.find((dia) => dia.saldoFinal < 0);
  return negativo ?? dias.find((dia) => dia.data === agenda.menorSaldo.data) ?? null;
}

export function respostaDoMes(agenda: AgendaResponseDTO, destaque: string): string {
  const dia = numeroDoDia(destaque);
  const ehHoje = destaque === agenda.hoje;
  const passado = momentoDoMes(agenda) === 'passado';

  if (agenda.menorSaldo.situacao === 'NEGATIVO') {
    if (passado) return `Faltou dinheiro no dia ${dia}`;
    return ehHoje ? 'O dinheiro de hoje não cobre as contas' : `Vai faltar dinheiro no dia ${dia}`;
  }

  if (passado) return `O menor saldo foi no dia ${dia}`;
  if (agenda.menorSaldo.situacao === 'TRANQUILO') return `Nenhum dia apertado em ${formatarNomeMes(agenda.mes)}`;
  return ehHoje ? 'Hoje é o dia mais apertado do mês' : `Dia ${dia} é o mais apertado do mês`;
}

export function rotuloDoDestaque(situacao: SituacaoSaldo): string {
  if (situacao === 'NEGATIVO') return 'Falta dinheiro';
  return situacao === 'APERTADO' ? 'Mais apertado' : 'Menor saldo';
}

export function numerosDoMes(agenda: AgendaResponseDTO): NumeroDoMes[] {
  const momento = momentoDoMes(agenda);

  if (momento === 'atual') {
    return [
      { rotulo: 'Você tem hoje', valor: agenda.saldoAtual },
      { rotulo: 'Ainda vai receber', valor: agenda.aReceber, entrada: true },
      { rotulo: 'Ainda vai pagar', valor: agenda.aPagar },
      { rotulo: 'Sobra no fim do mês', valor: agenda.saldoFinal },
    ];
  }

  const passado = momento === 'passado';
  return [
    { rotulo: passado ? 'Começou o mês com' : 'Começa o mês com', valor: agenda.saldoInicial },
    { rotulo: passado ? 'Recebeu' : 'Vai receber', valor: agenda.entradas, entrada: true },
    { rotulo: passado ? 'Pagou' : 'Vai pagar', valor: agenda.saidas },
    { rotulo: passado ? 'Sobrou no fim do mês' : 'Sobra no fim do mês', valor: agenda.saldoFinal },
  ];
}

export function quandoCai(data: string, hoje: string): string {
  const dias = diasEntre(hoje, data);
  if (dias === 0) return 'Hoje';
  if (dias === 1) return 'Amanhã';
  if (dias === -1) return 'Ontem';
  return dias > 0 ? `Daqui a ${dias} dias` : `Há ${-dias} dias`;
}

export function contagemDeMovimentos(quantidade: number): string {
  if (quantidade === 0) return 'Nenhum movimento';
  return quantidade === 1 ? '1 movimento' : `${quantidade} movimentos`;
}

export function movimentosSeguintes(agenda: AgendaResponseDTO, destaque: string): MovimentoSeguinte[] {
  return agenda.dias
    .filter((dia) => dia.data > destaque)
    .flatMap((dia) => dia.eventos.map((evento) => ({ data: dia.data, evento })));
}

function rotuloDaFaixa(dias: DiaAgendaResponseDTO[]): string {
  const primeiro = dias[0];
  const ultimo = dias[dias.length - 1];
  if (!primeiro || !ultimo) return '';
  return dias.length === 1
    ? `Dia ${numeroDoDia(primeiro.data)}`
    : `Dias ${numeroDoDia(primeiro.data)} a ${numeroDoDia(ultimo.data)}`;
}

export function outrosDiasComPouco(agenda: AgendaResponseDTO, destaque: string): FaixaDeDias[] {
  const dias = diasQueContam(agenda);
  const maior = Math.max(...dias.map((dia) => dia.saldoFinal), 0);
  const faixas: DiaAgendaResponseDTO[][] = [];

  dias.forEach((dia) => {
    const atual = faixas[faixas.length - 1];
    if (atual?.[0]?.saldoFinal === dia.saldoFinal) atual.push(dia);
    else faixas.push([dia]);
  });

  return faixas
    .filter((faixa) => !faixa.some((dia) => dia.data === destaque))
    .map((faixa) => {
      const saldo = faixa[0]?.saldoFinal ?? 0;
      return { rotulo: rotuloDaFaixa(faixa), saldo, proporcao: maior > 0 ? Math.max(saldo, 0) / maior : 0 };
    })
    .filter((faixa) => agenda.menorSaldo.situacao === 'TRANQUILO' || faixa.proporcao <= PROPORCAO_MAXIMA_DE_POUCO)
    .sort((a, b) => a.saldo - b.saldo);
}

function detalheDaFatura(evento: EventoAgendaResponseDTO): string {
  if (evento.situacao === 'PAGO') return 'Paga';
  const situacao = evento.situacao === 'PENDENTE' ? 'Fechada' : 'Ainda recebe compras';
  return evento.recorrentesPrevistas
    ? `${situacao} — Conta ${formatarMoeda(evento.recorrentesPrevistas)} de recorrentes previstas`
    : situacao;
}

const situacaoPorExtenso = {
  PAGO: 'Paga',
  PREVISTO: 'Prevista',
  AGENDADO: 'Agendada',
  PENDENTE: 'Pendente',
} as const;

const nomeDoTipo = {
  DESPESA: 'Despesa',
  RECEITA: 'Receita',
  TRANSFERENCIA: 'Transferência',
} as const;

export function situacaoCurta(evento: EventoAgendaResponseDTO): string {
  if (evento.situacao === 'ATRASADO') return 'Atrasada';
  if (evento.tipo === 'RECEITA') return evento.situacao === 'PAGO' ? 'Recebida' : 'A receber';
  if (evento.situacao === 'PREVISTO' && evento.recorrente) return 'Recorrente';
  return situacaoPorExtenso[evento.situacao];
}

export function detalheDoEvento(evento: EventoAgendaResponseDTO): string {
  if (evento.tipo === 'FATURA') return detalheDaFatura(evento);

  if (evento.situacao === 'ATRASADO') {
    const data = evento.dataOriginal ? formatarDiaEMes(evento.dataOriginal) : '';
    return evento.tipo === 'DESPESA' ? `Atrasada — Venceu em ${data}` : `Atrasada — Era para ${data}`;
  }

  const nome = `${nomeDoTipo[evento.tipo]}${evento.recorrente ? ' recorrente' : ''}`;
  if (evento.situacao === 'PAGO' && evento.tipo !== 'DESPESA') {
    return `${nome} — ${evento.tipo === 'RECEITA' ? 'Recebida' : 'Concluída'}`;
  }
  if (evento.situacao !== 'PAGO' && evento.tipo === 'RECEITA') return `${nome} — A receber`;
  return `${nome} — ${situacaoPorExtenso[evento.situacao]}`;
}

export function semanasDoMes(dias: DiaAgendaResponseDTO[]): CasaDoMes[][] {
  const primeiro = dias[0];
  if (!primeiro) return [];

  const inicio = deDataISO(primeiro.data);
  const recuo = inicio.getDay();
  const semanas = Math.ceil((recuo + dias.length) / DIAS_NA_SEMANA);

  return Array.from({ length: semanas }, (_, semana) =>
    Array.from({ length: DIAS_NA_SEMANA }, (__, casa) => {
      const posicao = semana * DIAS_NA_SEMANA + casa - recuo;
      return { data: paraDataISO(somarDias(inicio, posicao)), dia: dias[posicao] ?? null };
    }),
  );
}

export function nomeCurto(evento: EventoAgendaResponseDTO): string {
  return evento.tipo === 'FATURA' ? evento.descricao.replace(/^Fatura do /, 'Fatura ') : evento.descricao;
}

export function descricaoDoDia(dia: DiaAgendaResponseDTO, destaque: string | null): string {
  const partes = [nomeDoDia(dia.data), `saldo de ${formatarMoeda(dia.saldoFinal)}`, contagemDeMovimentos(dia.eventos.length).toLowerCase()];
  if (destaque) partes.push(destaque.toLowerCase());
  return partes.join(', ');
}
