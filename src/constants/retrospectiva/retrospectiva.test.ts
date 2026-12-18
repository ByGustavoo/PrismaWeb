import { describe, expect, it } from 'vitest';
import type { GastoCategoriaResponseDTO, RetrospectivaResponseDTO } from '@/types';
import {
  anoDaRetrospectiva,
  categoriasEmDestaque,
  cenasDaRetrospectiva,
  conquistasDoAno,
  conviteNoPeriodo,
  diasComunsNoDia,
  diasContados,
  fracaoDoMes,
  indiceDoMes,
  marcosDoPatrimonio,
  mesesNoAzul,
  podioDosMeses,
  porMes,
  rotuloDoMarco,
} from './retrospectiva';
import type { MesRetrospectivaResponseDTO } from '@/types';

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
function mes(rotulo: string, sobrou: number, patrimonio = 0, fechado = true): MesRetrospectivaResponseDTO {
  return { mes: `2026-${rotulo}`, rotulo, entrou: 0, saiu: 0, sobrou, saldo: 0, patrimonio, fechado };
}

describe('dias contados', () => {
  it('conta o primeiro e o último dia', () => {
    expect(diasContados('2026-01-01', '2026-12-17')).toBe(351);
    expect(diasContados('2026-01-01', '2026-12-31')).toBe(365);
    expect(diasContados('2026-01-01', '2026-01-01')).toBe(1);
  });
});

describe('por mês', () => {
  it('divide pelo número de meses', () => {
    expect(porMes(9804.4, 12)).toBeCloseTo(817.03, 2);
  });

  it('sem meses não divide por zero', () => {
    expect(porMes(100, 0)).toBe(0);
  });
});

describe('pódio dos meses', () => {
  it('pega os três meses fechados em que mais sobrou, do maior para o menor', () => {
    const meses = [mes('01', 259), mes('05', 2843), mes('08', 2774), mes('11', 2641), mes('12', 9000, 0, false)];
    expect(podioDosMeses(meses).map((m) => m.rotulo)).toEqual(['05', '08', '11']);
  });

  it('com menos de três meses fechados o pódio fica menor', () => {
    expect(podioDosMeses([mes('01', 10), mes('02', 20, 0, false)])).toHaveLength(1);
  });
});

describe('dias comuns no dia mais caro', () => {
  it('compara com a média de um dia do ano', () => {
    expect(diasComunsNoDia(2776, 75995.6, 351)).toBe(13);
  });

  it('nunca dá menos de um dia', () => {
    expect(diasComunsNoDia(10, 75995.6, 351)).toBe(1);
    expect(diasComunsNoDia(10, 0, 351)).toBe(1);
  });
});

describe('conquistas do ano', () => {
  it('soma compras quitadas e metas compradas, e a economia só das metas mais baratas', () => {
    const concluido = {
      comprasQuitadas: [{ id: '1', descricao: 'Sofá', valorTotal: 2980, parcelas: 8, quitadaEm: '2026-06-10' }],
      metasCompradas: [
        { id: '2', nome: 'Bicicleta', precoInicial: 2400, precoFinal: 2150 },
        { id: '3', nome: 'Fone', precoInicial: 300, precoFinal: 320 },
      ],
    };
    expect(conquistasDoAno(concluido)).toEqual({ total: 5450, economia: 250 });
  });

  it('sem nada concluído dá zero', () => {
    expect(conquistasDoAno(undefined)).toEqual({ total: 0, economia: 0 });
  });
});

describe('meses no azul', () => {
  it('conta só os meses fechados', () => {
    expect(mesesNoAzul([mes('01', 100), mes('02', -5), mes('03', 0), mes('12', -900, 0, false)])).toEqual({ azul: 2, fechados: 3 });
  });
});

describe('marcos do patrimônio', () => {
  it('marca o mês em que cada valor redondo foi passado', () => {
    const meses = [mes('01', 0, 33685), mes('02', 0, 45999), mes('03', 0, 50488), mes('09', 0, 100310), mes('12', 0, 121419)];
    expect(marcosDoPatrimonio(meses, 29376.47)).toEqual([
      { indice: 2, valor: 50000 },
      { indice: 3, valor: 100000 },
    ]);
  });

  it('não marca nada quando o patrimônio não passou de nenhum valor redondo', () => {
    expect(marcosDoPatrimonio([mes('01', 0, 1000), mes('02', 0, 900)], 1000)).toEqual([]);
  });

  it('usa no máximo três marcos', () => {
    const meses = Array.from({ length: 12 }, (_, i) => mes(String(i + 1).padStart(2, '0'), 0, (i + 1) * 10000));
    expect(marcosDoPatrimonio(meses, 0).length).toBeLessThanOrEqual(3);
  });
});

describe('rótulo do marco', () => {
  it('escreve mil e milhão por extenso', () => {
    expect(rotuloDoMarco(50000)).toBe('50 mil');
    expect(rotuloDoMarco(2500)).toBe('2,5 mil');
    expect(rotuloDoMarco(1_000_000)).toBe('1 milhão');
    expect(rotuloDoMarco(1_500_000)).toBe('1,5 milhão');
    expect(rotuloDoMarco(2_000_000)).toBe('2 milhões');
  });
});
