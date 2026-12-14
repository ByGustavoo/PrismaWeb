import { createContext, useContext, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import type { DashboardRequestDTO } from '@/types';
import { chaveMesPorDeslocamento } from '@/utils/data';

interface ValorContextoPeriodo {
  periodo: DashboardRequestDTO;
  definirPeriodo: (period: DashboardRequestDTO) => void;
}

const ContextoPeriodo = createContext<ValorContextoPeriodo | null>(null);

function periodoMesAtual(): DashboardRequestDTO {
  const month = chaveMesPorDeslocamento(0);
  return { dataInicial: month, dataFinal: month };
}

export function ProvedorPeriodo({ children }: { children: ReactNode }) {
  const [period, setPeriod] = useState<DashboardRequestDTO>(periodoMesAtual);

  const value = useMemo(() => ({ periodo: period, definirPeriodo: setPeriod }), [period]);

  return <ContextoPeriodo.Provider value={value}>{children}</ContextoPeriodo.Provider>;
}

export function usePeriodo(): ValorContextoPeriodo {
  const context = useContext(ContextoPeriodo);
  if (!context) throw new Error('usePeriodo precisa estar dentro de ProvedorPeriodo.');
  return context;
}
