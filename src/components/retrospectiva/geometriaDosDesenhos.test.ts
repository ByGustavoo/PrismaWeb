import { describe, expect, it } from 'vitest';
import { alturasDasBarras, caminhoDaSerie, pontosDaSerie } from './geometriaDosDesenhos';

describe('pontos da série', () => {
  it('vai de ponta a ponta na largura, com o maior valor no topo e o menor embaixo', () => {
    const pontos = pontosDaSerie([10, 30, 20], 80, 20);
    expect(pontos.map((ponto) => ponto.x)).toEqual([0, 40, 80]);
    expect(pontos[0]?.y).toBe(20);
    expect(pontos[1]?.y).toBe(0);
    expect(pontos[2]?.y).toBe(10);
  });

  it('uma série reta fica no meio da altura', () => {
    expect(pontosDaSerie([5, 5], 10, 20).map((ponto) => ponto.y)).toEqual([10, 10]);
  });

  it('sem valores não há pontos', () => {
    expect(pontosDaSerie([], 10, 20)).toEqual([]);
  });
});

describe('caminho da série', () => {
  it('começa com M e segue com L', () => {
    expect(caminhoDaSerie([0, 10], 20, 10)).toBe('M0,10 L20,0');
  });
});

describe('alturas das barras', () => {
  it('a maior barra ocupa a altura toda e as negativas contam pelo tamanho', () => {
    expect(alturasDasBarras([100, -50, 25], 20, 2)).toEqual([20, 10, 5]);
  });

  it('barra pequena não some', () => {
    expect(alturasDasBarras([100, 1], 20, 2)).toEqual([20, 2]);
  });

  it('tudo zero vira a altura mínima', () => {
    expect(alturasDasBarras([0, 0], 20, 2)).toEqual([2, 2]);
  });
});
