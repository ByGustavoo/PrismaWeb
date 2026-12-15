import { describe, expect, it } from 'vitest';
import { geometriaDaCurva } from './geometriaDaCurva';

const medidas = { largura: 208, altura: 84, respiroTopo: 20, respiroBase: 4, respiroLados: 4 };

describe('geometriaDaCurva', () => {
  it('liga o primeiro e o último ponto às bordas úteis', () => {
    const curva = geometriaDaCurva([10, 20, 15], medidas);

    expect(curva?.primeiro.x).toBe(4);
    expect(curva?.ultimo.x).toBe(204);
    expect(curva?.pontos).toHaveLength(3);
  });

  it('põe o maior valor mais alto que o menor, sem encostar no topo nem na base', () => {
    const curva = geometriaDaCurva([10, 30], medidas);
    const [menor, maior] = curva?.pontos ?? [];

    expect(maior?.y).toBeLessThan(menor?.y ?? 0);
    expect(maior?.y).toBeGreaterThan(20);
    expect(menor?.y).toBeLessThan(80);
  });

  it('em degrau, cada valor ocupa a sua faixa até o próximo', () => {
    const curva = geometriaDaCurva([45.9, 45.9, 55.9, 55.9], { ...medidas, degrau: true });

    expect(curva?.linha.match(/L/g)).toHaveLength(7);
    expect(curva?.ultimo.x).toBe(204);
  });

  it('com um valor só, desenha o ponto no meio e não fecha área', () => {
    const curva = geometriaDaCurva([3999], medidas);

    expect(curva?.pontos[0]?.x).toBe(104);
    expect(curva?.area).toBe('');
  });

  it('só traça a média quando os valores mudam', () => {
    expect(geometriaDaCurva([10, 20], { ...medidas, media: 15 })?.mediaY).not.toBeNull();
    expect(geometriaDaCurva([10, 10], { ...medidas, media: 10 })?.mediaY).toBeNull();
  });

  it('não desenha sem valores ou sem espaço', () => {
    expect(geometriaDaCurva([], medidas)).toBeNull();
    expect(geometriaDaCurva([10, 20], { ...medidas, largura: 0 })).toBeNull();
  });
});
