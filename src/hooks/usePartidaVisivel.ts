import { useCallback, useEffect, useState } from 'react';
import type { RefObject } from 'react';
import { prefereMenosMovimento } from '@/utils/animarNumero';

type FaseDaPartida = 'esperando' | 'andando' | 'pronta';

interface Partida {
  fase: FaseDaPartida;
  terminar: () => void;
}

function estaAparecendo(elemento: HTMLElement | null): boolean {
  return elemento?.checkVisibility?.({ checkOpacity: true }) ?? true;
}

export function usePartidaVisivel(ref: RefObject<HTMLElement>, ativa: boolean): Partida {
  const [fase, setFase] = useState<FaseDaPartida>(() => (ativa && !prefereMenosMovimento() ? 'esperando' : 'pronta'));
  const terminar = useCallback(() => setFase('pronta'), []);

  useEffect(() => {
    if (fase !== 'esperando') return;

    let quadro = 0;
    const conferir = () => {
      if (estaAparecendo(ref.current)) setFase('andando');
      else quadro = requestAnimationFrame(conferir);
    };

    quadro = requestAnimationFrame(conferir);
    return () => cancelAnimationFrame(quadro);
  }, [fase, ref]);

  return { fase, terminar };
}
