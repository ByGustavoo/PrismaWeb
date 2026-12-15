import { describe, expect, it } from 'vitest';
import type { HistoricoRecorrenteResponseDTO, RecorrenteResponseDTO } from '@/types';
import { fraseDaRecorrente, leituraDaAssinatura } from './leitura';

const HOJE = '2026-12-15';

const texto = (valor: { texto: string }) => valor.texto.replace(/\s/g, ' ');

function historico(valores: number[], extra: Partial<HistoricoRecorrenteResponseDTO> = {}): HistoricoRecorrenteResponseDTO {
  const total = valores.reduce((soma, valor) => soma + valor, 0);
  return {
    cobrancas: valores.map((valor, indice) => ({ data: `2026-${String(indice + 1).padStart(2, '0')}-07`, valor })),
    quantidade: valores.length,
    totalPago: total,
    primeiroValor: valores[0] ?? 0,
    ultimoValor: valores.at(-1) ?? 0,
    menorValor: Math.min(...valores),
    maiorValor: Math.max(...valores),
    valorMedio: total / valores.length,
    variacao: (valores.at(-1) ?? 0) - (valores[0] ?? 0),
    tendencia: 'ESTAVEL',
    ...extra,
  };
}

function recorrente(extra: Partial<RecorrenteResponseDTO> = {}): RecorrenteResponseDTO {
  return {
    id: 'r-1',
    tipo: 'DESPESA',
    descricao: 'Streaming',
    valor: 55.9,
    categoria: null,
    frequencia: 'MENSAL',
    proximoVencimento: '2027-01-07',
    idOrigem: 'c-1',
    nomeOrigem: 'Aurora',
    situacao: 'ATIVO',
    lancarAutomaticamente: true,
    assinatura: true,
    custoAnual: 670.8,
    ...extra,
  };
}

const subiuEmMarco = historico([45.9, 45.9, 55.9, 55.9], {
  mudanca: { valorAnterior: 45.9, valorAtual: 55.9, diferenca: 10, percentual: 21.79, data: '2026-03-07' },
});

describe('leituraDaAssinatura', () => {
  it('diz quando subiu e que não voltou ao valor antigo', () => {
    const leitura = leituraDaAssinatura(recorrente({ historico: subiuEmMarco }), HOJE);
    expect(leitura.texto).toBe('Subiu em Março e não voltou');
    expect(leitura.tom).toBe('negative');
  });

  it('na última cobrança, diz só quando subiu', () => {
    const recente = historico([45.9, 55.9], {
      mudanca: { valorAnterior: 45.9, valorAtual: 55.9, diferenca: 10, data: '2026-02-07' },
    });
    expect(texto(leituraDaAssinatura(recorrente({ historico: recente }), HOJE))).toBe('Subiu em Fevereiro');
  });

  it('põe o ano no mês que não é deste ano', () => {
    const antiga = historico([45.9, 55.9, 55.9], {
      mudanca: { valorAnterior: 45.9, valorAtual: 55.9, diferenca: 10, data: '2026-02-07' },
    });
    expect(texto(leituraDaAssinatura(recorrente({ historico: antiga }), '2027-01-10'))).toBe('Subiu em Fevereiro de 2026 e não voltou');
  });

  it('a queda é boa notícia', () => {
    const queda = historico([55.9, 39.9], {
      mudanca: { valorAnterior: 55.9, valorAtual: 39.9, diferenca: -16, data: '2026-02-07' },
    });
    const leitura = leituraDaAssinatura(recorrente({ historico: queda }), HOJE);
    expect(leitura.texto).toBe('Baixou em Fevereiro');
    expect(leitura.tom).toBe('positive');
  });

  it('pausada mostra quanto deixa de gastar por ano', () => {
    expect(texto(leituraDaAssinatura(recorrente({ situacao: 'PAUSADO', custoAnual: 238.8 }), HOJE))).toBe('Pausada — Economiza R$ 238,80 por ano');
  });

  it('sem histórico, com uma cobrança, sem mudança e com cobrança isolada', () => {
    expect(texto(leituraDaAssinatura(recorrente(), HOJE))).toBe('Nenhuma cobrança em 12 meses');
    expect(leituraDaAssinatura(recorrente({ historico: historico([55.9]) }), HOJE).texto).toBe('Primeira cobrança');
    expect(leituraDaAssinatura(recorrente({ historico: historico([34.9, 34.9, 34.9, 34.9]) }), HOJE).texto).toBe('Mesmo valor em 4 cobranças');
    expect(leituraDaAssinatura(recorrente({ historico: historico([55.9, 79.9, 55.9]) }), HOJE).texto).toBe('Uma cobrança fora do padrão');
  });
});

describe('fraseDaRecorrente', () => {
  it('conta a subida com o valor, o percentual, o mês e quanto pesa no ano', () => {
    expect(texto(fraseDaRecorrente(recorrente({ historico: subiuEmMarco })))).toBe(
      'Subiu R$ 10,00 (21,8%) em Março de 2026 e não voltou ao valor antigo. São R$ 120,00 a mais por ano.',
    );
  });

  it('converte o aumento pela frequência', () => {
    const trimestral = recorrente({ frequencia: 'TRIMESTRAL', valor: 30, custoAnual: 120, historico: subiuEmMarco });
    expect(texto(fraseDaRecorrente(trimestral))).toContain('São R$ 40,00 a mais por ano.');
  });

  it('na despesa que varia todo mês, mostra a faixa', () => {
    const luz = recorrente({ assinatura: false, historico: historico([180, 210.5, 195]) });
    expect(texto(fraseDaRecorrente(luz))).toBe('O valor muda de uma cobrança para outra: entre R$ 180,00 e R$ 210,50 nos últimos 12 meses.');
  });

  it('na receita, fala em recebimentos', () => {
    const salario = recorrente({ tipo: 'RECEITA', assinatura: false, historico: historico([6500, 6500]) });
    expect(texto(fraseDaRecorrente(salario))).toBe('Mesmo valor nos 2 recebimentos dos últimos 12 meses.');
    expect(texto(fraseDaRecorrente(recorrente({ tipo: 'RECEITA', assinatura: false })))).toBe(
      'Nenhum recebimento lançado nos últimos 12 meses. O histórico aparece quando o primeiro cair em Lançamentos.',
    );
  });

  it('pausada diz quanto deixa de gastar', () => {
    expect(texto(fraseDaRecorrente(recorrente({ situacao: 'PAUSADO', custoAnual: 238.8 })))).toBe(
      'Pausada — Enquanto ela não volta, você deixa de gastar R$ 238,80 por ano.',
    );
  });
});
