import { ehAcaoPorQuantidade, rotuloQuantidadeAcoes } from '@/constants/investimento/investimento';
import type { AcaoPorQuantidade } from '@/constants/investimento/investimento';
import { limitesTexto } from '@/constants/validacao';
import type { ErrosCampos } from '@/hooks/useValidacaoFormulario';
import type {
  AporteInvestimentoRequestDTO,
  ContaResponseDTO,
  CotacaoAcaoRequestDTO,
  InvestimentoResponseDTO,
  NegociacaoAcaoRequestDTO,
  ResgateInvestimentoRequestDTO,
  SaldoInvestimentoRequestDTO,
} from '@/types';
import { hojeISO } from '@/utils/data';
import { formatarDataNumerica, formatarMoeda, interpretarEntradaValor } from '@/utils/formatacao';
import { erroData, erroQuantidadeInteira, erroTexto, erroValor } from '@/utils/validacao';
import { custoDaCompra, custoDasVendidas, precoMedio, valorDaVenda } from './calculoAcoes';
import { OPCAO_SEM_CONTA } from './contaMovimentacao';

export type AcaoRegistroInvestimento = 'aporte' | 'resgate' | 'saldo';

export interface FormularioRegistro {
  valor: string;
  quantidade: string;
  taxas: string;
  data: string;
  idConta: string;
  descricao: string;
}

interface TextoAcao {
  segmento: string;
  dica: string;
  valor: string;
  botao: string;
  data: string;
}

export interface GravadoresRegistro {
  aoRegistrarAporte: (investment: InvestimentoResponseDTO, payload: AporteInvestimentoRequestDTO) => Promise<boolean>;
  aoRegistrarResgate: (investment: InvestimentoResponseDTO, payload: ResgateInvestimentoRequestDTO) => Promise<boolean>;
  aoAtualizarSaldo: (investment: InvestimentoResponseDTO, payload: SaldoInvestimentoRequestDTO) => Promise<boolean>;
  aoRegistrarCompra: (share: AcaoPorQuantidade, payload: NegociacaoAcaoRequestDTO) => Promise<boolean>;
  aoRegistrarVenda: (share: AcaoPorQuantidade, payload: NegociacaoAcaoRequestDTO) => Promise<boolean>;
  aoRegistrarCotacao: (share: AcaoPorQuantidade, payload: CotacaoAcaoRequestDTO) => Promise<boolean>;
}

export interface PreviasRegistro {
  aporte: { saldo: number; aportado: number } | null;
  resgate: { saldo: number; aportado: number } | null;
  saldo: number | null;
  compra: { total: number; quantity: number; averagePrice: number } | null;
  venda: { received: number; result: number; remaining: number } | null;
  cotacao: { balance: number; difference: number } | null;
}

interface ValoresDigitados {
  valor: number | undefined;
  quantidade: number | undefined;
  taxas: number;
}

interface CamposOpcionais {
  idConta?: string;
  descricao?: string;
}

export const ordemDasAcoes: AcaoRegistroInvestimento[] = ['aporte', 'resgate', 'saldo'];

const textoPorValor: Record<AcaoRegistroInvestimento, TextoAcao> = {
  aporte: {
    segmento: 'Aportar',
    dica: 'Dinheiro novo que você colocou. Soma no saldo e no total aportado; não conta como rendimento.',
    valor: 'Valor do aporte',
    botao: 'Adicionar',
    data: 'Informe a data do aporte!',
  },
  resgate: {
    segmento: 'Resgatar',
    dica: 'Dinheiro que você tirou. Sai do saldo e do total aportado na mesma proporção, então a rentabilidade não muda.',
    valor: 'Valor do resgate',
    botao: 'Resgatar',
    data: 'Informe a data do resgate!',
  },
  saldo: {
    segmento: 'Atualizar saldo',
    dica: 'O saldo que a instituição mostra hoje. A diferença para o saldo anterior vira rendimento.',
    valor: 'Saldo atual',
    botao: 'Atualizar',
    data: 'Informe a data do saldo!',
  },
};

