import { describe, expect, it } from 'vitest';
import type { AgendaResponseDTO, DiaAgendaResponseDTO, EventoAgendaResponseDTO } from '@/types';
import {
  detalheDoEvento,
  diaEmDestaque,
  movimentosSeguintes,
  nomeCurto,
  numerosDoMes,
  outrosDiasComPouco,
  quandoCai,
  respostaDoMes,
  semanasDoMes,
  situacaoCurta,
} from './leitura';

function evento(parcial: Partial<EventoAgendaResponseDTO>): EventoAgendaResponseDTO {
  return { tipo: 'DESPESA', descricao: 'Aluguel', valor: -100, situacao: 'PREVISTO', recorrente: false, rota: '/', ...parcial };
}

function agenda(mes: string, quantidade: number, saldos: Record<number, number>, parcial: Partial<AgendaResponseDTO> = {}): AgendaResponseDTO {
  let saldo = saldos[0] ?? 1000;
  const dias: DiaAgendaResponseDTO[] = Array.from({ length: quantidade }, (_, indice) => {
    const saldoInicial = saldo;
    saldo = saldos[indice + 1] ?? saldo;
    return { data: `${mes}-${String(indice + 1).padStart(2, '0')}`, saldoInicial, saldoFinal: saldo, eventos: [] };
  });

  return {
    mes,
    hoje: '2026-12-14',
    saldoAtual: 3326.35,
    saldoInicial: 1000,
    entradas: 8300,
    saidas: 10343.55,
    aReceber: 1800,
    aPagar: 3469.9,
    saldoFinal: saldo,
    menorSaldo: { data: `${mes}-22`, saldo: 176.45, situacao: 'APERTADO' },
    gastoVariavelMedio: 1150,
    temReceitaRecorrente: true,
    dias,
    ...parcial,
  };
}

const dezembro = agenda('2026-12', 31, { 0: 100, 14: 3000, 21: 1800, 22: 176, 23: 1900, 28: 1600 });

describe('diaEmDestaque', () => {
  it('é o dia de menor saldo de hoje em diante', () => {
    expect(diaEmDestaque(dezembro)?.data).toBe('2026-12-22');
  });

  it('é o primeiro dia negativo, e não o pior, quando falta dinheiro', () => {
    const negativa = agenda('2026-12', 31, { 0: 100, 14: 3000, 20: -50, 25: -900 }, { menorSaldo: { data: '2026-12-25', saldo: -900, situacao: 'NEGATIVO' } });
    expect(diaEmDestaque(negativa)?.data).toBe('2026-12-20');
  });

  it('não olha os dias que já passaram no mês corrente', () => {
    const passouApertado = agenda('2026-12', 31, { 0: -10, 14: 3000, 22: 176 });
    expect(diaEmDestaque(passouApertado)?.data).toBe('2026-12-22');
  });
});

describe('respostaDoMes', () => {
  it('diz qual é o dia mais apertado', () => {
    expect(respostaDoMes(dezembro, '2026-12-22')).toBe('Dia 22 é o mais apertado do mês');
    expect(respostaDoMes(dezembro, '2026-12-14')).toBe('Hoje é o dia mais apertado do mês');
  });

  it('não assusta quando há folga', () => {
    const tranquila = { ...dezembro, menorSaldo: { data: '2026-12-22', saldo: 46958, situacao: 'TRANQUILO' as const } };
    expect(respostaDoMes(tranquila, '2026-12-22')).toBe('Nenhum dia apertado em Dezembro');
  });

  it('avisa quando vai faltar e fala no passado em mês fechado', () => {
    const menorSaldo = { data: '2026-12-20', saldo: -5, situacao: 'NEGATIVO' as const };
    expect(respostaDoMes({ ...dezembro, menorSaldo }, '2026-12-20')).toBe('Vai faltar dinheiro no dia 20');
    expect(respostaDoMes({ ...dezembro, mes: '2026-11', menorSaldo }, '2026-11-20')).toBe('Faltou dinheiro no dia 20');
    expect(respostaDoMes({ ...dezembro, mes: '2026-11' }, '2026-11-04')).toBe('O menor saldo foi no dia 4');
  });
});

describe('numerosDoMes', () => {
  it('no mês corrente conta só o que falta', () => {
    expect(numerosDoMes(dezembro).map((numero) => numero.valor)).toEqual([3326.35, 1800, 3469.9, 1600]);
  });

  it('nos outros meses conta o mês inteiro', () => {
    const novembro = numerosDoMes({ ...dezembro, mes: '2026-11' });
    expect(novembro.map((numero) => numero.rotulo)).toEqual(['Começou o mês com', 'Recebeu', 'Pagou', 'Sobrou no fim do mês']);
    expect(novembro.map((numero) => numero.valor)).toEqual([1000, 8300, 10343.55, 1600]);
    expect(numerosDoMes({ ...dezembro, mes: '2027-01' })[1]?.rotulo).toBe('Vai receber');
  });
});

