import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { CSSProperties, PointerEvent as EventoPonteiro, RefObject } from 'react';
import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import {
  DURACAO_CENA_RETROSPECTIVA_MS,
  nomeCenaRetrospectiva,
} from '@/constants/retrospectiva/retrospectiva';
import type { IdCenaRetrospectiva } from '@/constants/retrospectiva/retrospectiva';
import type { RetrospectivaResponseDTO } from '@/types';
import { juntarClasses } from '@/utils/juntarClasses';
import { CenaRetrospectiva, linhaDaCena } from './CenaRetrospectiva';
import { chegarPeloConvite } from './chegadaPeloConvite';
import { LinhaDoAno } from './LinhaDoAno';
import { MolduraRetrospectiva } from './MolduraRetrospectiva';
import styles from './HistoriaDoAno.module.css';

interface HistoriaDoAnoProps {
  dados: RetrospectivaResponseDTO;
  cenas: IdCenaRetrospectiva[];
  aoSair: () => void;
  aoVerRelatorios: () => void;
}

const ESPERA_PARA_SEGURAR_MS = 220;

export function HistoriaDoAno({ dados, cenas, aoSair, aoVerRelatorios }: HistoriaDoAnoProps) {
  const total = cenas.length;
  const [indice, setIndice] = useState(0);
  const [pausadoPeloBotao, setPausadoPeloBotao] = useState(false);
  const [segurando, setSegurando] = useState(false);
  const abaOculta = useAbaOculta();
  const cena = cenas[indice] ?? 'abertura';
  const ultima = indice === total - 1;
  const pausado = pausadoPeloBotao || segurando || abaOculta;

  const irPara = useCallback((proximo: number) => setIndice(Math.min(Math.max(proximo, 0), total - 1)), [total]);
  const avancar = useCallback(() => setIndice((atual) => Math.min(atual + 1, total - 1)), [total]);
  const voltar = useCallback(() => setIndice((atual) => Math.max(atual - 1, 0)), []);
  const alternarPausa = useCallback(() => setPausadoPeloBotao((atual) => !atual), []);

  const palcoRef = useRef<HTMLElement>(null);
  useChegadaPeloConvite(palcoRef);
  useTeclado({ avancar, voltar, aoSair, alternarPausa });
  const toque = useToqueNoPalco({ avancar, voltar, setSegurando });

  return (
    <MolduraRetrospectiva
      ano={dados.ano}
      aoSair={aoSair}
      acoes={
        <button
          type="button"
          className={styles.pausa}
          onClick={alternarPausa}
          aria-pressed={pausadoPeloBotao}
          aria-label={pausadoPeloBotao ? 'Continuar a retrospectiva' : 'Pausar a retrospectiva'}
          disabled={ultima}
        >
          {pausadoPeloBotao ? <Play size={16} aria-hidden="true" /> : <Pause size={16} aria-hidden="true" />}
        </button>
      }
    >
      <nav className={styles.capitulos} aria-label="Partes da retrospectiva">
        <ol>
          {cenas.map((item, posicao) => (
            <li key={item}>
              <button
                type="button"
                className={juntarClasses(
                  styles.capitulo,
                  posicao < indice && styles.visto,
                  posicao === indice && styles.atual,
                )}
                aria-current={posicao === indice ? 'step' : undefined}
                onClick={() => irPara(posicao)}
              >
                <span className={juntarClasses(styles.trilho, posicao === indice && ultima && styles.cheio)}>
                  {posicao === indice && !ultima ? (
                    <span
                      key={`${item}-${indice}`}
                      className={juntarClasses(styles.progresso, pausado && styles.parado)}
                      style={{ '--duracao': `${DURACAO_CENA_RETROSPECTIVA_MS}ms` } as CSSProperties}
                      onAnimationEnd={avancar}
                    />
                  ) : null}
                </span>
                <span className={styles.rotulo}>
                  <span className={styles.numero} aria-hidden="true">
                    {posicao < indice ? '✓' : posicao + 1}
                  </span>
                  {nomeCenaRetrospectiva[item]}
                </span>
              </button>
            </li>
          ))}
        </ol>
      </nav>

      <main ref={palcoRef} id="conteudo" tabIndex={-1} className={styles.palco} data-cena={cena} {...toque} aria-labelledby="titulo-da-cena">
        <p className="visually-hidden" aria-live="polite">
          {`Parte ${indice + 1} de ${total} — ${nomeCenaRetrospectiva[cena]}`}
        </p>
        <div className={styles.linha}>
          <LinhaDoAno meses={dados.meses ?? []} desenhar {...linhaDaCena(cena, dados)} />
        </div>
        <div key={cena} className={styles.conteudo}>
          <CenaRetrospectiva
            cena={cena}
            dados={dados}
            posicao={indice + 1}
            total={total}
            idTitulo="titulo-da-cena"
            aoVerDeNovo={() => irPara(0)}
            aoVerRelatorios={aoVerRelatorios}
          />
        </div>
        {indice > 0 ? (
          <button type="button" className={juntarClasses(styles.seta, styles.setaAnterior)} onClick={voltar} aria-label="Parte anterior">
            <ChevronLeft size={20} aria-hidden="true" />
          </button>
        ) : null}
        {!ultima ? (
          <button type="button" className={juntarClasses(styles.seta, styles.setaProxima)} onClick={avancar} aria-label="Próxima parte">
            <ChevronRight size={20} aria-hidden="true" />
          </button>
        ) : null}
      </main>

    </MolduraRetrospectiva>
  );
}

