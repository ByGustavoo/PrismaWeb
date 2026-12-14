import { limitesTexto } from '@/constants/validacao';
import type { ErrosCampos } from '@/hooks/useValidacaoFormulario';
import type { FiltroSimulacaoCompraDTO } from '@/types';
import { interpretarEntradaValor } from '@/utils/formatacao';
import { erroTexto, erroValor } from '@/utils/validacao';

export const SEM_CARTAO = 'sem-cartao';

const PARCELAS_PADRAO = '10';

export interface EntradaSimulacao {
  descricao: string;
  valorAVista: string;
  valorParcelado: string;
  parcelas: string;
  idCartao: string;
  saldoMinimo: string;
}

export function entradaInicial(saldoMinimo: string): EntradaSimulacao {
  return { descricao: '', valorAVista: '', valorParcelado: '', parcelas: PARCELAS_PADRAO, idCartao: '', saldoMinimo };
}

export function temCartao(entrada: EntradaSimulacao): boolean {
  return entrada.idCartao !== '' && entrada.idCartao !== SEM_CARTAO;
}

function erroOpcional(valor: string, sujeito: string, sinal: 'positive' | 'non-negative'): string | undefined {
  return valor ? erroValor(valor, { sujeito, ausente: '', sinal }) : undefined;
}

export function errosDaEntrada(entrada: EntradaSimulacao): ErrosCampos<EntradaSimulacao> {
  return {
    descricao: erroTexto(entrada.descricao, { sujeito: 'A descrição da compra', maximo: limitesTexto.descricao }),
    valorAVista: erroValor(entrada.valorAVista, {
      sujeito: 'O preço',
      ausente: 'Informe o preço à vista!',
      sinal: 'positive',
    }),
    valorParcelado: temCartao(entrada) ? erroOpcional(entrada.valorParcelado, 'O total', 'positive') : undefined,
    saldoMinimo: erroOpcional(entrada.saldoMinimo, 'O valor', 'non-negative'),
  };
}

export function paraFiltro(entrada: EntradaSimulacao): FiltroSimulacaoCompraDTO | null {
  if (!entrada.idCartao) return null;

  const erros = errosDaEntrada(entrada);
  const parcelar = temCartao(entrada);
  const valorAVista = erros.valorAVista ? undefined : interpretarEntradaValor(entrada.valorAVista);
  const valorParcelado = erros.valorParcelado ? undefined : interpretarEntradaValor(entrada.valorParcelado);
  const saldoMinimo = erros.saldoMinimo ? undefined : interpretarEntradaValor(entrada.saldoMinimo);

  return {
    ...(valorAVista !== undefined ? { valorAVista } : {}),
    ...(saldoMinimo !== undefined ? { saldoMinimo } : {}),
    ...(parcelar ? { idCartao: entrada.idCartao, parcelas: Number(entrada.parcelas) } : {}),
    ...(parcelar && valorAVista !== undefined && valorParcelado !== undefined ? { valorParcelado } : {}),
  };
}
