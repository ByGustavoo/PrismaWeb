import { describe, expect, it } from 'vitest';
import { desfazerTransformacao, deslocamentoAteOPixel, deslocamentoAteOPixelAEsquerda } from './alinhamentoAoPixel';

describe('deslocamentoAteOPixel', () => {
  it('leva a posicao fracionada ao pixel mais proximo', () => {
    expect(deslocamentoAteOPixel(352.8, 1)).toBeCloseTo(0.2);
    expect(deslocamentoAteOPixel(411.2, 1)).toBeCloseTo(-0.2);
  });

  it('nao mexe em quem ja esta no pixel', () => {
    expect(deslocamentoAteOPixel(372, 1)).toBe(0);
  });

  it('usa o pixel da tela quando o Windows amplia a interface', () => {
    expect(deslocamentoAteOPixel(100.8, 1.25)).toBeCloseTo(0);
    expect(deslocamentoAteOPixel(100.5, 1.25)).toBeCloseTo(0.3);
  });
});

describe('deslocamentoAteOPixelAEsquerda', () => {
  it('nunca empurra para a direita, para nao transbordar de quem rola na horizontal', () => {
    expect(deslocamentoAteOPixelAEsquerda(384.5, 1)).toBeCloseTo(-0.5);
    expect(deslocamentoAteOPixelAEsquerda(352.8, 1)).toBeCloseTo(-0.8);
    expect(deslocamentoAteOPixelAEsquerda(411.2, 1)).toBeCloseTo(-0.2);
  });

  it('nao mexe em quem ja esta no pixel, nem com o erro de ponto flutuante', () => {
    expect(deslocamentoAteOPixelAEsquerda(372, 1)).toBe(0);
    expect(deslocamentoAteOPixelAEsquerda(100.8, 1.25)).toBeCloseTo(0);
  });

  it('usa o pixel da tela quando o Windows amplia a interface', () => {
    expect(deslocamentoAteOPixelAEsquerda(100.5, 1.25)).toBeCloseTo(-0.5);
  });
});

describe('desfazerTransformacao', () => {
  it('descobre onde o elemento para quando ainda esta subindo', () => {
    const subindo = { centro: { x: 200, y: 100 }, escala: { x: 1, y: 1 }, deslocamento: { x: 0, y: 9 } };
    expect(desfazerTransformacao({ x: 120.5, y: 71.4 }, subindo)).toEqual({ x: 120.5, y: 62.400000000000006 });
  });

  it('descobre onde o elemento para quando ainda esta encolhido', () => {
    const encolhido = { centro: { x: 500, y: 300 }, escala: { x: 0.9, y: 0.9 }, deslocamento: { x: 0, y: 40 } };
    const parado = { x: 300.5, y: 100.25 };
    const naTela = { x: 500 + (parado.x - 500) * 0.9, y: 300 + (parado.y - 300) * 0.9 + 40 };
    const canto = desfazerTransformacao(naTela, encolhido);
    expect(canto.x).toBeCloseTo(parado.x);
    expect(canto.y).toBeCloseTo(parado.y);
  });
});
