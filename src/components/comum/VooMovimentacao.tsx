import { useLayoutEffect, useRef } from 'react';
import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';
import styles from './VooMovimentacao.module.css';

export const DURACAO_VOO_MOVIMENTACAO_MS = 640;
const DURACAO_POUSO_MS = 200;
const ESCALA_DECOLAGEM = 0.62;
const ELEVACAO_MAXIMA_ARCO_PX = 120;

interface VooMovimentacaoProps {
  origem: DOMRect;
  destino: () => HTMLElement | null;
  aoPousar: () => void;
  children: ReactNode;
}

interface Ponto {
  x: number;
  y: number;
}

interface Trajeto {
  inicio: Ponto;
  controle: Ponto;
  fim: Ponto;
}

function suavizar(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function sair(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

function pontoNaCurva({ inicio, controle, fim }: Trajeto, t: number): Ponto {
  return {
    x: (1 - t) * (1 - t) * inicio.x + 2 * (1 - t) * t * controle.x + t * t * fim.x,
    y: (1 - t) * (1 - t) * inicio.y + 2 * (1 - t) * t * controle.y + t * t * fim.y,
  };
}

function trajetoDoVoo(origem: DOMRect, linha: DOMRect, alturaLinha: number, inset: number, largura: number, altura: number): Trajeto {
  const inicio = {
    x: origem.left + origem.width / 2 - largura / 2,
    y: origem.top + origem.height / 2 - altura / 2,
  };
  const fim = { x: linha.left - inset, y: linha.top + alturaLinha / 2 - altura / 2 };
  const lift = Math.min(ELEVACAO_MAXIMA_ARCO_PX, Math.hypot(fim.x - inicio.x, fim.y - inicio.y) * 0.35);
  const controle = { x: (inicio.x + fim.x) / 2, y: Math.min(inicio.y, fim.y) - lift };

  return { inicio, controle, fim };
}

function desenharQuadro(ghost: HTMLElement, origem: DOMRect, target: HTMLElement, inset: number, progress: number): void {
  const linha = target.getBoundingClientRect();
  const largura = linha.width + inset * 2;
  ghost.style.width = `${largura}px`;

  const trajeto = trajetoDoVoo(origem, linha, target.scrollHeight, inset, largura, ghost.offsetHeight);
  const { x, y } = pontoNaCurva(trajeto, suavizar(progress));
  const scale = ESCALA_DECOLAGEM + (1 - ESCALA_DECOLAGEM) * sair(progress);

  ghost.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${scale})`;
  ghost.style.opacity = String(Math.min(1, progress / 0.16));
}

function pousar(ghost: HTMLElement): Animation {
  return ghost.animate([{ opacity: 1 }, { opacity: 0 }], {
    duration: DURACAO_POUSO_MS,
    easing: 'ease-in',
    fill: 'forwards',
  });
}

export function VooMovimentacao({ origem, destino, aoPousar, children }: VooMovimentacaoProps) {
  const ghostRef = useRef<HTMLDivElement>(null);
  const aoPousarRef = useRef(aoPousar);
  aoPousarRef.current = aoPousar;

  useLayoutEffect(() => {
    const ghost = ghostRef.current;
    if (!ghost) return;

    const inset = parseFloat(getComputedStyle(ghost).paddingLeft) + ghost.clientLeft;
    let frame = 0;
    let started: number | null = null;
    let landing: Animation | null = null;

    const step = (now: number) => {
      if (started === null) started = now;
      const progress = Math.min(1, (now - started) / DURACAO_VOO_MOVIMENTACAO_MS);
      const target = destino();
      if (!target) {
        ghost.style.opacity = '0';
        return;
      }

      desenharQuadro(ghost, origem, target, inset, progress);

      if (progress < 1) {
        frame = requestAnimationFrame(step);
        return;
      }

      landing = pousar(ghost);
      landing.onfinish = () => aoPousarRef.current();
    };

    frame = requestAnimationFrame(step);

    return () => {
      cancelAnimationFrame(frame);
      landing?.cancel();
    };
  }, [origem, destino]);

  return createPortal(
    <div ref={ghostRef} className={styles.ghost} aria-hidden="true">
      {children}
    </div>,
    document.body,
  );
}
