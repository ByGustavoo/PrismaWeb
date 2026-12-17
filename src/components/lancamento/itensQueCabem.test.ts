import { describe, expect, it } from 'vitest';
import { itensQueCabem } from './itensQueCabem';

describe('itensQueCabem', () => {
  it('na tabela desconta o cabeçalho e conta as linhas inteiras', () => {
    expect(itensQueCabem({ disponivel: 257, cabecalho: 35, item: 53, espaco: 0 }, 8)).toBe(4);
    expect(itensQueCabem({ disponivel: 337, cabecalho: 35, item: 53, espaco: 0 }, 8)).toBe(5);
  });

  it('nos cartões conta o espaço entre eles, mas não depois do último', () => {
    expect(itensQueCabem({ disponivel: 358, cabecalho: 0, item: 114, espaco: 8 }, 4)).toBe(3);
    expect(itensQueCabem({ disponivel: 480, cabecalho: 0, item: 114, espaco: 8 }, 4)).toBe(4);
  });

  it('nunca passa do máximo da página', () => {
    expect(itensQueCabem({ disponivel: 900, cabecalho: 35, item: 53, espaco: 0 }, 8)).toBe(8);
  });

  it('mostra ao menos um item, mesmo sem espaço', () => {
    expect(itensQueCabem({ disponivel: 20, cabecalho: 35, item: 53, espaco: 0 }, 8)).toBe(1);
  });

  it('a altura exata de uma linha a mais conta como cabendo', () => {
    expect(itensQueCabem({ disponivel: 35 + 53 * 6, cabecalho: 35, item: 53, espaco: 0 }, 8)).toBe(6);
    expect(itensQueCabem({ disponivel: 35 + 53 * 6 - 0.3, cabecalho: 35, item: 53, espaco: 0 }, 8)).toBe(6);
  });

  it('sem medida da linha, fica no máximo', () => {
    expect(itensQueCabem({ disponivel: 300, cabecalho: 35, item: 0, espaco: 0 }, 8)).toBe(8);
  });
});
