import type { OpcaoCompraResponseDTO, SimulacaoResponseDTO, VereditoCompra } from '@/types';
import { capitalizar, formatarRotuloMes } from '@/utils/formatacao';

export type TomResposta = 'positive' | 'warning' | 'negative' | 'neutral';

type TrechoResposta = string | number;

export interface RespostaCompra {
  titulo: string;
  tom: TomResposta;
  texto: TrechoResposta[];
  verPrevisao?: boolean;
}

export const rotuloVeredito: Record<VereditoCompra, string> = {
  CABE: 'Com folga',
  APERTADO: 'Apertado',
  NAO_CABE: 'Não dá',
};

export const tomVeredito: Record<VereditoCompra, TomResposta> = {
  CABE: 'positive',
  APERTADO: 'warning',
  NAO_CABE: 'negative',
};

export function nomeDoMes(mes: string): string {
  return capitalizar(formatarRotuloMes(mes));
}

export function semPreco(opcao: OpcaoCompraResponseDTO): boolean {
  return opcao.valorTotal === 0;
}

export function nomeDaForma(opcao: OpcaoCompraResponseDTO): string {
  if (opcao.forma === 'A_VISTA') return 'à vista';
  return opcao.parcelas === 1 ? 'em 1x no cartão' : `em ${opcao.parcelas}x`;
}

function emReais(valor: number): number {
  return Math.round(valor * 100) / 100;
}

function explicacao(opcao: OpcaoCompraResponseDTO, saldoMinimo: number): TrechoResposta[] {
  const nome = capitalizar(nomeDaForma(opcao));
  const { limite, menorSaldo } = opcao;

  if (limite && !limite.cabe) {
    return [`${nome}, a compra passa do limite do cartão em `, emReais(limite.comprometidoDepois - limite.limiteCredito), '.'];
  }
  if (opcao.veredito === 'NAO_CABE') {
    return [`${nome}, ${nomeDoMes(menorSaldo.mes)} fecharia em `, menorSaldo.saldo, '.'];
  }
  if (opcao.veredito === 'APERTADO') {
    return [
      `${nome}, ${nomeDoMes(menorSaldo.mes)} fecharia com `,
      menorSaldo.saldo,
      ', abaixo de ',
      saldoMinimo,
      ', que é o que você quer manter.',
    ];
  }
  return [`${nome}, o mês mais apertado é ${nomeDoMes(menorSaldo.mes)}, e ainda fecha com `, menorSaldo.saldo, '.'];
}

function textoDosDoisJeitos(aVista: OpcaoCompraResponseDTO, parcelado: OpcaoCompraResponseDTO): TrechoResposta[] {
  const diferenca = emReais(parcelado.valorTotal - aVista.valorTotal);
  if (diferenca === 0) {
    return [`O preço é o mesmo. ${capitalizar(nomeDaForma(parcelado))}, o dinheiro fica mais tempo na conta.`];
  }

  const maisBarata = diferenca > 0 ? aVista : parcelado;
  return [
    `${capitalizar(nomeDaForma(maisBarata))} sai `,
    Math.abs(diferenca),
    ' mais barato, e o mês mais apertado ainda fecha com ',
    maisBarata.menorSaldo.saldo,
    '.',
  ];
}

function semFolga({ saldoMinimo, menorSaldoSemCompra }: SimulacaoResponseDTO): RespostaCompra {
  const mes = nomeDoMes(menorSaldoSemCompra.mes);

  if (menorSaldoSemCompra.saldo < 0) {
    return {
      titulo: 'Sua previsão já fecha no vermelho',
      tom: 'negative',
      texto: [`Sem nenhuma compra, ${mes} fecha em `, menorSaldoSemCompra.saldo, '. Por isso não sobra nada para gastar hoje.'],
      verPrevisao: true,
    };
  }

  return {
    titulo: 'Hoje não há folga para comprar',
    tom: 'negative',
    texto: [`Sem nenhuma compra, ${mes} fecha com `, menorSaldoSemCompra.saldo, ', e você quer manter ', saldoMinimo, '.'],
    verPrevisao: true,
  };
}

function quantoDaParaGastar(simulacao: SimulacaoResponseDTO): RespostaCompra {
  const { aVista, parcelado } = simulacao;
  if (aVista.valorMaximo === 0 && (parcelado?.valorMaximo ?? 0) === 0) return semFolga(simulacao);

  return {
    titulo: 'Quanto dá para gastar hoje',
    tom: 'neutral',
    texto: [
      'À vista, até ',
      aVista.valorMaximo,
      ...(parcelado ? [`. ${capitalizar(nomeDaForma(parcelado))}, até `, parcelado.valorMaximo] : []),
      '. Digite o preço para ver o efeito em cada mês.',
    ],
  };
}

function menosApertada(opcoes: OpcaoCompraResponseDTO[]): OpcaoCompraResponseDTO | undefined {
  return opcoes
    .filter((opcao) => opcao.veredito === 'APERTADO')
    .sort((a, b) => b.menorSaldo.saldo - a.menorSaldo.saldo)[0];
}

export function respostaDaCompra(simulacao: SimulacaoResponseDTO): RespostaCompra {
  const { saldoMinimo, menorSaldoSemCompra, aVista, parcelado } = simulacao;
  if (semPreco(aVista)) return quantoDaParaGastar(simulacao);

  const opcoes = parcelado ? [aVista, parcelado] : [aVista];

  if (menorSaldoSemCompra.saldo < 0) {
    return {
      titulo: 'Já ia faltar dinheiro sem a compra',
      tom: 'negative',
      texto: [
        `${nomeDoMes(menorSaldoSemCompra.mes)} fecharia em `,
        menorSaldoSemCompra.saldo,
        ' mesmo sem ela. Comprar agora aumenta o que falta.',
      ],
    };
  }

  const comFolga = opcoes.filter((opcao) => opcao.veredito === 'CABE');
  const unica = comFolga[0];

  if (parcelado && comFolga.length === 2) {
    return { titulo: 'Pode comprar dos dois jeitos', tom: 'positive', texto: textoDosDoisJeitos(aVista, parcelado) };
  }
  if (unica) {
    const outra = opcoes.find((opcao) => opcao !== unica);
    return { titulo: `Pode comprar ${nomeDaForma(unica)}`, tom: 'positive', texto: explicacao(outra ?? unica, saldoMinimo) };
  }

  const apertada = menosApertada(opcoes);
  if (apertada) {
    return { titulo: 'Pode, mas fica apertado', tom: 'warning', texto: explicacao(apertada, saldoMinimo) };
  }

  return {
    titulo: 'Melhor não comprar agora',
    tom: 'negative',
    texto: opcoes.flatMap((opcao, indice) => [...(indice > 0 ? [' '] : []), ...explicacao(opcao, saldoMinimo)]),
  };
}
