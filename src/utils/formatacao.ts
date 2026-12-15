import { MOEDA, LOCALIDADE } from '@/constants/aplicacao';
import { diasEntre, deDataISO, hojeISO } from './data';

const SIMBOLO_MOEDA = 'R$';

const formatadorMoeda = new Intl.NumberFormat(LOCALIDADE, {
  style: 'currency',
  currency: MOEDA,
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const formatadorEntradaValor = new Intl.NumberFormat(LOCALIDADE, {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const formatadorInteiro = new Intl.NumberFormat(LOCALIDADE, {
  maximumFractionDigits: 0,
});

const formatadorCompacto = new Intl.NumberFormat(LOCALIDADE, {
  notation: 'compact',
  maximumFractionDigits: 1,
});

const formatadorCompactoPreciso = new Intl.NumberFormat(LOCALIDADE, {
  notation: 'compact',
  maximumFractionDigits: 2,
});

const formatadorDiaMes = new Intl.DateTimeFormat(LOCALIDADE, {
  day: '2-digit',
  month: 'short',
});

const formatadorDataCompleta = new Intl.DateTimeFormat(LOCALIDADE, {
  day: '2-digit',
  month: 'long',
  year: 'numeric',
});

const formatadorDiaEMes = new Intl.DateTimeFormat(LOCALIDADE, {
  day: 'numeric',
  month: 'long',
});

const formatadorDiaDaSemana = new Intl.DateTimeFormat(LOCALIDADE, {
  weekday: 'long',
});

const formatadorMesAno = new Intl.DateTimeFormat(LOCALIDADE, {
  month: 'long',
  year: 'numeric',
});

const formatadorMesCurto = new Intl.DateTimeFormat(LOCALIDADE, {
  month: 'short',
});

const formatadorDiaEMesNumerico = new Intl.DateTimeFormat(LOCALIDADE, { day: '2-digit', month: '2-digit' });
const formatadorDataNumerica = new Intl.DateTimeFormat(LOCALIDADE, {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
});

const formatadorHora = new Intl.DateTimeFormat(LOCALIDADE, {
  hour: '2-digit',
  minute: '2-digit',
});

const ESPACO_INQUEBRAVEL = ' ';

interface PartesMoeda {
  simbolo: string;
  algarismos: string;
}

export function formatarPartesMoeda(value: number): PartesMoeda {
  const parts = formatadorMoeda.formatToParts(value);
  const simbolo = parts.find((part) => part.type === 'currency')?.value ?? SIMBOLO_MOEDA;
  const algarismos = parts
    .filter((part) => part.type !== 'currency')
    .map((part) => part.value)
    .join('')
    .trim();

  return { simbolo, algarismos };
}

const SINAL_NEGATIVO = '−';

function comSimboloAntesDoSinal(value: number, numero: (positivo: number) => string): string {
  const algarismos = numero(Math.abs(value));
  const negativo = value < 0 && /[1-9]/.test(algarismos);
  return SIMBOLO_MOEDA + ESPACO_INQUEBRAVEL + (negativo ? SINAL_NEGATIVO : '') + algarismos;
}

export function formatarMoeda(value: number): string {
  return comSimboloAntesDoSinal(value, (positivo) => formatarPartesMoeda(positivo).algarismos);
}

export function formatarInteiro(value: number): string {
  return formatadorInteiro.format(value);
}

export function formatarMoedaCompacta(value: number): string {
  return comSimboloAntesDoSinal(value, (positivo) => formatadorCompacto.format(positivo));
}

export function formatadorEixoMoeda(ticks: number[]): (value: number) => string {
  const rotulos = ticks.map(formatarMoedaCompacta);
  if (new Set(rotulos).size === rotulos.length) return formatarMoedaCompacta;
  return (value: number) => comSimboloAntesDoSinal(value, (positivo) => formatadorCompactoPreciso.format(positivo));
}

export function formatarPercentual(value: number, fractionDigits = 1): string {
  return `${value.toFixed(fractionDigits).replace('.', ',')}%`;
}

export function formatarPartesPercentualComSinal(value: number): { sinal: string; numero: string } {
  const rounded = Number(value.toFixed(1));
  const sinal = rounded > 0 ? '+' : rounded < 0 ? '−' : '';
  return { sinal, numero: formatarPercentual(Math.abs(rounded)) };
}

export function formatarDataCurta(isoDate: string): string {
  const date = deDataISO(isoDate);
  const dayAndMonth = formatadorDiaMes
    .formatToParts(date)
    .map((part) => (part.type === 'month' ? capitalizar(part.value) : part.value))
    .join('')
    .replace('.', '');

  return date.getFullYear() === new Date().getFullYear() ? dayAndMonth : `${dayAndMonth} de ${date.getFullYear()}`;
}

function formatarDataPorExtenso(date: Date): string {
  return formatadorDataCompleta
    .formatToParts(date)
    .map((part) => (part.type === 'month' ? capitalizar(part.value) : part.value))
    .join('');
}

export function formatarDataCompleta(isoDate: string): string {
  return formatarDataPorExtenso(deDataISO(isoDate));
}

export function formatarDiaEMes(isoDate: string): string {
  return formatadorDiaEMes
    .formatToParts(deDataISO(isoDate))
    .map((part) => (part.type === 'month' ? capitalizar(part.value) : part.value))
    .join('');
}

export function formatarDiaDaSemana(isoDate: string): string {
  return capitalizar(formatadorDiaDaSemana.format(deDataISO(isoDate))).replace('-feira', '');
}

export function formatarVersao(versao: string): string {
  return versao.replace(/^v(?=\d)/i, '');
}

export function formatarInstanteCompleto(instante: string): string | null {
  const data = new Date(instante);
  return Number.isNaN(data.getTime()) ? null : formatarDataPorExtenso(data);
}

export function formatarDataNumerica(isoDate: string): string {
  return formatadorDataNumerica.format(deDataISO(isoDate));
}

export function formatarDiaEMesNumerico(isoDate: string): string {
  return formatadorDiaEMesNumerico.format(deDataISO(isoDate));
}

export function formatarHora(value: Date = new Date()): string {
  return formatadorHora.format(value);
}

export function formatarRotuloMes(month: string): string {
  const [year, monthNumber] = month.split('-').map(Number);
  return formatadorMesAno.format(new Date(year ?? 1970, (monthNumber ?? 1) - 1, 1));
}

export function formatarNomeMes(month: string): string {
  return capitalizar(formatarRotuloMes(month)).replace(/ de \d{4}$/, '');
}

export function formatarMesCurto(month: string): string {
  const [year, monthNumber] = month.split('-').map(Number);
  const name = formatadorMesCurto.format(new Date(year ?? 1970, (monthNumber ?? 1) - 1, 1)).replace('.', '');
  return `${capitalizar(name)}/${year}`;
}

export function formatarRotuloPeriodo(from: string, to: string): string {
  const end = capitalizar(formatarRotuloMes(to));
  if (from === to) return end;

  const sameYear = from.slice(0, 4) === to.slice(0, 4);
  const start = sameYear ? formatarRotuloMes(from).replace(/ de \d{4}$/, '') : formatarRotuloMes(from);
  return `${capitalizar(start)} a ${end}`;
}

export function formatarRotuloVencimento(isoDate: string, reference: string = hojeISO()): string {
  const days = diasEntre(reference, isoDate);
  if (days < 0) {
    const past = Math.abs(days);
    return `venceu há ${past} ${past === 1 ? 'dia' : 'dias'}`;
  }
  if (days === 0) return 'vence hoje';
  if (days === 1) return 'vence amanhã';
  return `vence em ${days} dias`;
}

export function formatarRotuloRecebimento(isoDate: string, reference: string = hojeISO()): string {
  const days = diasEntre(reference, isoDate);
  if (days < 0) {
    const past = Math.abs(days);
    return `chegou há ${past} ${past === 1 ? 'dia' : 'dias'}`;
  }
  if (days === 0) return 'chega hoje';
  if (days === 1) return 'chega amanhã';
  return `chega em ${days} dias`;
}

export function capitalizar(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

const VALOR_BRASILEIRO = /^-?(?:\d{1,3}(?:\.\d{3})+|\d+)(?:,\d*)?$/;
const VALOR_DECIMAL_COM_PONTO = /^-?\d+\.\d+$/;

export function interpretarEntradaValor(raw: string): number | undefined {
  const trimmed = raw.trim();

  if (VALOR_BRASILEIRO.test(trimmed)) {
    return Number(trimmed.replace(/\./g, '').replace(',', '.'));
  }
  if (VALOR_DECIMAL_COM_PONTO.test(trimmed)) {
    return Number(trimmed);
  }
  return undefined;
}

export function paraEntradaValor(value: number): string {
  return formatadorEntradaValor.format(value);
}

export function normalizarBusca(value: string): string {
  return value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();
}
