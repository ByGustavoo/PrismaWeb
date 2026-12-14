import { useEffect, useId, useLayoutEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import type { ReactNode, RefObject } from 'react';
import { X } from 'lucide-react';
import { useTravarRolagem } from '@/hooks/useTravarRolagem';
import { devolverFoco, manterTabDentro } from '@/utils/foco';
import { juntarClasses } from '@/utils/juntarClasses';
import { Botao } from './Botao';
import { abrirDaOrigem, sairDoModal } from './movimentoDoModal';
import { elementoDeOrigem, liberarOrigemAtiva, marcarOrigemAtiva } from './origemDoModal';
import styles from './Modal.module.css';

interface ModalProps {
  aberto: boolean;
  aoFechar: () => void;
  titulo: string;
  seloTitulo?: ReactNode;
  acoes?: ReactNode;
  descricao?: string;
  tamanho?: 'sm' | 'md' | 'lg' | 'lgPlus' | 'xl';
  rodape?: ReactNode;
  origem?: DOMRect | null;
  children: ReactNode;
}

interface Abertura {
  origem: Element | null;
}

interface SaidaAnimadaProps {
  overlayRef: RefObject<HTMLDivElement>;
  abertura: Abertura;
  children: ReactNode;
}

const LARGURA_MINIMA_ABERTURA_DA_ORIGEM_PX = 600;

function SaidaAnimada({ overlayRef, abertura, children }: SaidaAnimadaProps) {
  useLayoutEffect(() => {
    const overlay = overlayRef.current;
    const { origem } = abertura;
    if (origem) marcarOrigemAtiva(origem, abertura);
    if (!overlay) return;

    return () => {
      sairDoModal(overlay, () => {
        if (origem) liberarOrigemAtiva(origem, abertura);
      });
    };
  }, [overlayRef, abertura]);

  return children;
}

export function Modal({
  aberto,
  aoFechar,
  titulo,
  seloTitulo,
  acoes,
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
  const aberturaRef = useRef<Abertura | null>(null);
  if (aberto && aberturaRef.current === null) aberturaRef.current = { origem: elementoDeOrigem() };
  if (!aberto) aberturaRef.current = null;
  const abertura = aberturaRef.current;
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

  if (!aberto || !abertura) return null;

  return createPortal(
    <SaidaAnimada overlayRef={overlayRef} abertura={abertura}>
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
            <div className={styles.actions}>
              {acoes}
              <Botao className="botao-fechar" variante="ghost" tamanho="sm" icone={X} onClick={aoFechar} aria-label="Fechar" />
            </div>
          </header>

          <div className={styles.content}>{children}</div>

          {rodape ? <footer className={styles.footer}>{rodape}</footer> : null}
        </div>
      </div>
    </SaidaAnimada>,
    document.body,
  );
}
