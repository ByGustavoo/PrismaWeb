import { describe, expect, it } from 'vitest';
import type { OpcaoCompraResponseDTO, SimulacaoResponseDTO } from '@/types';
import { respostaDaCompra } from './resposta';

const aVista: OpcaoCompraResponseDTO = {
  forma: 'A_VISTA',
  veredito: 'CABE',
  valorTotal: 3600,
  primeiroPagamento: '2026-12-13',
  ultimoPagamento: '2026-12-13',
  menorSaldo: { mes: '2027-03', saldo: 2100 },
  valorMaximo: 4700,
};

const parcelado: OpcaoCompraResponseDTO = {
  forma: 'PARCELADO',
  veredito: 'CABE',
  valorTotal: 4000,
  parcelas: 10,
  valorParcela: 400,
  primeiroPagamento: '2027-01-05',
  ultimoPagamento: '2027-10-05',
  menorSaldo: { mes: '2027-03', saldo: 3100 },
  valorMaximo: 5500,
  limite: { limiteCredito: 8000, comprometidoAntes: 2500, comprometidoDepois: 6500, cabe: true },
};

const simulacaoBase: SimulacaoResponseDTO = {
  saldoAtual: 5200,
  saldoMinimo: 1000,
  menorSaldoSemCompra: { mes: '2027-03', saldo: 4300 },
  aVista,
  meses: [],
};

function simulacao(mudancas: Partial<SimulacaoResponseDTO>): SimulacaoResponseDTO {
  return { ...simulacaoBase, parcelado, ...mudancas };
}

describe('respostaDaCompra', () => {
  it('mostra a economia quando dá para comprar dos dois jeitos', () => {
    const resposta = respostaDaCompra(simulacao({}));
    expect(resposta.titulo).toBe('Pode comprar dos dois jeitos');
    expect(resposta.texto).toEqual(['À vista sai ', 400, ' mais barato, e o mês mais apertado ainda fecha com ', 2100, '.']);
  });

  it('não fala em economia quando o preço é o mesmo', () => {
    const resposta = respostaDaCompra(simulacao({ parcelado: { ...parcelado, valorTotal: 3600 } }));
    expect(resposta.texto.join('')).toBe('O preço é o mesmo. Em 10x, o dinheiro fica mais tempo na conta.');
  });

  it('aponta a única forma com folga e explica por que a outra não serve', () => {
    const apertada: OpcaoCompraResponseDTO = { ...aVista, veredito: 'APERTADO', menorSaldo: { mes: '2027-03', saldo: 700 } };
    const resposta = respostaDaCompra(simulacao({ aVista: apertada }));
    expect(resposta.titulo).toBe('Pode comprar em 10x');
    expect(resposta.texto.join('')).toBe('À vista, Março de 2027 fecharia com 700, abaixo de 1000, que é o que você quer manter.');
  });

  it('explica o limite estourado antes do saldo', () => {
    const semLimite: OpcaoCompraResponseDTO = {
      ...parcelado,
      veredito: 'NAO_CABE',
      limite: { limiteCredito: 5000, comprometidoAntes: 2978.9, comprometidoDepois: 6978.9, cabe: false },
    };
    const resposta = respostaDaCompra(simulacao({ parcelado: semLimite }));
    expect(resposta.titulo).toBe('Pode comprar à vista');
    expect(resposta.texto).toEqual(['Em 10x, a compra passa do limite do cartão em ', 1978.9, '.']);
  });

  it('escolhe a forma menos apertada quando nenhuma tem folga', () => {
    const resposta = respostaDaCompra(
      simulacao({
        aVista: { ...aVista, veredito: 'APERTADO', menorSaldo: { mes: '2027-03', saldo: 200 } },
        parcelado: { ...parcelado, veredito: 'APERTADO', menorSaldo: { mes: '2027-04', saldo: 900 } },
      }),
    );
    expect(resposta.tom).toBe('warning');
    expect(resposta.texto[0]).toBe('Em 10x, Abril de 2027 fecharia com ');
  });

  it('não culpa a compra quando o saldo já ficaria negativo', () => {
    const resposta = respostaDaCompra(simulacao({ menorSaldoSemCompra: { mes: '2027-02', saldo: -150 } }));
    expect(resposta.titulo).toBe('Já ia faltar dinheiro sem a compra');
    expect(resposta.texto[0]).toBe('Fevereiro de 2027 fecharia em ');
  });

  it('diz quanto dá para gastar enquanto não há preço', () => {
    const resposta = respostaDaCompra(
      simulacao({ aVista: { ...aVista, valorTotal: 0 }, parcelado: { ...parcelado, valorTotal: 0, valorParcela: 0 } }),
    );
    expect(resposta.tom).toBe('neutral');
    expect(resposta.texto).toEqual(['À vista, até ', 4700, '. Em 10x, até ', 5500, '. Digite o preço para ver o efeito em cada mês.']);
  });

  it('avisa que não há folga quando não dá para gastar nada', () => {
    const resposta = respostaDaCompra({
      ...simulacaoBase,
      menorSaldoSemCompra: { mes: '2027-03', saldo: 600 },
      aVista: { ...aVista, valorTotal: 0, valorMaximo: 0 },
    });
    expect(resposta.titulo).toBe('Hoje não há folga para comprar');
    expect(resposta.texto.join('')).toBe('Sem nenhuma compra, Março de 2027 fecha com 600, e você quer manter 1000.');
    expect(resposta.verPrevisao).toBe(true);
  });

  it('diz que a previsão já fecha no vermelho quando falta dinheiro mesmo sem compra', () => {
    const resposta = respostaDaCompra({
      ...simulacaoBase,
      menorSaldoSemCompra: { mes: '2027-05', saldo: -4366.95 },
      aVista: { ...aVista, valorTotal: 0, valorMaximo: 0 },
    });
    expect(resposta.titulo).toBe('Sua previsão já fecha no vermelho');
    expect(resposta.tom).toBe('negative');
    expect(resposta.texto.join('')).toBe('Sem nenhuma compra, Maio de 2027 fecha em -4366.95. Por isso não sobra nada para gastar hoje.');
    expect(resposta.verPrevisao).toBe(true);
  });

  it('responde só com a compra à vista quando não há cartão', () => {
    const negativa: OpcaoCompraResponseDTO = { ...aVista, veredito: 'NAO_CABE', menorSaldo: { mes: '2027-03', saldo: -50 } };
    const resposta = respostaDaCompra({ ...simulacaoBase, aVista: negativa });
    expect(resposta.titulo).toBe('Melhor não comprar agora');
    expect(resposta.texto).toEqual(['À vista, Março de 2027 fecharia em ', -50, '.']);
  });
});