const textoPorQuantidade: Record<AcaoRegistroInvestimento, TextoAcao> = {
  aporte: {
    segmento: 'Comprar',
    dica: 'Ações que você comprou. A quantidade e o total investido sobem, e o preço pago vira a cotação.',
    valor: 'Preço por ação',
    botao: 'Comprar',
    data: 'Informe a data da compra!',
  },
  resgate: {
    segmento: 'Vender',
    dica: 'Ações que você vendeu. O total investido cai pelo preço médio das vendidas, e o preço da venda vira a cotação.',
    valor: 'Preço de venda',
    botao: 'Vender',
    data: 'Informe a data da venda!',
  },
  saldo: {
    segmento: 'Atualizar cotação',
    dica: 'O preço de uma ação hoje, como aparece na corretora. O saldo passa a ser a quantidade vezes a cotação.',
    valor: 'Cotação de hoje',
    botao: 'Atualizar',
    data: 'Informe a data da cotação!',
  },
};

const placeholderDescricaoPorValor: Record<AcaoRegistroInvestimento, string> = {
  aporte: 'Salário, 13º, bônus...',
  resgate: 'Conserto do carro, viagem...',
  saldo: 'Extrato, app do banco...',
};

const placeholderDescricaoPorQuantidade: Record<AcaoRegistroInvestimento, string> = {
  aporte: 'Aproveitando a queda...',
  resgate: 'Realizando lucro...',
  saldo: 'Home broker, app da corretora...',
};

export function textosDoRegistro(porQuantidade: boolean): Record<AcaoRegistroInvestimento, TextoAcao> {
  return porQuantidade ? textoPorQuantidade : textoPorValor;
}

export function placeholderDescricao(porQuantidade: boolean, action: AcaoRegistroInvestimento): string {
  return (porQuantidade ? placeholderDescricaoPorQuantidade : placeholderDescricaoPorValor)[action];
}

export function formularioVazio(): FormularioRegistro {
  return { valor: '', quantidade: '', taxas: '', data: hojeISO(), idConta: OPCAO_SEM_CONTA, descricao: '' };
}

function aportadoDepoisDoResgate(investment: InvestimentoResponseDTO, amount: number): number {
  if (investment.valorAtual <= 0 || amount >= investment.valorAtual) return 0;
  return investment.aportado * ((investment.valorAtual - amount) / investment.valorAtual);
}

function limiteDaVenda(share: AcaoPorQuantidade): string {
  return share.quantidade === 1 ? 'da 1 ação' : `das ${rotuloQuantidadeAcoes(share.quantidade)}`;
}

function erroDoValorPorAcao(valor: string, action: AcaoRegistroInvestimento): string | undefined {
  if (action === 'aporte') {
    return erroValor(valor, { sujeito: 'O valor do aporte', ausente: 'Informe o valor do aporte!', sinal: 'positive' });
  }
  if (action === 'resgate') {
    return erroValor(valor, { sujeito: 'O valor do resgate', ausente: 'Informe o valor do resgate!', sinal: 'positive' });
  }
  return erroValor(valor, { sujeito: 'O saldo atual', ausente: 'Informe o saldo que a instituição mostra hoje!', sinal: 'non-negative' });
}

function validarPorValor(
  form: FormularioRegistro,
  action: AcaoRegistroInvestimento,
  investment: InvestimentoResponseDTO | undefined,
): ErrosCampos<FormularioRegistro> {
  const errors: ErrosCampos<FormularioRegistro> = { valor: erroDoValorPorAcao(form.valor, action) };

  const amount = interpretarEntradaValor(form.valor);
  if (!errors.valor && action === 'resgate' && investment && amount !== undefined && amount > investment.valorAtual) {
    errors.valor = `O resgate não pode passar do saldo atual, de ${formatarMoeda(investment.valorAtual)}!`;
  }

  return errors;
}

function errosDaNegociacao(form: FormularioRegistro, compra: boolean): ErrosCampos<FormularioRegistro> {
  return {
    quantidade: erroQuantidadeInteira(form.quantidade, compra ? 'Informe quantas ações você comprou!' : 'Informe quantas ações você vendeu!'),
    valor: erroValor(form.valor, {
      sujeito: compra ? 'O preço por ação' : 'O preço de venda',
      ausente: compra ? 'Informe o preço pago por ação!' : 'Informe o preço de venda por ação!',
      sinal: 'positive',
    }),
    taxas: form.taxas.trim() ? erroValor(form.taxas, { sujeito: 'As taxas', ausente: '', sinal: 'non-negative' }) : undefined,
  };
}

