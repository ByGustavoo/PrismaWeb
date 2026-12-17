import { describe, expect, it } from 'vitest';
import { atrasosDaOnda, atrasosDaVolta, escalaDeEntrada } from './ondaDaTela';

describe('atrasosDaOnda', () => {
  it('começa no canto de cima à esquerda e termina na peça mais distante', () => {
    expect(atrasosDaOnda([{ x: 0, y: 0 }, { x: 0, y: 200 }, { x: 0, y: 400 }], 360)).toEqual([0, 180, 360]);
  });

  it('dá à distância na horizontal pouco mais da metade do peso da vertical', () => {
    const [esquerda, direita, abaixo] = atrasosDaOnda([{ x: 0, y: 0 }, { x: 400, y: 0 }, { x: 0, y: 400 }], 360);
    expect(esquerda).toBe(0);
    expect(direita).toBe(198);
    expect(abaixo).toBe(360);
  });

  it('põe na mesma hora as peças da mesma linha e da mesma coluna', () => {
    const atrasos = atrasosDaOnda([{ x: 100, y: 50 }, { x: 100, y: 50 }, { x: 300, y: 300 }], 360);
    expect(atrasos[0]).toBe(atrasos[1]);
  });

  it('trata a posição acima ou à esquerda da tela como o próprio canto', () => {
    expect(atrasosDaOnda([{ x: -20, y: -8 }, { x: 0, y: 100 }], 360)).toEqual([0, 360]);
  });

  it('não espalha quando todas as peças estão no canto ou não há peça', () => {
    expect(atrasosDaOnda([{ x: 0, y: 0 }, { x: 0, y: 0 }], 360)).toEqual([0, 0]);
    expect(atrasosDaOnda([], 360)).toEqual([]);
  });
});

describe('atrasosDaVolta', () => {
  it('sai primeiro a peça mais distante e por último a do canto', () => {
    expect(atrasosDaVolta([{ x: 0, y: 0 }, { x: 0, y: 200 }, { x: 0, y: 400 }], 90)).toEqual([90, 45, 0]);
  });
});

describe('escalaDeEntrada', () => {
  it('da zoom nas pecas pequenas', () => {
    expect(escalaDeEntrada(324, 0.98)).toBe(' scale(0.98)');
  });

  it('nao da zoom nas pecas largas, como a linha da tabela', () => {
    expect(escalaDeEntrada(1406, 0.98)).toBe('');
  });
});
