import { describe, expect, it } from 'vitest';
import { formatadorEixoMoeda, formatarDiaEMesNumerico, formatarMoeda, formatarMoedaCompacta } from './formatacao';

function comEspacosSimples(texto: string): string {
  return texto.replace(/ /g, ' ');
}

describe('sinal do valor em reais', () => {
  it('fica entre o R$ e os algarismos', () => {
    expect(comEspacosSimples(formatarMoeda(-2078.57))).toBe('R$ −2.078,57');
    expect(comEspacosSimples(formatarMoedaCompacta(-1200))).toBe('R$ −1,2 mil');
    expect(comEspacosSimples(formatadorEixoMoeda([-1250, -1300])(-1250))).toBe('R$ −1,25 mil');
  });

  it('nao aparece no positivo nem no zero arredondado', () => {
    expect(comEspacosSimples(formatarMoeda(1550.83))).toBe('R$ 1.550,83');
    expect(comEspacosSimples(formatarMoeda(-0.001))).toBe('R$ 0,00');
  });
});

describe('formatadorEixoMoeda', () => {
  it('mantem o formato compacto quando os rotulos ja sao distintos', () => {
    const formatar = formatadorEixoMoeda([1000, 2000, 3000]);
    expect(formatar).toBe(formatarMoedaCompacta);
  });

  it('ganha uma casa quando dois rotulos compactos coincidem', () => {
    const formatar = formatadorEixoMoeda([1200, 1250, 1300, 1350, 1400]);
    const rotulos = [1200, 1250, 1300, 1350, 1400].map(formatar);
    expect(new Set(rotulos).size).toBe(5);
    expect(rotulos[1]).toContain('1,25');
  });
});

describe('formatarDiaEMesNumerico', () => {
  it('escreve dia e mês com dois dígitos, sem o ano', () => {
    expect(formatarDiaEMesNumerico('2026-07-04')).toBe('04/07');
    expect(formatarDiaEMesNumerico('2026-12-13')).toBe('13/12');
  });
});
