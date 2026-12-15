import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { consultaVazia, paraFiltroDoServidor, periodoDaUrl } from './consulta';

describe('paraFiltroDoServidor', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 10, 25, 12));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('sem filtro manda só página, tamanho e ordenação', () => {
    expect(paraFiltroDoServidor(consultaVazia, undefined, 0, 25)).toEqual({
      tipo: undefined,
      busca: undefined,
      dataInicial: undefined,
      dataFinal: undefined,
      idCategoria: undefined,
      idOrigem: undefined,
      situacao: undefined,
      pagina: 0,
      tamanho: 25,
      ordenacao: 'DATA',
      direcao: 'DESC',
    });
  });

  it('o tipo da tela vale mais que o filtro de tipo', () => {
    const consulta = { ...consultaVazia, tipo: 'DESPESA' };
    expect(paraFiltroDoServidor(consulta, 'RECEITA', 0, 25).tipo).toBe('RECEITA');
    expect(paraFiltroDoServidor(consulta, undefined, 0, 25).tipo).toBe('DESPESA');
  });

  it('a busca vai sem espaços nas pontas, e vazia não vai', () => {
    expect(paraFiltroDoServidor({ ...consultaVazia, busca: '  água ' }, undefined, 0, 25).busca).toBe('água');
    expect(paraFiltroDoServidor({ ...consultaVazia, busca: '   ' }, undefined, 0, 25).busca).toBeUndefined();
  });

  it('transforma o atalho de período em datas', () => {
    const filtro = paraFiltroDoServidor({ ...consultaVazia, periodo: 'this-month' }, undefined, 0, 25);
    expect(filtro.dataInicial).toBe('2026-11-01');
    expect(filtro.dataFinal).toBe('2026-11-30');
  });

  it('período personalizado manda só as datas preenchidas', () => {
    const filtro = paraFiltroDoServidor({ ...consultaVazia, periodo: 'custom', dataInicial: '2026-10-05' }, undefined, 0, 25);
    expect(filtro.dataInicial).toBe('2026-10-05');
    expect(filtro.dataFinal).toBeUndefined();
  });

  it('repassa categoria, conta, situação, página e ordenação', () => {
    const consulta = {
      ...consultaVazia,
      idCategoria: 'cat-1',
      idOrigem: 'conta-1',
      situacao: 'PENDENTE',
      campoOrdenacao: 'VALOR' as const,
      direcaoOrdenacao: 'ASC' as const,
    };
    expect(paraFiltroDoServidor(consulta, undefined, 3, 25)).toMatchObject({
      idCategoria: 'cat-1',
      idOrigem: 'conta-1',
      situacao: 'PENDENTE',
      pagina: 3,
      ordenacao: 'VALOR',
      direcao: 'ASC',
    });
  });
});

describe('periodoDaUrl', () => {
  it('vira período personalizado com as duas datas válidas', () => {
    expect(periodoDaUrl('2026-10-01', '2026-12-15')).toEqual({ periodo: 'custom', dataInicial: '2026-10-01', dataFinal: '2026-12-15' });
  });

  it('aceita o mesmo dia no início e no fim', () => {
    expect(periodoDaUrl('2026-12-15', '2026-12-15')).not.toBeNull();
  });

  it('recusa data que falta, que não existe, fora do formato ou depois de 2100', () => {
    expect(periodoDaUrl(null, '2026-12-15')).toBeNull();
    expect(periodoDaUrl('2026-02-30', '2026-03-10')).toBeNull();
    expect(periodoDaUrl('15/12/2026', '2026-12-20')).toBeNull();
    expect(periodoDaUrl('2026-01-01', '2101-01-01')).toBeNull();
  });

  it('recusa o início depois do fim', () => {
    expect(periodoDaUrl('2026-12-16', '2026-12-15')).toBeNull();
  });
});