function conferirLimitesDaVenda(
  errors: ErrosCampos<FormularioRegistro>,
  form: FormularioRegistro,
  share: AcaoPorQuantidade,
): ErrosCampos<FormularioRegistro> {
  const quantity = Number(form.quantidade);
  if (!errors.quantidade && quantity > share.quantidade) {
    errors.quantidade = `A venda não pode passar ${limiteDaVenda(share)} que você tem!`;
  }

  const price = interpretarEntradaValor(form.valor);
  const fees = interpretarEntradaValor(form.taxas) ?? 0;
  if (!errors.quantidade && !errors.valor && !errors.taxas && price !== undefined && valorDaVenda(quantity, price, fees) <= 0) {
    errors.taxas = 'As taxas não podem passar do valor da venda!';
  }

  return errors;
}

function validarPorQuantidade(
  form: FormularioRegistro,
  action: AcaoRegistroInvestimento,
  share: AcaoPorQuantidade,
): ErrosCampos<FormularioRegistro> {
  if (action === 'saldo') {
    return { valor: erroValor(form.valor, { sujeito: 'A cotação', ausente: 'Informe a cotação de hoje!', sinal: 'positive' }) };
  }

  const errors = errosDaNegociacao(form, action === 'aporte');
  return action === 'aporte' ? errors : conferirLimitesDaVenda(errors, form, share);
}

function erroDaData(
  data: string,
  action: AcaoRegistroInvestimento,
  investment: InvestimentoResponseDTO | undefined,
): string | undefined {
  const ausente = textosDoRegistro(investment !== undefined && ehAcaoPorQuantidade(investment))[action].data;
  const erro = erroData(data, { sujeito: 'A data', ausente, aceitaFuturo: false });

  if (erro) return erro;
  if (investment && data < investment.dataAtualizacao) {
    return `A data não pode ser anterior à última atualização, de ${formatarDataNumerica(investment.dataAtualizacao)}!`;
  }
  return undefined;
}

export function validarRegistro(
  form: FormularioRegistro,
  action: AcaoRegistroInvestimento,
  investment: InvestimentoResponseDTO | undefined,
): ErrosCampos<FormularioRegistro> {
  const errors =
    investment && ehAcaoPorQuantidade(investment)
      ? validarPorQuantidade(form, action, investment)
      : validarPorValor(form, action, investment);

  errors.descricao = erroTexto(form.descricao, { sujeito: 'A descrição', maximo: limitesTexto.descricao });

  const errorDate = erroDaData(form.data, action, investment);
  if (errorDate) errors.data = errorDate;

  return errors;
}

function valoresDigitados(form: FormularioRegistro): ValoresDigitados {
  return {
    valor: interpretarEntradaValor(form.valor),
    quantidade: /^\d+$/.test(form.quantidade) ? Number(form.quantidade) : undefined,
    taxas: interpretarEntradaValor(form.taxas) ?? 0,
  };
}

function previasPorValor(
  action: AcaoRegistroInvestimento,
  investment: InvestimentoResponseDTO,
  valor: number | undefined,
): Pick<PreviasRegistro, 'aporte' | 'resgate' | 'saldo'> {
  const positivo = valor !== undefined && valor > 0;

  return {
    saldo: action === 'saldo' && valor !== undefined ? valor - investment.valorAtual : null,
    aporte:
      action === 'aporte' && positivo
        ? { saldo: investment.valorAtual + valor, aportado: investment.aportado + valor }
        : null,
    resgate:
      action === 'resgate' && positivo && valor <= investment.valorAtual
        ? { saldo: investment.valorAtual - valor, aportado: aportadoDepoisDoResgate(investment, valor) }
        : null,
  };
}

function previaDaCompra(share: AcaoPorQuantidade, quantidade: number, preco: number, taxas: number): PreviasRegistro['compra'] {
  const total = custoDaCompra(quantidade, preco, taxas);
  const quantity = share.quantidade + quantidade;
  return { total, quantity, averagePrice: precoMedio(share.aportado + total, quantity) };
}

function previaDaVenda(share: AcaoPorQuantidade, quantidade: number, preco: number, taxas: number): PreviasRegistro['venda'] {
  if (quantidade > share.quantidade) return null;
  const received = valorDaVenda(quantidade, preco, taxas);
  return { received, result: received - custoDasVendidas(share, quantidade), remaining: share.quantidade - quantidade };
}

