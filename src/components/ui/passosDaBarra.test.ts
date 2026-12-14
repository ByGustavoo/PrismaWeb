import { describe, expect, it } from 'vitest';
import { valorNaPosicao, valorPelaTecla } from './passosDaBarra';

const faixa = { minimo: 10, maximo: 100, passo: 1 };

describe('valorNaPosicao', () => {
  it('encaixa no passo mais perto', () => {
    expect(valorNaPosicao(0.5, faixa)).toBe(55);
    expect(valorNaPosicao(0.774, faixa)).toBe(80);
    expect(valorNaPosicao(0.5, { minimo: 0, maximo: 50, passo: 10 })).toBe(30);
  });

  it('nao passa das pontas', () => {
    expect(valorNaPosicao(-0.3, faixa)).toBe(10);
    expect(valorNaPosicao(1.4, faixa)).toBe(100);
  });
});

describe('valorPelaTecla', () => {
  it('anda um passo, uma pagina ou ate a ponta', () => {
    expect(valorPelaTecla('ArrowRight', 80, faixa)).toBe(81);
    expect(valorPelaTecla('ArrowLeft', 80, faixa)).toBe(79);
    expect(valorPelaTecla('PageUp', 95, faixa)).toBe(100);
    expect(valorPelaTecla('PageDown', 80, faixa)).toBe(70);
    expect(valorPelaTecla('Home', 80, faixa)).toBe(10);
    expect(valorPelaTecla('End', 80, faixa)).toBe(100);
  });

  it('ignora as outras teclas', () => {
    expect(valorPelaTecla('Tab', 80, faixa)).toBeNull();
  });
});
