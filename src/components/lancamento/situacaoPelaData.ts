import type { SituacaoLancamento } from '@/types';
import { hojeISO } from '@/utils/data';

interface ComDataESituacao {
  data: string;
  situacao: SituacaoLancamento;
}

export function concluidoNoFuturo(form: ComDataESituacao): boolean {
  return Boolean(form.data) && form.situacao === 'PAGO' && form.data > hojeISO();
}

export function comNovaData<T extends ComDataESituacao>(form: T, data: string): T {
  return { ...form, data, situacao: form.situacao === 'PAGO' && data > hojeISO() ? 'AGENDADO' : form.situacao };
}
