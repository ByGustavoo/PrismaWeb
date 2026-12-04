import { useCallback, useState } from 'react';

export function useQuitacaoRecente(quitada: boolean) {
  const [anterior, setAnterior] = useState(quitada);
  const [recente, setRecente] = useState(false);

  if (anterior !== quitada) {
    setAnterior(quitada);
    setRecente(quitada);
  }

  const encerrar = useCallback(() => setRecente(false), []);

  return { recente, encerrar };
}
