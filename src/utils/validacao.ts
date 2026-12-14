import {
  CASAS_DECIMAIS_MAXIMAS_VALOR,
  DATA_MAXIMA,
  DIGITOS_INTEIROS_MAXIMOS_VALOR,
  DIGITOS_MAXIMOS_QUANTIDADE_ACOES,
  PADRAO_CODIGO_ACAO,
  TAMANHO_MINIMO_TEXTO,
} from '@/constants/validacao';
import { hojeISO } from './data';
import { interpretarEntradaValor } from './formatacao';

export function tamanhoTexto(value: string): number {
  return value.trim().length;
}

interface RegraTexto {
  sujeito: string;
  ausente?: string;
  maximo: number;
  minimo?: number;
}

export function erroTexto(value: string, { sujeito, ausente, maximo, minimo = TAMANHO_MINIMO_TEXTO }: RegraTexto): string | undefined {
  const length = tamanhoTexto(value);

  if (length === 0) return ausente;
  if (length > maximo) return `${sujeito} pode ter no máximo ${maximo} caracteres!`;
  if (ausente && length < minimo) return `${sujeito} precisa ter pelo menos ${minimo} caracteres!`;
  return undefined;
}

interface RegraValor {
  sujeito: string;
  ausente: string;
  sinal: 'positive' | 'non-negative' | 'any';
}

export function erroValor(raw: string, { sujeito, ausente, sinal }: RegraValor): string | undefined {
  if (!raw.trim()) return ausente;

  const value = interpretarEntradaValor(raw);
  if (value === undefined) return `${sujeito} precisa ser um número, como 1.234,56!`;

  const factor = 10 ** CASAS_DECIMAIS_MAXIMAS_VALOR;
  if (Math.round(value * factor) / factor !== value) {
    return `${sujeito} pode ter no máximo ${CASAS_DECIMAIS_MAXIMAS_VALOR} casas decimais!`;
  }
  if (Math.abs(value) >= 10 ** DIGITOS_INTEIROS_MAXIMOS_VALOR) {
    return `${sujeito} pode ter no máximo ${DIGITOS_INTEIROS_MAXIMOS_VALOR} dígitos antes da vírgula!`;
  }
  if (sinal === 'positive' && value <= 0) return `${sujeito} precisa ser maior que zero!`;
  if (sinal === 'non-negative' && value < 0) return `${sujeito} não pode ser negativo!`;
  return undefined;
}

interface RegraData {
  sujeito: string;
  ausente: string;
  aceitaFuturo: boolean;
}

export function erroData(value: string, { sujeito, ausente, aceitaFuturo }: RegraData): string | undefined {
  if (!value) return ausente;
  if (!aceitaFuturo && value > hojeISO()) return `${sujeito} não pode estar no futuro!`;
  if (value > DATA_MAXIMA) return `${sujeito} precisa ser de ${DATA_MAXIMA.slice(0, 4)} ou antes!`;
  return undefined;
}

export function erroQuantidadeInteira(raw: string, ausente: string): string | undefined {
  if (!raw) return ausente;
  if (!/^\d+$/.test(raw)) return 'A quantidade precisa ser um número inteiro, como 100!';
  if (Number(raw) <= 0) return 'A quantidade precisa ser maior que zero!';
  if (raw.length > DIGITOS_MAXIMOS_QUANTIDADE_ACOES) return `A quantidade pode ter no máximo ${DIGITOS_MAXIMOS_QUANTIDADE_ACOES} dígitos!`;
  return undefined;
}

export function erroCodigoAcao(raw: string): string | undefined {
  if (!raw) return 'Informe o código da ação, como PETR4!';
  if (!PADRAO_CODIGO_ACAO.test(raw)) return 'O código tem de 4 a 12 letras e números, como PETR4!';
  return undefined;
}