function useChegadaPeloConvite(palcoRef: RefObject<HTMLElement>) {
  useLayoutEffect(() => {
    const palco = palcoRef.current;
    const tela = palco?.parentElement;
    if (!palco || !tela) return;
    const desfazer = chegarPeloConvite(tela, palco.querySelector('h1'));
    return () => {
      queueMicrotask(() => {
        if (!tela.isConnected) desfazer();
      });
    };
  }, [palcoRef]);
}

function useAbaOculta(): boolean {
  const [oculta, setOculta] = useState(() => document.visibilityState === 'hidden');

  useEffect(() => {
    const atualizar = () => setOculta(document.visibilityState === 'hidden');
    document.addEventListener('visibilitychange', atualizar);
    return () => document.removeEventListener('visibilitychange', atualizar);
  }, []);

  return oculta;
}

interface ComandosDoTeclado {
  avancar: () => void;
  voltar: () => void;
  aoSair: () => void;
  alternarPausa: () => void;
}

function useTeclado({ avancar, voltar, aoSair, alternarPausa }: ComandosDoTeclado) {
  useEffect(() => {
    const aoTeclar = (evento: KeyboardEvent) => {
      if (evento.defaultPrevented || evento.altKey || evento.ctrlKey || evento.metaKey) return;
      const alvo = evento.target instanceof HTMLElement ? evento.target : null;
      const emControle = alvo !== null && alvo.closest('button, a, input, textarea') !== null;

      if (evento.key === 'ArrowRight') {
        evento.preventDefault();
        avancar();
      } else if (evento.key === 'ArrowLeft') {
        evento.preventDefault();
        voltar();
      } else if (evento.key === 'Escape') {
        evento.preventDefault();
        aoSair();
      } else if (evento.key === ' ' && !emControle) {
        evento.preventDefault();
        alternarPausa();
      }
    };

    window.addEventListener('keydown', aoTeclar);
    return () => window.removeEventListener('keydown', aoTeclar);
  }, [avancar, voltar, aoSair, alternarPausa]);
}

interface ComandosDoToque {
  avancar: () => void;
  voltar: () => void;
  setSegurando: (segurando: boolean) => void;
}

function useToqueNoPalco({ avancar, voltar, setSegurando }: ComandosDoToque) {
  const espera = useRef<number | undefined>(undefined);
  const segurou = useRef(false);
  const inicio = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => () => window.clearTimeout(espera.current), []);

  const soltar = () => {
    window.clearTimeout(espera.current);
    if (segurou.current) setSegurando(false);
  };

  return {
    onPointerDown: (evento: EventoPonteiro<HTMLElement>) => {
      if (evento.button !== 0 || ehControle(evento.target)) return;
      segurou.current = false;
      inicio.current = { x: evento.clientX, y: evento.clientY };
      espera.current = window.setTimeout(() => {
        segurou.current = true;
        setSegurando(true);
      }, ESPERA_PARA_SEGURAR_MS);
    },
    onPointerUp: (evento: EventoPonteiro<HTMLElement>) => {
      const comeco = inicio.current;
      inicio.current = null;
      soltar();
      if (!comeco || segurou.current || ehControle(evento.target)) return;
      if (Math.hypot(evento.clientX - comeco.x, evento.clientY - comeco.y) > 12) return;

      const largura = evento.currentTarget.getBoundingClientRect().width;
      if (evento.clientX < largura * 0.3) voltar();
      else avancar();
    },
    onPointerCancel: () => {
      inicio.current = null;
      soltar();
    },
    onPointerLeave: () => {
      inicio.current = null;
      soltar();
    },
  };
}

function ehControle(alvo: EventTarget): boolean {
  return alvo instanceof Element && alvo.closest('button, a') !== null;
}