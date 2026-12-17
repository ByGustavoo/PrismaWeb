import { useLayoutEffect, useRef } from 'react';
import type { RefObject } from 'react';
import { segurarAnimacoes } from '@/utils/animacoesEmEspera';

const DURACAO_DISSOLUCAO_MS = 240;
const DURACAO_SAIDA_DE_TELA_MS = 130;
const DURACAO_CHEGADA_DA_PROXIMA_MS = 240;
const FOLGA_ANTES_DA_PROXIMA_MS = 30;
const SUBIDA_DA_TELA_PX = 10;
const CURVA_DA_SAIDA = 'cubic-bezier(0.4, 0, 0.2, 1)';

type ModoDeSaida = 'dissolver' | 'dar-lugar';
type Coreografia = (copia: HTMLElement) => number;

function movimentoReduzido(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function copiarNoLugar(original: HTMLElement): HTMLElement {
  const area = original.getBoundingClientRect();
  const copia = original.cloneNode(true) as HTMLElement;
  const camposDaCopia = copia.querySelectorAll('input, textarea');

  original.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('input, textarea').forEach((campo, indice) => {
    const espelho = camposDaCopia[indice];
    if (espelho instanceof HTMLInputElement || espelho instanceof HTMLTextAreaElement) espelho.value = campo.value;
  });
  copia.querySelectorAll('[id]:not(svg *)').forEach((elemento) => elemento.removeAttribute('id'));
  copia.setAttribute('inert', '');
  copia.setAttribute('aria-hidden', 'true');
  Object.assign(copia.style, {
    position: 'fixed',
    top: `${area.top}px`,
    left: `${area.left}px`,
    width: `${area.width}px`,
    height: `${area.height}px`,
    minHeight: '0',
    margin: '0',
    zIndex: '1',
    pointerEvents: 'none',
  });

  return copia;
}

function terminarAnimacoes(elemento: HTMLElement): void {
  elemento.getAnimations({ subtree: true }).forEach((animacao) => {
    try {
      animacao.finish();
    } catch {
      animacao.cancel();
    }
  });
}

function animarSaida(copia: HTMLElement, modo: ModoDeSaida, duracaoDaCoreografia: number | null): Animation {
  if (duracaoDaCoreografia !== null) {
    return copia.animate([{ opacity: 1 }, { opacity: 1, offset: 0.55, easing: 'ease-in' }, { opacity: 0 }], {
      duration: duracaoDaCoreografia,
      fill: 'forwards',
    });
  }

  const daLugar = modo === 'dar-lugar';
  return copia.animate(
    [
      { opacity: 1, transform: 'translateY(0)' },
      { opacity: 0, transform: `translateY(${daLugar ? -SUBIDA_DA_TELA_PX : 0}px)` },
    ],
    { duration: daLugar ? DURACAO_SAIDA_DE_TELA_MS : DURACAO_DISSOLUCAO_MS, easing: CURVA_DA_SAIDA, fill: 'forwards' },
  );
}

function sairDeCena(copia: HTMLElement, destino: Element, modo: ModoDeSaida, coreografia: Coreografia | undefined): number {
  destino.appendChild(copia);
  terminarAnimacoes(copia);

  const duracaoDaCoreografia = coreografia ? coreografia(copia) : null;
  const saida = animarSaida(copia, modo, duracaoDaCoreografia);
  const remover = () => copia.remove();
  saida.finished.then(remover, remover);
  return (duracaoDaCoreografia ?? DURACAO_SAIDA_DE_TELA_MS) + FOLGA_ANTES_DA_PROXIMA_MS;
}

function trazerProxima(palco: HTMLElement | null, espera: number): void {
  if (!palco) return;
  segurarAnimacoes(palco, espera);
  palco.animate([{ opacity: 0 }, { opacity: 0, offset: espera / (espera + DURACAO_CHEGADA_DA_PROXIMA_MS), easing: 'ease-out' }, { opacity: 1 }], {
    duration: espera + DURACAO_CHEGADA_DA_PROXIMA_MS,
  });
}

export function useSaidaAnimada<T extends HTMLElement>(modo: ModoDeSaida, coreografia?: Coreografia): RefObject<T> {
  const ref = useRef<T>(null);
  const coreografiaRef = useRef(coreografia);
  coreografiaRef.current = coreografia;

  useLayoutEffect(() => {
    const elemento = ref.current;
    if (!elemento) return;

    return () => {
      const destino = elemento.closest('main');
      if (!destino || movimentoReduzido() || document.visibilityState === 'hidden') return;

      const palco = elemento.parentElement;
      const copia = copiarNoLugar(elemento);
      queueMicrotask(() => {
        if (elemento.isConnected || !destino.isConnected) return;
        const espera = sairDeCena(copia, destino, modo, coreografiaRef.current);
        if (modo === 'dar-lugar') trazerProxima(palco, espera);
      });
    };
  }, [modo]);

  return ref;
}
