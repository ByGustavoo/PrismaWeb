import { describe, expect, it } from 'vitest';
import type { LivreParaGastarResponseDTO } from '@/types';
import { mesDasProximasFaturas, notaDosDias, resumoDaConta, tituloDoLivre, trechosComprometidos } from './contaDoLivre';

const livre: LivreParaGastarResponseDTO = {
  valor: 2840,
  porDia: 157.77,
  diasRestantes: 18,
  dataFinal: '2026-12-31',
  saldoAtual: 4850,
  receitas: 1930,
  comprometido: 3940,
  faturas: 2140,
  recorrentes: 1180,
  agendados: 620,
  aportes: 0,
  proximasFaturas: 4431.7,
};

describe('trechosComprometidos', () => {
  it('deixa de fora o que esta zerado e mantem a ordem', () => {
    expect(trechosComprometidos(livre).map((trecho) => trecho.chave)).toEqual(['faturas', 'recorrentes', 'agendados']);
    expect(trechosComprometidos({ ...livre, faturas: 0, aportes: 300 }).map((trecho) => trecho.chave)).toEqual([
      'recorrentes',
      'agendados',
      'aportes',
    ]);
  });

  it('soma o comprometido', () => {
    expect(trechosComprometidos(livre).reduce((total, trecho) => total + trecho.valor, 0)).toBe(livre.comprometido);
  });
});

describe('tituloDoLivre', () => {
  it('diz ate quando vale', () => {
    expect(tituloDoLivre(livre)).toBe('Livre para gastar até 31 de Dezembro');
  });

  it('troca de assunto quando falta dinheiro', () => {
    expect(tituloDoLivre({ ...livre, valor: -320, porDia: undefined })).toBe('Falta para fechar Dezembro');
  });
});

describe('resumoDaConta', () => {
  it('acompanha o titulo da faixa', () => {
    expect(resumoDaConta(livre)).toBe('Quanto ainda dá para gastar até 31 de Dezembro');
    expect(resumoDaConta({ ...livre, valor: -320, porDia: undefined })).toBe('Quanto falta para fechar Dezembro');
  });
});

describe('notaDosDias', () => {
  it('conta os dias que restam', () => {
    expect(notaDosDias(livre)).toBe('por dia — 18 dias, contando hoje');
    expect(notaDosDias({ ...livre, diasRestantes: 1 })).toBe('para hoje, o último dia do mês');
  });

  it('explica quando nao sobra nada', () => {
    expect(notaDosDias({ ...livre, valor: 0, porDia: undefined })).toBe('Tudo o que você tem já está comprometido');
    expect(notaDosDias({ ...livre, valor: -320, porDia: undefined })).toBe(
      'O que já está comprometido passa do que você tem',
    );
  });
});

describe('mesDasProximasFaturas', () => {
  it('vira o ano', () => {
    expect(mesDasProximasFaturas(livre)).toBe('Janeiro');
    expect(mesDasProximasFaturas({ ...livre, dataFinal: '2027-02-28' })).toBe('Março');
  });
});
