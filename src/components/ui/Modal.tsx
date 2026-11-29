import { useEffect, useId, useLayoutEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import type { ReactNode } from 'react';
import { X } from 'lucide-react';
import { useTravarRolagem } from '@/hooks/useTravarRolagem';
import { devolverFoco, manterTabDentro } from '@/utils/foco';
import { juntarClasses } from '@/utils/juntarClasses';
import { Botao } from './Botao';
import styles from './Modal.module.css';

export interface ModalProps {
  aberto: boolean;
  aoFechar: () => void;
  titulo: string;
  seloTitulo?: ReactNode;
  descricao?: string;
  tamanho?: 'sm' | 'md' | 'lg' | 'lgPlus' | 'xl';
  rodape?: ReactNode;
  origem?: DOMRect | null;
  children: ReactNode;
}

const DURACAO_ABERTURA_DA_ORIGEM_MS = 460;
const ESCALA_MINIMA_DA_ORIGEM = 0.24;
const LARGURA_MINIMA_ABERTURA_DA_ORIGEM_PX = 600;

function abrirDaOrigem(panel: HTMLElement, overlay: HTMLElement | null, origem: DOMRect): Animation[] {
  const target = panel.getBoundingClientRect();
  if (target.width === 0 || target.height === 0) return [];

  const scale = Math.max(ESCALA_MINIMA_DA_ORIGEM, Math.min(1, origem.width / target.width, origem.height / target.height));
  const dx = origem.left + origem.width / 2 - (target.left + target.width / 2);
  const dy = origem.top + origem.height / 2 - (target.top + target.height / 2);
  const easing = getComputedStyle(panel).getPropertyValue('--ease-out').trim() || 'ease-out';

  const animations = [
    panel.animate(
      [
        { transform: `translate(${dx}px, ${dy}px) scale(${scale})`, opacity: 0, offset: 0 },
        { opacity: 1, offset: 0.35 },
        { transform: 'translate(0, 0) scale(1)', opacity: 1, offset: 1 },
      ],
      { duration: DURACAO_ABERTURA_DA_ORIGEM_MS, easing },
    ),
  ];
  if (overlay) {
    animations.push(overlay.animate([{ opacity: 0 }, { opacity: 1 }], { duration: DURACAO_ABERTURA_DA_ORIGEM_MS * 0.7, easing }));
  }
  return animations;
}

export function Modal({
  aberto,
  aoFechar,
  titulo,
  seloTitulo,
  descricao,
  tamanho = 'md',
  rodape,
  origem = null,
  children,
}: ModalProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const origemRef = useRef(origem);
  origemRef.current = origem;
  const fromOrigin =
    origem !== null &&
    window.innerWidth >= LARGURA_MINIMA_ABERTURA_DA_ORIGEM_PX &&
    !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const openerRef = useRef<HTMLElement | null>(null);
  const baseId = useId();
  const titleId = `${baseId}-title`;
  const descriptionId = `${baseId}-description`;

  useTravarRolagem(aberto);

  if (aberto && openerRef.current === null) {
    openerRef.current = document.activeElement as HTMLElement | null;
  }

  useLayoutEffect(() => {
    const origin = origemRef.current;
    const panel = panelRef.current;
    if (!aberto || !fromOrigin || !origin || !panel) return;

    const animations = abrirDaOrigem(panel, overlayRef.current, origin);
    return () => animations.forEach((animation) => animation.cancel());
  }, [aberto, fromOrigin]);

  useEffect(() => {
    if (!aberto) return;

    const panel = panelRef.current;
    if (panel && !panel.contains(document.activeElement)) panel.focus();

    return () => {
      if (panel?.isConnected) return;
      const opener = openerRef.current;
      openerRef.current = null;
      devolverFoco(opener);
    };
  }, [aberto]);

  useEffect(() => {
    if (!aberto) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        aoFechar();
        return;
      }

      if (panelRef.current) manterTabDentro(event, panelRef.current);
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [aberto, aoFechar]);

  if (!aberto) return null;

  return createPortal(
    <div ref={overlayRef} className={juntarClasses(styles.overlay, fromOrigin && styles.fromOrigin)} onMouseDown={aoFechar}>
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descricao ? descriptionId : undefined}
        tabIndex={-1}
        className={juntarClasses(styles.panel, styles[tamanho])}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <header className={styles.header}>
          <div>
            <div className={styles.titleRow}>
              <h2 className={styles.title} id={titleId}>
                {titulo}
              </h2>
              {seloTitulo}
            </div>
            {descricao ? (
              <p className={styles.description} id={descriptionId}>
                {descricao}
              </p>
            ) : null}
          </div>
          <Botao className="botao-fechar" variante="ghost" tamanho="sm" icone={X} onClick={aoFechar} aria-label="Fechar" />
        </header>

        <div className={styles.content}>{children}</div>

        {rodape ? <footer className={styles.footer}>{rodape}</footer> : null}
      </div>
    </div>,
    document.body,
  );
}
