import { describe, expect, it } from 'vitest';
import { formatadorEixoMoeda, formatarMoedaCompacta } from './formatacao';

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
