import { describe, expect, it } from 'vitest';
import { lugarDoRotulo } from './lugarDoRotulo';

const direita = { x: 300, y: 100, largura: 100, altura: 14 };
const esquerda = { x: 0, y: 100, largura: 100, altura: 14 };

describe('lugarDoRotulo', () => {
  it('fica no primeiro lugar quando nada passa por perto', () => {
    const linhas = [[{ x: 0, y: 20 }, { x: 400, y: 20 }]];
    expect(lugarDoRotulo([direita, esquerda], { linhas, caixas: [] })).toBe(direita);
  });

  it('troca de lado quando a linha termina em cima do primeiro lugar', () => {
    const linhas = [[{ x: 0, y: 0 }, { x: 200, y: 20 }, { x: 400, y: 107 }]];
    expect(lugarDoRotulo([direita, esquerda], { linhas, caixas: [] })).toBe(esquerda);
  });

  it('foge do valor escrito no gráfico', () => {
    const caixas = [{ x: 320, y: 95, largura: 80, altura: 16 }];
    expect(lugarDoRotulo([direita, esquerda], { linhas: [], caixas })).toBe(esquerda);
  });

  it('escolhe o menos apertado quando nenhum tem folga', () => {
    const linhas = [[{ x: 0, y: 92 }, { x: 200, y: 107 }, { x: 400, y: 107 }]];
    expect(lugarDoRotulo([direita, esquerda], { linhas, caixas: [] })).toBe(esquerda);
  });

  it('não devolve lugar sem candidato', () => {
    expect(lugarDoRotulo([], { linhas: [], caixas: [] })).toBeNull();
  });
});
