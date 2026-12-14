import type { EventoAgendaResponseDTO } from './EventoAgendaResponseDTO';

export interface DiaAgendaResponseDTO {
  data: string;
  saldoInicial: number;
  saldoFinal: number;
  eventos: EventoAgendaResponseDTO[];
}
