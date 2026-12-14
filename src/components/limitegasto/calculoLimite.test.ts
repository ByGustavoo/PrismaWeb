import { describe, expect, it } from 'vitest';
import type { LimiteGastoResponseDTO } from '@/types';
import { diferenca, limitePelaRenda, limitePeloCostume, limiteQueVale, paraEnvio } from './calculoLimite';

const limite: LimiteGastoResponseDTO = {
  rendaAtiva: true,
  percentualRenda: 80,
  costumeAtivo: true,
  percentualCostume: 10,
  mes: '2026-12',
  renda: 8130,
  costume: 6106.33,
};

describe('limites de cada regra', () => {
  it('calcula a parte da renda e o quanto a menos que o costume', () => {
    expect(limitePelaRenda(limite)).toBe(6504);
    expect(limitePeloCostume(limite)).toBe(5495.7);
  });

  it('diz quanto sobra da base', () => {
    expect(diferenca(8130, 6504)).toBe(1626);
    expect(diferenca(6106.33, 5495.7)).toBe(610.63);
  });

  it('fica sem valor quando falta a base', () => {
    expect(limitePelaRenda({ ...limite, renda: undefined })).toBeNull();
    expect(diferenca(undefined, null)).toBeNull();
  });
});

describe('limiteQueVale', () => {
  it('com as duas ligadas fica com o menor', () => {
    expect(limiteQueVale(limite)).toEqual({ regra: 'COSTUME', valor: 5495.7 });
    expect(limiteQueVale({ ...limite, percentualRenda: 50 })).toEqual({ regra: 'RENDA', valor: 4065 });
  });

  it('conta so a regra ligada', () => {
    expect(limiteQueVale({ ...limite, costumeAtivo: false })).toEqual({ regra: 'RENDA', valor: 6504 });
    expect(limiteQueVale({ ...limite, rendaAtiva: false, costumeAtivo: false })).toBeNull();
  });

  it('usa a outra regra quando falta a base de uma', () => {
    expect(limiteQueVale({ ...limite, costume: undefined })).toEqual({ regra: 'RENDA', valor: 6504 });
  });
});

describe('paraEnvio', () => {
  it('manda so as escolhas', () => {
    expect(paraEnvio(limite)).toEqual({ rendaAtiva: true, percentualRenda: 80, costumeAtivo: true, percentualCostume: 10 });
  });
});
