import { describe, expect, it } from 'vitest';
import { avancarContagem, DURACAO_DA_CONTAGEM_MS, quadrosDaContagem, valorDaContagem } from './contagem';

describe('quadrosDaContagem', () => {
  it('comeca em zero e termina exatamente no alvo', () => {
    const quadros = quadrosDaContagem(919.05);
    expect(quadros[0]).toBe(0);
    expect(quadros.at(-1)).toBe(919.05);
  });

  it('muda em todo quadro ate a chegada, sem parar nem saltar no fim', () => {
    const centavos = quadrosDaContagem(919.05).map((valor) => Math.round(valor * 100));
    const passos = centavos.slice(1).map((valor, indice) => valor - (centavos[indice] ?? 0));

    expect(Math.min(...passos)).toBeGreaterThan(0);
    expect(passos.at(-1)).toBeLessThan(100);
    passos.slice(1).forEach((passo, indice) => expect(passo).toBeLessThanOrEqual((passos[indice] ?? 0) + 1));
  });

  it('conta para baixo quando o alvo e negativo', () => {
    const quadros = quadrosDaContagem(-4366.95);
    quadros.slice(1).forEach((valor, indice) => expect(valor).toBeLessThan(quadros[indice] ?? 0));
    expect(quadros.at(-1)).toBe(-4366.95);
  });
});

describe('valorDaContagem entre dois valores', () => {
  it('parte do valor atual e respeita a duracao pedida', () => {
    expect(valorDaContagem(40, 60, 0, 350)).toBe(40);
    expect(valorDaContagem(40, 60, 175, 350)).toBe(55);
    expect(valorDaContagem(40, 60, 350, 350)).toBe(60);
  });
});

describe('avancarContagem', () => {
  it('segue o tempo do quadro e nao passa da duracao', () => {
    expect(avancarContagem(100, 16)).toBe(116);
    expect(avancarContagem(DURACAO_DA_CONTAGEM_MS - 5, 16)).toBe(DURACAO_DA_CONTAGEM_MS);
  });

  it('um quadro travado nao vira salto', () => {
    expect(avancarContagem(400, 700)).toBe(434);
  });

  it('ignora relogio que anda para tras', () => {
    expect(avancarContagem(400, -3)).toBe(400);
  });
});