describe('outrosDiasComPouco', () => {
  it('junta dias seguidos com o mesmo saldo e ordena do menor para o maior', () => {
    expect(outrosDiasComPouco(dezembro, '2026-12-22').slice(0, 3).map(({ rotulo, saldo }) => [rotulo, saldo])).toEqual([
      ['Dias 28 a 31', 1600],
      ['Dia 21', 1800],
      ['Dias 23 a 27', 1900],
    ]);
  });

  it('não chama de pouco um saldo perto do maior do mês', () => {
    const folgada = agenda('2026-12', 31, { 0: 100, 14: 47000, 22: -1000, 25: 450 });
    expect(outrosDiasComPouco(folgada, '2026-12-22').map((faixa) => faixa.rotulo)).toEqual(['Dias 25 a 31']);
  });

  it('não passa de zero na barra de um saldo negativo', () => {
    const negativa = agenda('2026-12', 31, { 0: 100, 14: 3000, 20: -50, 25: -900 });
    expect(outrosDiasComPouco(negativa, '2026-12-20')[0]).toEqual({ rotulo: 'Dias 25 a 31', saldo: -900, proporcao: 0 });
  });
});

describe('detalheDoEvento', () => {
  it('escreve tipo e situação', () => {
    expect(detalheDoEvento(evento({}))).toBe('Despesa — Prevista');
    expect(detalheDoEvento(evento({ situacao: 'PAGO', recorrente: true }))).toBe('Despesa recorrente — Paga');
    expect(detalheDoEvento(evento({ tipo: 'RECEITA', situacao: 'PENDENTE' }))).toBe('Receita — A receber');
    expect(detalheDoEvento(evento({ tipo: 'TRANSFERENCIA', situacao: 'PAGO' }))).toBe('Transferência — Concluída');
  });

  it('diz quando venceu o que está atrasado', () => {
    expect(detalheDoEvento(evento({ situacao: 'ATRASADO', dataOriginal: '2026-12-03' }))).toBe('Atrasada — Venceu em 3 de Dezembro');
  });

  it('explica a fatura com recorrentes que ainda não caíram', () => {
    expect(detalheDoEvento(evento({ tipo: 'FATURA', situacao: 'PENDENTE' }))).toBe('Fechada');
    expect(detalheDoEvento(evento({ tipo: 'FATURA', recorrentesPrevistas: 90.8 }))).toContain('Ainda recebe compras — Conta R$');
  });
});

describe('textos curtos', () => {
  it('cabem na célula e no painel', () => {
    expect(nomeCurto(evento({ tipo: 'FATURA', descricao: 'Fatura do Aurora Platinum' }))).toBe('Fatura Aurora Platinum');
    expect(situacaoCurta(evento({ recorrente: true }))).toBe('Recorrente');
    expect(situacaoCurta(evento({ situacao: 'AGENDADO' }))).toBe('Agendada');
    expect(situacaoCurta(evento({ tipo: 'RECEITA', situacao: 'PENDENTE' }))).toBe('A receber');
    expect(situacaoCurta(evento({ tipo: 'RECEITA', situacao: 'PAGO' }))).toBe('Recebida');
  });
});

describe('semanasDoMes', () => {
  it('começa no domingo e completa a última semana', () => {
    const semanas = semanasDoMes(dezembro.dias);
    expect(semanas).toHaveLength(5);
    expect(semanas[0]?.map((casa) => casa.data.slice(5))).toEqual(['11-29', '11-30', '12-01', '12-02', '12-03', '12-04', '12-05']);
    expect(semanas[0]?.map((casa) => casa.dia !== null)).toEqual([false, false, true, true, true, true, true]);
    expect(semanas.every((semana) => semana.length === 7)).toBe(true);
  });

  it('fevereiro que começa no domingo ocupa quatro semanas', () => {
    expect(semanasDoMes(agenda('2026-02', 28, {}).dias)).toHaveLength(4);
  });
});

describe('movimentosSeguintes e quandoCai', () => {
  it('lista só o que vem depois do dia', () => {
    const dias = dezembro.dias.map((dia) => (['2026-12-22', '2026-12-23'].includes(dia.data) ? { ...dia, eventos: [evento({})] } : dia));
    expect(movimentosSeguintes({ ...dezembro, dias }, '2026-12-22').map((item) => item.data)).toEqual(['2026-12-23']);
  });

  it('fala a distância até o dia', () => {
    expect(quandoCai('2026-12-22', '2026-12-14')).toBe('Daqui a 8 dias');
    expect(quandoCai('2026-12-10', '2026-12-14')).toBe('Há 4 dias');
    expect(quandoCai('2026-12-15', '2026-12-14')).toBe('Amanhã');
  });
});