function previaDaCotacao(share: AcaoPorQuantidade, cotacao: number): PreviasRegistro['cotacao'] {
  const balance = Math.round(share.quantidade * cotacao * 100) / 100;
  return { balance, difference: balance - share.valorAtual };
}

function previasPorQuantidade(
  action: AcaoRegistroInvestimento,
  share: AcaoPorQuantidade,
  { valor, quantidade, taxas }: ValoresDigitados,
): Pick<PreviasRegistro, 'compra' | 'venda' | 'cotacao'> {
  const negociacaoPronta = quantidade !== undefined && quantidade > 0 && valor !== undefined && valor > 0 && taxas >= 0;

  return {
    compra: negociacaoPronta && action === 'aporte' ? previaDaCompra(share, quantidade, valor, taxas) : null,
    venda: negociacaoPronta && action === 'resgate' ? previaDaVenda(share, quantidade, valor, taxas) : null,
    cotacao: action === 'saldo' && valor !== undefined && valor > 0 ? previaDaCotacao(share, valor) : null,
  };
}

export function calcularPrevias(
  form: FormularioRegistro,
  action: AcaoRegistroInvestimento,
  investment: InvestimentoResponseDTO | undefined,
): PreviasRegistro {
  const vazias: PreviasRegistro = { aporte: null, resgate: null, saldo: null, compra: null, venda: null, cotacao: null };
  if (!investment) return vazias;

  const digitados = valoresDigitados(form);
  if (ehAcaoPorQuantidade(investment)) return { ...vazias, ...previasPorQuantidade(action, investment, digitados) };
  return { ...vazias, ...previasPorValor(action, investment, digitados.valor) };
}

function camposOpcionais(conta: ContaResponseDTO | undefined, descricao: string): CamposOpcionais {
  return {
    ...(conta ? { idConta: conta.id } : {}),
    ...(descricao ? { descricao } : {}),
  };
}

function gravarNegociacao(
  share: AcaoPorQuantidade,
  form: FormularioRegistro,
  action: AcaoRegistroInvestimento,
  opcionais: CamposOpcionais,
  gravadores: GravadoresRegistro,
): Promise<boolean> {
  const amount = interpretarEntradaValor(form.valor) ?? 0;

  if (action === 'saldo') {
    return gravadores.aoRegistrarCotacao(share, {
      cotacao: amount,
      data: form.data,
      ...(opcionais.descricao ? { descricao: opcionais.descricao } : {}),
    });
  }

  const fees = interpretarEntradaValor(form.taxas);
  const payload: NegociacaoAcaoRequestDTO = {
    quantidade: Number(form.quantidade),
    precoUnitario: amount,
    ...(fees !== undefined && fees > 0 ? { taxas: fees } : {}),
    data: form.data,
    ...opcionais,
  };
  return action === 'aporte' ? gravadores.aoRegistrarCompra(share, payload) : gravadores.aoRegistrarVenda(share, payload);
}

function gravarPorValor(
  investment: InvestimentoResponseDTO,
  form: FormularioRegistro,
  action: AcaoRegistroInvestimento,
  opcionais: CamposOpcionais,
  gravadores: GravadoresRegistro,
): Promise<boolean> {
  const amount = interpretarEntradaValor(form.valor) ?? 0;
  const movement = { valor: amount, data: form.data, ...opcionais };

  if (action === 'aporte') return gravadores.aoRegistrarAporte(investment, movement);
  if (action === 'resgate') return gravadores.aoRegistrarResgate(investment, movement);
  return gravadores.aoAtualizarSaldo(investment, {
    valorAtual: amount,
    data: form.data,
    ...(opcionais.descricao ? { descricao: opcionais.descricao } : {}),
  });
}

export function gravarRegistro(
  investment: InvestimentoResponseDTO,
  form: FormularioRegistro,
  action: AcaoRegistroInvestimento,
  conta: ContaResponseDTO | undefined,
  gravadores: GravadoresRegistro,
): Promise<boolean> {
  const opcionais = camposOpcionais(conta, form.descricao.trim());

  return ehAcaoPorQuantidade(investment)
    ? gravarNegociacao(investment, form, action, opcionais, gravadores)
    : gravarPorValor(investment, form, action, opcionais, gravadores);
}
