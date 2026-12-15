import { describe, expect, it } from 'vitest';
import type { GastoCategoriaResponseDTO, RelatorioResponseDTO, TokenCor } from '@/types';
import { geometriaDoMapa, montarMapaDoDinheiro } from './montagemDoMapa';
import type { MapaDoDinheiro, MedidasDoMapa } from './montagemDoMapa';

function categoria(nome: string, valor: number, tipo: 'RECEITA' | 'DESPESA', token: TokenCor = 1): GastoCategoriaResponseDTO {
  return { categoria: { id: `cat-${nome}`, nome, tipo, tokenCor: token }, valor, participacao: 0 };
}

const variacao = { percentual: 0, diferenca: 0, tendencia: 'ESTAVEL' as const };

function relatorio(parcial: Partial<RelatorioResponseDTO>): RelatorioResponseDTO {
  return {
    dataInicial: '2026-10-01',
    dataFinal: '2026-12-15',
    receitas: 0,
    despesas: 0,
    resultado: 0,
    investidoNoPeriodo: 0,
    variacaoReceitas: variacao,
    variacaoDespesas: variacao,
    quantidadeLancamentos: 1,
    despesasPorCategoria: [],
    receitasPorCategoria: [],
    fluxoCaixa: [],
    despesasPorOrigem: [],
    historicoSaldo: [],
    patrimonio: [],
    ...parcial,
  };
}

const soma = (valores: number[]) => Math.round(valores.reduce((total, valor) => total + valor, 0) * 100) / 100;
const somaDe = (mapa: MapaDoDinheiro, lado: 'entradas' | 'saidas') => soma(mapa[lado].map((no) => no.valor));

const medidas: MedidasDoMapa = {
  alturaAlvo: 440,
  vaoEntradas: 24,
  folgaSaidas: 12,
  linhaMinimaSaidas: 58,
  vaoAntesDoQueFicou: 20,
  alturaMinimaNo: 3,
  distanciaRotulosEntradas: 46,
};

describe('montarMapaDoDinheiro', () => {
  it('fecha os dois lados num mês em que sobrou, com o investido antes do que sobrou', () => {
    const mapa = montarMapaDoDinheiro(
      relatorio({
        receitas: 6200,
        despesas: 4000,
        investidoNoPeriodo: 900,
        receitasPorCategoria: [categoria('Salário', 6200, 'RECEITA')],
        despesasPorCategoria: [categoria('Moradia', 2500, 'DESPESA'), categoria('Mercado', 1500, 'DESPESA')],
      }),
    );

    expect(mapa).not.toBeNull();
    if (!mapa) return;
    expect(mapa.total).toBe(6200);
    expect(somaDe(mapa, 'entradas')).toBe(somaDe(mapa, 'saidas'));
    expect(mapa.saidas.map((no) => no.nome)).toEqual(['Mercado', 'Moradia', 'Investido', 'Sobrou']);
    expect(mapa.saidas.at(-1)?.valor).toBe(1300);
  });

  it('mostra "Saiu do saldo" à esquerda quando saiu mais do que entrou, e não existe "Sobrou"', () => {
    const mapa = montarMapaDoDinheiro(
      relatorio({
        receitas: 3000,
        despesas: 3400,
        investidoNoPeriodo: 200,
        receitasPorCategoria: [categoria('Salário', 3000, 'RECEITA')],
        despesasPorCategoria: [categoria('Moradia', 3400, 'DESPESA')],
      }),
    );

    if (!mapa) throw new Error('mapa vazio');
    expect(mapa.entradas.map((no) => [no.nome, no.valor])).toEqual([
      ['Salário', 3000],
      ['Saiu do saldo', 600],
    ]);
    expect(mapa.saidas.some((no) => no.tipo === 'sobrou')).toBe(false);
    expect(somaDe(mapa, 'entradas')).toBe(somaDe(mapa, 'saidas'));
  });

  it('fecha os dois lados num período sem receita', () => {
    const mapa = montarMapaDoDinheiro(relatorio({ despesas: 120, despesasPorCategoria: [categoria('Mercado', 120, 'DESPESA')] }));

    if (!mapa) throw new Error('mapa vazio');
    expect(mapa.entradas.map((no) => no.tipo)).toEqual(['saiuDoSaldo']);
    expect(somaDe(mapa, 'entradas')).toBe(120);
    expect(somaDe(mapa, 'saidas')).toBe(120);
  });

  it('leva o investido negativo para a esquerda como "Resgatado"', () => {
    const mapa = montarMapaDoDinheiro(
      relatorio({
        receitas: 1000,
        despesas: 1500,
        investidoNoPeriodo: -800,
        receitasPorCategoria: [categoria('Salário', 1000, 'RECEITA')],
        despesasPorCategoria: [categoria('Moradia', 1500, 'DESPESA')],
      }),
    );

    if (!mapa) throw new Error('mapa vazio');
    expect(mapa.entradas.map((no) => [no.nome, no.valor])).toEqual([
      ['Salário', 1000],
      ['Resgatado', 800],
    ]);
    expect(mapa.saidas.map((no) => [no.nome, no.valor])).toEqual([
      ['Moradia', 1500],
      ['Sobrou', 300],
    ]);
  });

  it('põe os gastos da menor parte para a maior, com "Outras categorias" pelo valor dela', () => {
    const nomes = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I'];
    const valores = [900, 800, 700, 600, 500, 400, 300, 120, 110];
    const despesas = nomes.map((nome, indice) => categoria(nome, valores[indice] ?? 0, 'DESPESA'));
    const mapa = montarMapaDoDinheiro(
      relatorio({ receitas: 6000, despesas: soma(valores), investidoNoPeriodo: 100, receitasPorCategoria: [categoria('Salário', 6000, 'RECEITA')], despesasPorCategoria: despesas }),
    );

    expect(mapa?.saidas.map((no) => no.nome)).toEqual(['Outras categorias', 'G', 'F', 'E', 'D', 'C', 'B', 'A', 'Investido', 'Sobrou']);
  });

  it('junta em "Outras categorias" o que tem menos de 5% do que entrou', () => {
    const despesas = [categoria('A', 3000, 'DESPESA'), categoria('B', 2000, 'DESPESA'), categoria('C', 400, 'DESPESA'), categoria('D', 300, 'DESPESA'), categoria('E', 200, 'DESPESA')];
    const mapa = montarMapaDoDinheiro(relatorio({ receitas: 10000, despesas: 5900, receitasPorCategoria: [categoria('Salário', 10000, 'RECEITA')], despesasPorCategoria: despesas }));

    if (!mapa) throw new Error('mapa vazio');
    const outras = mapa.saidas.find((no) => no.tipo === 'outras');
    expect(mapa.saidas.map((no) => no.nome)).toEqual(['Outras categorias', 'B', 'A', 'Sobrou']);
    expect(outras?.itens?.map((item) => item.nome)).toEqual(['C', 'D', 'E']);
    expect(outras?.valor).toBe(900);
  });

  it('não cria "Outras categorias" quando só uma fica abaixo de 5%', () => {
    const despesas = [categoria('A', 600, 'DESPESA'), categoria('B', 300, 'DESPESA'), categoria('C', 40, 'DESPESA')];
    const mapa = montarMapaDoDinheiro(relatorio({ receitas: 1000, despesas: 940, receitasPorCategoria: [categoria('Salário', 1000, 'RECEITA')], despesasPorCategoria: despesas }));

    expect(mapa?.saidas.some((no) => no.tipo === 'outras')).toBe(false);
    expect(mapa?.saidas.map((no) => no.nome)).toEqual(['C', 'B', 'A', 'Sobrou']);
  });

  it('põe em "Sem categoria" o que entrou ou saiu sem categoria', () => {
    const mapa = montarMapaDoDinheiro(
      relatorio({
        receitas: 1000,
        despesas: 400,
        receitasPorCategoria: [categoria('Salário', 900, 'RECEITA')],
        despesasPorCategoria: [categoria('Moradia', 300, 'DESPESA')],
      }),
    );

    if (!mapa) throw new Error('mapa vazio');
    expect(mapa.entradas.find((no) => no.tipo === 'semCategoria')?.valor).toBe(100);
    expect(mapa.saidas.find((no) => no.tipo === 'semCategoria')?.valor).toBe(100);
    expect(somaDe(mapa, 'entradas')).toBe(somaDe(mapa, 'saidas'));
  });

  it('não monta mapa quando nada entrou nem saiu', () => {
    expect(montarMapaDoDinheiro(relatorio({}))).toBeNull();
  });
});

