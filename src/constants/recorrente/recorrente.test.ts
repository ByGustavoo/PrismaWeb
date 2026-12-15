import { describe, expect, it } from 'vitest';
import { proximasOcorrencias } from './recorrente';

describe('proximasOcorrencias', () => {
  it('começa no próximo vencimento e anda pela frequência', () => {
    expect(proximasOcorrencias('2027-01-07', 'TRIMESTRAL', 3)).toEqual(['2027-01-07', '2027-04-07', '2027-07-07']);
    expect(proximasOcorrencias('2027-01-07', 'SEMANAL', 3)).toEqual(['2027-01-07', '2027-01-14', '2027-01-21']);
  });

  it('a do dia 31 cai no último dia do mês curto e volta ao 31', () => {
    expect(proximasOcorrencias('2027-01-31', 'MENSAL', 3)).toEqual(['2027-01-31', '2027-02-28', '2027-03-31']);
  });
});
