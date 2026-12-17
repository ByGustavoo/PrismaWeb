import { describe, expect, it } from 'vitest';
import { deslocamentoDoVoo } from './chegadaPeloConvite';

describe('deslocamentoDoVoo', () => {
  it('leva o começo do ano até o começo do ano no título', () => {
    const origem = { left: 450, top: 200, width: 40, height: 15 };
    const alvo = { left: 260, top: 220, width: 190, height: 80 };

    expect(deslocamentoDoVoo(origem, alvo, 4).x).toBe(-190);
  });

  it('centra o ano crescido na altura do ano no título', () => {
    const origem = { left: 450, top: 200, width: 40, height: 15 };
    const alvo = { left: 260, top: 220, width: 190, height: 80 };
    const { y } = deslocamentoDoVoo(origem, alvo, 4);

    expect(origem.top + y + (origem.height * 4) / 2).toBe(alvo.top + alvo.height / 2);
  });

  it('não sai do lugar quando o ano já está onde precisa chegar', () => {
    const caixa = { left: 100, top: 100, width: 40, height: 20 };

    expect(deslocamentoDoVoo(caixa, caixa, 1)).toEqual({ x: 0, y: 0 });
  });
});
