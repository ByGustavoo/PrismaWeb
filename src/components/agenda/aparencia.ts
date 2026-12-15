import type { LucideIcon } from 'lucide-react';
import { ArrowDownLeft, ArrowLeftRight, CalendarClock, CreditCard, Receipt, Repeat, TriangleAlert } from 'lucide-react';
import type { TomSelo } from '@/components/ui';
import type { EventoAgendaResponseDTO, SituacaoSaldo } from '@/types';

export const tomDaSituacao: Record<SituacaoSaldo, TomSelo> = {
  NEGATIVO: 'negative',
  APERTADO: 'warning',
  TRANQUILO: 'positive',
};

export function iconeDoEvento(evento: EventoAgendaResponseDTO): LucideIcon {
  if (evento.situacao === 'ATRASADO') return TriangleAlert;
  if (evento.tipo === 'FATURA') return CreditCard;
  if (evento.tipo === 'TRANSFERENCIA') return ArrowLeftRight;
  if (evento.recorrente) return Repeat;
  if (evento.tipo === 'RECEITA') return ArrowDownLeft;
  return evento.situacao === 'PAGO' ? Receipt : CalendarClock;
}
