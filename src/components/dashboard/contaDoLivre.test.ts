import { describe, expect, it } from 'vitest';
import type { LivreParaGastarResponseDTO } from '@/types';
import {
  mesDasProximasFaturas,
  notaDoLimite,
  resumoDaConta,
  rotuloDosDias,
  termosDaConta,
  tituloDoLivre,
  trechosDaConta,
} from './contaDoLivre';

const livre: LivreParaGastarResponseDTO = {
  valor: 2840,
  porDia: 157.77,
  diasRestantes: 18,
  dataFinal: '2026-12-31',
  regra: 'SALDO',
  gastoFeito: 3120,
  gastoPrevisto: 1200,
  saldoAtual: 4850,
  receitas: 1930,
  comprometido: 3940,
  faturas: 2140,
  recorrentes: 1180,
  agendados: 620,
  aportes: 0,
  proximasFaturas: 4431.7,
};

const peloLimite: LivreParaGastarResponseDTO = {
  ...livre,
  valor: 1175.7,
  porDia: 65.31,
  regra: 'COSTUME',
  percentual: 10,
  limite: 5495.7,
};

describe('trechosDaConta', () => {
  it('deixa de fora o que esta zerado e mantem a ordem', () => {
    expect(trechosDaConta(livre).map((trecho) => trecho.chave)).toEqual(['faturas', 'recorrentes', 'agendados', 'livre']);
    expect(trechosDaConta({ ...livre, valor: -10, faturas: 0, aportes: 300 }).map((trecho) => trecho.chave)).toEqual([
      'recorrentes',
      'agendados',
      'aportes',
    ]);
  });

  it('pelo limite separa o que ja saiu do que ainda vai sair', () => {
    expect(trechosDaConta(peloLimite).map((trecho) => trecho.valor)).toEqual([3120, 1200, 1175.7]);
    expect(trechosDaConta({ ...peloLimite, valor: -50 }).map((trecho) => trecho.chave)).toEqual(['feito', 'previsto']);
  });
});

describe('termosDaConta', () => {
  it('escreve a conta pelo saldo ou pelo limite', () => {
    expect(termosDaConta(livre).map((termo) => termo.rotulo)).toEqual(['Saldo de hoje', 'A receber', 'Comprometido', 'Livre']);
    expect(termosDaConta(peloLimite).map((termo) => termo.rotulo)).toEqual([
      'Limite de Dezembro',
      'Já gastou',
      'Ainda vai sair',
      'Livre',
    ]);
  });

  it('muda o nome do resultado negativo', () => {
    expect(termosDaConta({ ...livre, valor: -1 }).at(-1)?.rotulo).toBe('Falta');
    expect(termosDaConta({ ...peloLimite, valor: -1 }).at(-1)?.rotulo).toBe('Passou');
  });
});

describe('notaDoLimite', () => {
  it('diz de onde veio o limite', () => {
    expect(notaDoLimite(peloLimite)).toBe('Limite: 10% menos que o seu costume');
    expect(notaDoLimite({ ...peloLimite, percentual: 0 })).toBe('Limite: o mesmo que você costuma gastar');
    expect(notaDoLimite({ ...peloLimite, regra: 'RENDA', percentual: 80 })).toBe('Limite: 80% do que você ganha no mês');
    expect(notaDoLimite({ ...peloLimite, regra: 'RENDA', percentual: 100 })).toBe('Limite: tudo o que você ganha no mês');
  });

  it('avisa quando nao ha limite ou quando o saldo e menor que ele', () => {
    expect(notaDoLimite(livre)).toBe('Sem limite de gastos');
    expect(notaDoLimite({ ...livre, limite: 5495.7, percentual: 10 })).toBe('O seu saldo é menor que o limite de gastos');
  });
});

describe('tituloDoLivre', () => {
  it('diz ate quando vale', () => {
    expect(tituloDoLivre(livre)).toBe('Livre para gastar até 31 de Dezembro');
  });

  it('troca de assunto quando falta dinheiro ou o limite passou', () => {
    expect(tituloDoLivre({ ...livre, valor: -320, porDia: undefined })).toBe('Falta para fechar Dezembro');
    expect(tituloDoLivre({ ...peloLimite, valor: -320, porDia: undefined })).toBe('Passou do limite de Dezembro');
  });
});

describe('resumoDaConta', () => {
  it('acompanha o titulo da faixa', () => {
    expect(resumoDaConta(livre)).toBe('Quanto ainda dá para gastar até 31 de Dezembro');
    expect(resumoDaConta({ ...livre, valor: -320, porDia: undefined })).toBe('Quanto falta para fechar Dezembro');
    expect(resumoDaConta({ ...peloLimite, valor: -320 })).toBe('Quanto você passou do limite de Dezembro');
  });
});

describe('rotuloDosDias', () => {
  it('fica no singular no ultimo dia do mes', () => {
    expect(rotuloDosDias(livre)).toBe('dias');
    expect(rotuloDosDias({ ...livre, diasRestantes: 1 })).toBe('dia');
  });
});

describe('mesDasProximasFaturas', () => {
  it('vira o ano', () => {
    expect(mesDasProximasFaturas(livre)).toBe('Janeiro');
    expect(mesDasProximasFaturas({ ...livre, dataFinal: '2027-02-28' })).toBe('Março');
  });
});
