import { useEffect, useState } from 'react';

const TEMPO_MINIMO_DO_ESQUELETO_MS = 650;

export function useEsqueletoVisto(): boolean {
  const [visto, setVisto] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  useEffect(() => {
    const timer = window.setTimeout(() => setVisto(true), TEMPO_MINIMO_DO_ESQUELETO_MS);
    return () => window.clearTimeout(timer);
  }, []);

  return visto;
}