describe('geometriaDoMapa', () => {
  const mapa = montarMapaDoDinheiro(
    relatorio({
      receitas: 21050,
      despesas: 17798.5,
      investidoNoPeriodo: 1500,
      receitasPorCategoria: [categoria('Salário', 21045, 'RECEITA'), categoria('Rendimento', 5, 'RECEITA')],
      despesasPorCategoria: [categoria('Moradia', 17793.5, 'DESPESA'), categoria('Taxa', 5, 'DESPESA')],
    }),
  );

  it('mantém visível uma categoria de R$ 5,00, com uma linha inteira para o rótulo dela', () => {
    if (!mapa) throw new Error('mapa vazio');
    const geometria = geometriaDoMapa(mapa, medidas);
    const taxa = geometria.saidas.find((no) => no.nome === 'Taxa');
    const rotulos = geometria.saidas.map((no) => no.rotulo);

    expect(taxa && taxa.y1 - taxa.y0).toBeGreaterThanOrEqual(medidas.alturaMinimaNo);
    rotulos.slice(1).forEach((rotulo, indice) => expect(rotulo - (rotulos[indice] ?? 0)).toBeGreaterThanOrEqual(medidas.linhaMinimaSaidas - 0.001));
  });

  it('não passa da altura e liga as faixas ao nó do meio sem sobra', () => {
    if (!mapa) throw new Error('mapa vazio');
    const geometria = geometriaDoMapa(mapa, medidas);
    const ultimaSaida = geometria.saidas.at(-1);
    const ultimaEntrada = geometria.entradas.at(-1);

    expect(Math.max(...geometria.saidas.map((no) => no.y1))).toBeLessThanOrEqual(geometria.altura);
    expect(Math.min(...geometria.saidas.map((no) => no.y0))).toBeGreaterThanOrEqual(0);
    expect(ultimaSaida?.centro1).toBeCloseTo(geometria.centro1, 6);
    expect(ultimaEntrada?.centro1).toBeCloseTo(geometria.centro1, 6);
  });
});
