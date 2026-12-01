import { describe, expect, it } from 'vitest';
import { eixoDosValores, eixoRedondo } from './eixoGrafico';
import { formatadorEixoMoeda } from './formatacao';

describe('eixoRedondo', () => {
  it('arredonda as pontas para o passo e marca cada passo', () => {
    expect(eixoRedondo(3003.6, 3307.5)).toEqual({ domain: [3000, 3400], ticks: [3000, 3100, 3200, 3300, 3400] });
  });

  it('escolhe passos de 2,5 quando eles cobrem a faixa', () => {
    expect(eixoRedondo(30_000, 120_000).ticks).toEqual([25_000, 50_000, 75_000, 100_000, 125_000]);
  });
});

describe('eixoDosValores', () => {
  it('não monta eixo sem valor finito', () => {
    expect(eixoDosValores([])).toBeNull();
    expect(eixoDosValores([Number.NaN])).toBeNull();
  });

  it('abre folga em volta de uma série plana', () => {
    const eixo = eixoDosValores([7000, 7000]);
    expect(eixo).not.toBeNull();
    expect(eixo?.domain[0]).toBeLessThan(7000);
    expect(eixo?.domain[1]).toBeGreaterThan(7000);
  });

  it('não repete rótulo no eixo da ação com saldo perto de R$ 3 mil', () => {
    const eixo = eixoDosValores([3003.6, 3250, 3307.5, 3420]);
    const formatar = formatadorEixoMoeda(eixo?.ticks ?? []);
    const rotulos = (eixo?.ticks ?? []).map(formatar);
    expect(new Set(rotulos).size).toBe(rotulos.length);
  });
});
