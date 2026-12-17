import { describe, expect, it } from 'vitest';
import type { GastoCategoriaResponseDTO, RetrospectivaResponseDTO } from '@/types';
import {
  anoDaRetrospectiva,
  categoriasEmDestaque,
  cenasDaRetrospectiva,
  conviteNoPeriodo,
  fracaoDoMes,
  indiceDoMes,
} from './retrospectiva';

const base: RetrospectivaResponseDTO = {
  ano: 2026,
  dataInicial: '2026-01-01',
  dataFinal: '2026-12-15',
  emAndamento: true,
  mesesComLancamentos: 12,
  numeros: { entrou: 1000, saiu: 800, ficou: 200, quantidadeLancamentos: 10 },
  meses: [],
  melhorMes: { mes: '2026-05', rotulo: 'Mai', entrou: 500, saiu: 300, sobrou: 200, saldo: 900, patrimonio: 1500, fechado: true },
  paraOndeFoi: [],
  patrimonio: { inicio: 100, fim: 200, diferenca: 100, contas: 150, investimentos: 50 },
};

function categoria(nome: string, valor: number, participacao: number): GastoCategoriaResponseDTO {
  return { categoria: { id: nome, nome, tipo: 'DESPESA', tokenCor: 1 }, valor, participacao };
}

describe('anoDaRetrospectiva', () => {
  it('em dezembro mostra o próprio ano', () => {
    expect(anoDaRetrospectiva(new Date(2026, 11, 15))).toBe(2026);
  });

  it('em janeiro mostra o ano que acabou', () => {
    expect(anoDaRetrospectiva(new Date(2027, 0, 2))).toBe(2026);
    expect(anoDaRetrospectiva(new Date(2027, 0, 10))).toBe(2026);
  });

  it('no meio do ano mostra o ano anterior', () => {
    expect(anoDaRetrospectiva(new Date(2027, 6, 1))).toBe(2026);
  });
});

describe('conviteNoPeriodo', () => {
  it('começa em 15 de dezembro', () => {
    expect(conviteNoPeriodo(new Date(2026, 11, 14))).toBe(false);
    expect(conviteNoPeriodo(new Date(2026, 11, 15))).toBe(true);
  });

  it('continua até o fim de dezembro', () => {
    expect(conviteNoPeriodo(new Date(2026, 11, 31))).toBe(true);
  });

  it('vai até 7 de janeiro', () => {
    expect(conviteNoPeriodo(new Date(2027, 0, 1))).toBe(true);
    expect(conviteNoPeriodo(new Date(2027, 0, 7))).toBe(true);
    expect(conviteNoPeriodo(new Date(2027, 0, 8))).toBe(false);
  });

  it('não aparece no resto do ano', () => {
    expect(conviteNoPeriodo(new Date(2027, 0, 31))).toBe(false);
    expect(conviteNoPeriodo(new Date(2027, 5, 15))).toBe(false);
    expect(conviteNoPeriodo(new Date(2027, 10, 30))).toBe(false);
  });
});

describe('cenasDaRetrospectiva', () => {
  it('pula a cena sem dado', () => {
    expect(cenasDaRetrospectiva(base)).toEqual(['abertura', 'numeros', 'melhorMes', 'patrimonio', 'fechamento']);
  });

  it('mostra as oito quando há tudo', () => {
    const completa: RetrospectivaResponseDTO = {
      ...base,
      paraOndeFoi: [categoria('Moradia', 100, 1)],
      diaMaisCaro: { data: '2026-06-10', valor: 100, gastos: [] },
      concluido: { comprasQuitadas: [], metasCompradas: [{ id: 'm', nome: 'Bicicleta', precoInicial: 10, precoFinal: 9 }] },
    };
    expect(cenasDaRetrospectiva(completa)).toHaveLength(8);
  });

  it('sem nada concluído não mostra a cena', () => {
    const vazia = { ...base, concluido: { comprasQuitadas: [], metasCompradas: [] } };
    expect(cenasDaRetrospectiva(vazia)).not.toContain('concluido');
  });

  it('com menos de três meses não há cena', () => {
    expect(cenasDaRetrospectiva({ ...base, mesesComLancamentos: 2 })).toEqual([]);
  });
});

describe('categoriasEmDestaque', () => {
  it('junta o resto em outras', () => {
    const lista = [
      categoria('A', 50, 0.5),
      categoria('B', 20, 0.2),
      categoria('C', 10, 0.1),
      categoria('D', 10, 0.1),
      categoria('E', 5.55, 0.0555),
      categoria('F', 4.45, 0.0445),
    ];
    const destaque = categoriasEmDestaque(lista);
    expect(destaque.principais).toHaveLength(4);
    expect(destaque.outras).toEqual({ quantidade: 2, valor: 10, participacao: 0.1 });
  });

  it('sem resto não há outras', () => {
    expect(categoriasEmDestaque([categoria('A', 10, 1)]).outras).toBeNull();
  });
});

describe('posição no mês', () => {
  it('o dia 1 fica no começo e o último no fim', () => {
    expect(fracaoDoMes('2026-06-01')).toBeCloseTo(0.5 / 30);
    expect(fracaoDoMes('2026-02-28')).toBeCloseTo(27.5 / 28);
  });

  it('acha o mês da data', () => {
    expect(indiceDoMes([{ mes: '2026-05' }, { mes: '2026-06' }], '2026-06-10')).toBe(1);
  });
});