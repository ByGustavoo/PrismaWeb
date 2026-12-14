import { describe, expect, it } from 'vitest';
import { hojeISO, paraDataISO, somarDias } from './data';
import { erroCodigoAcao, erroData, erroQuantidadeInteira, erroTexto, erroValor } from './validacao';

describe('erroTexto', () => {
  const regra = { sujeito: 'O nome', ausente: 'Informe o nome!', maximo: 10 };

  it('cobra o texto obrigatorio, inclusive so com espacos', () => {
    expect(erroTexto('', regra)).toBe('Informe o nome!');
    expect(erroTexto('   ', regra)).toBe('Informe o nome!');
  });

  it('respeita o minimo e o maximo', () => {
    expect(erroTexto('a', regra)).toBe('O nome precisa ter pelo menos 2 caracteres!');
    expect(erroTexto('ab', regra)).toBeUndefined();
    expect(erroTexto('a'.repeat(10), regra)).toBeUndefined();
    expect(erroTexto('a'.repeat(11), regra)).toBe('O nome pode ter no máximo 10 caracteres!');
  });

  it('deixa o opcional vazio, mas cobra o maximo dele', () => {
    const opcional = { sujeito: 'A observação', maximo: 10 };
    expect(erroTexto('', opcional)).toBeUndefined();
    expect(erroTexto('a'.repeat(11), opcional)).toBe('A observação pode ter no máximo 10 caracteres!');
  });
});

describe('erroValor', () => {
  const regra = { sujeito: 'O valor', ausente: 'Informe o valor!', sinal: 'positive' as const };

  it('cobra o valor obrigatorio e recusa o que nao e numero', () => {
    expect(erroValor('', regra)).toBe('Informe o valor!');
    expect(erroValor('12abc', regra)).toBe('O valor precisa ser um número, como 1.234,56!');
  });

  it('confere o sinal', () => {
    expect(erroValor('0,00', regra)).toBe('O valor precisa ser maior que zero!');
    expect(erroValor('0,00', { ...regra, sinal: 'non-negative' })).toBeUndefined();
    expect(erroValor('-0,01', { ...regra, sinal: 'non-negative' })).toBe('O valor não pode ser negativo!');
    expect(erroValor('-10,00', { ...regra, sinal: 'any' })).toBeUndefined();
  });

  it('para nos doze digitos e nas duas casas que o banco guarda', () => {
    expect(erroValor('999.999.999.999,99', regra)).toBeUndefined();
    expect(erroValor('1.000.000.000.000,00', regra)).toBe('O valor pode ter no máximo 12 dígitos antes da vírgula!');
    expect(erroValor('1,234', regra)).toBe('O valor pode ter no máximo 2 casas decimais!');
  });
});

describe('erroData', () => {
  const regra = { sujeito: 'A data', ausente: 'Informe a data!', aceitaFuturo: true };
  const amanha = paraDataISO(somarDias(new Date(), 1));

  it('cobra a data obrigatoria', () => {
    expect(erroData('', regra)).toBe('Informe a data!');
  });

  it('so recusa o futuro quando a regra pede', () => {
    expect(erroData(hojeISO(), { ...regra, aceitaFuturo: false })).toBeUndefined();
    expect(erroData(amanha, { ...regra, aceitaFuturo: false })).toBe('A data não pode estar no futuro!');
    expect(erroData(amanha, regra)).toBeUndefined();
  });

  it('para em 2100', () => {
    expect(erroData('2100-12-31', regra)).toBeUndefined();
    expect(erroData('2101-01-01', regra)).toBe('A data precisa ser de 2100 ou antes!');
  });
});

describe('erroQuantidadeInteira', () => {
  it('aceita so inteiro positivo de ate dez digitos', () => {
    expect(erroQuantidadeInteira('', 'Informe quantas!')).toBe('Informe quantas!');
    expect(erroQuantidadeInteira('0', 'Informe quantas!')).toBe('A quantidade precisa ser maior que zero!');
    expect(erroQuantidadeInteira('1,5', 'Informe quantas!')).toBe('A quantidade precisa ser um número inteiro, como 100!');
    expect(erroQuantidadeInteira('9999999999', 'Informe quantas!')).toBeUndefined();
    expect(erroQuantidadeInteira('10000000000', 'Informe quantas!')).toBe('A quantidade pode ter no máximo 10 dígitos!');
  });
});

describe('erroCodigoAcao', () => {
  it('cobra o codigo em letras maiusculas e numeros', () => {
    expect(erroCodigoAcao('')).toBe('Informe o código da ação, como PETR4!');
    expect(erroCodigoAcao('PETR4')).toBeUndefined();
    expect(erroCodigoAcao('petr4')).toBe('O código tem de 4 a 12 letras e números, como PETR4!');
    expect(erroCodigoAcao('PET')).toBe('O código tem de 4 a 12 letras e números, como PETR4!');
  });
});
