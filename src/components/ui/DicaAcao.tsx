import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { CSSProperties, FocusEvent, PointerEvent, ReactNode } from 'react';
import { createPortal } from 'react-dom';
import styles from './DicaAcao.module.css';

const ESPERA_DICA_MS = 400;
const DISTANCIA_DICA_PX = 6;
const MARGEM_TELA_PX = 8;

interface DicaAcaoProps {
  texto: string;
  children: ReactNode;
}

interface PosicaoDica {
  top: number;
  left: number;
}

export function DicaAcao({ texto, children }: DicaAcaoProps) {
  const [posicao, setPosicao] = useState<PosicaoDica | null>(null);
  const anchorRef = useRef<HTMLSpanElement>(null);
  const tipRef = useRef<HTMLSpanElement>(null);
  const timerRef = useRef(0);

  const mostrar = () => {
    const anchor = anchorRef.current;
    if (!anchor) return;
    const rect = anchor.getBoundingClientRect();
    setPosicao({ top: rect.bottom + DISTANCIA_DICA_PX, left: rect.left + rect.width / 2 });
  };

  const esconder = () => {
    window.clearTimeout(timerRef.current);
    setPosicao(null);
  };

  const mostrarDepois = (event: PointerEvent) => {
    if (event.pointerType !== 'mouse') return;
    window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(mostrar, ESPERA_DICA_MS);
  };

  const mostrarNoFoco = (event: FocusEvent) => {
    if (event.target instanceof HTMLElement && event.target.matches(':focus-visible')) mostrar();
  };

  useEffect(() => () => window.clearTimeout(timerRef.current), []);

  useLayoutEffect(() => {
    const tip = tipRef.current;
    if (!posicao || !tip) return;
    const half = tip.offsetWidth / 2;
    const min = MARGEM_TELA_PX + half;
    const max = window.innerWidth - MARGEM_TELA_PX - half;
    tip.style.left = `${Math.min(Math.max(posicao.left, min), max)}px`;
  }, [posicao]);

  useEffect(() => {
    if (!posicao) return;

    const fecharNoEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setPosicao(null);
    };
    const fechar = () => setPosicao(null);

    document.addEventListener('keydown', fecharNoEscape);
    window.addEventListener('scroll', fechar, true);
    window.addEventListener('resize', fechar);
    return () => {
      document.removeEventListener('keydown', fecharNoEscape);
      window.removeEventListener('scroll', fechar, true);
      window.removeEventListener('resize', fechar);
    };
  }, [posicao]);

  return (
    <span
      ref={anchorRef}
      className={styles.anchor}
      onPointerEnter={mostrarDepois}
      onPointerLeave={esconder}
      onPointerDown={esconder}
      onFocus={mostrarNoFoco}
      onBlur={esconder}
    >
      {children}
      {posicao
        ? createPortal(
            <span
              ref={tipRef}
              className={styles.tip}
              aria-hidden="true"
              style={{ top: posicao.top, left: posicao.left } as CSSProperties}
            >
              {texto}
            </span>,
            document.body,
          )
        : null}
    </span>
  );
}
