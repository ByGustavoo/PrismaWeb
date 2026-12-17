import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { comNovaData, concluidoNoFuturo } from './situacaoPelaData';

describe('situação pela data', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 16, 12));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('concluído com data futura vira agendado ao trocar a data', () => {
    expect(comNovaData({ data: '2026-12-16', situacao: 'PAGO', descricao: 'Aluguel' }, '2026-12-20')).toEqual({
      data: '2026-12-20',
      situacao: 'AGENDADO',
      descricao: 'Aluguel',
    });
  });

  it('hoje, passado e as outras situações ficam como estavam', () => {
    expect(comNovaData({ data: '2026-12-20', situacao: 'PAGO' }, '2026-12-16').situacao).toBe('PAGO');
    expect(comNovaData({ data: '2026-12-20', situacao: 'PAGO' }, '2026-11-01').situacao).toBe('PAGO');
    expect(comNovaData({ data: '2026-12-16', situacao: 'PENDENTE' }, '2027-01-05').situacao).toBe('PENDENTE');
  });

  it('acusa concluído no futuro só com data preenchida e posterior a hoje', () => {
    expect(concluidoNoFuturo({ data: '2026-12-17', situacao: 'PAGO' })).toBe(true);
    expect(concluidoNoFuturo({ data: '2026-12-16', situacao: 'PAGO' })).toBe(false);
    expect(concluidoNoFuturo({ data: '', situacao: 'PAGO' })).toBe(false);
    expect(concluidoNoFuturo({ data: '2026-12-17', situacao: 'AGENDADO' })).toBe(false);
  });
});
