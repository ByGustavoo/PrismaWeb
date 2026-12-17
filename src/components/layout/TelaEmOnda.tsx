import { useLayoutEffect } from 'react';
import type { ReactNode, RefObject } from 'react';
import { useSaidaAnimada } from '@/hooks/useSaidaAnimada';
import { alinharAoPixel } from '@/utils/alinhamentoAoPixel';
import { segurarAnimacoes } from '@/utils/animacoesEmEspera';
import { atrasosDaOnda, atrasosDaVolta, escalaDeEntrada } from './ondaDaTela';
import styles from './TelaEmOnda.module.css';

const ESPALHAMENTO_DA_ENTRADA_MS = 360;
const DURACAO_DA_PECA_MS = 200;
const ATRASO_DA_PECA_MS = 30;
const DURACAO_DA_MOLDURA_MS = 200;
const ESPALHAMENTO_DA_SAIDA_MS = 90;
const DURACAO_DA_SAIDA_DA_PECA_MS = 140;
const DURACAO_DA_SAIDA_MS = 230;
const FOLGA_ENTRE_AS_TELAS_MS = 50;
const ESPERA_ANTES_DO_ESQUELETO_MS = 300;
const DURACAO_DO_ESQUELETO_MS = 200;
const ESPERA_MAXIMA_MS = 10000;
const CURVA_DA_MOLDURA = 'cubic-bezier(0.3, 0.5, 0.7, 0.9)';
const CURVA_DA_PECA = 'cubic-bezier(0.15, 0.3, 0.3, 0.9)';
const CURVA_DE_SAIDA = 'cubic-bezier(0.4, 0, 1, 1)';
const SELETOR_DA_PECA = '[data-onda], h2';
const ESTADO_ESPERANDO = 'esperando';

interface Movimento {
  elemento: HTMLElement;
  moldura: boolean;
}

function movimentoReduzido(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function estaNaJanela(elemento: Element): boolean {
  const area = elemento.getBoundingClientRect();
  return area.width > 0 && area.height > 0 && area.top < window.innerHeight && area.bottom > 0;
}

function pecaQueContem(elemento: Element, raiz: Element): Element | null {
  const acima = elemento.parentElement?.closest('[data-onda]') ?? null;
  return acima && raiz.contains(acima) ? acima : null;
}

function pecasDaTela(raiz: HTMLElement): HTMLElement[] {
  return [...raiz.querySelectorAll<HTMLElement>(SELETOR_DA_PECA)].filter(estaNaJanela);
}

function movimentosDaEntrada(raiz: HTMLElement, jaVistas: ReadonlySet<Element>): Movimento[] {
  const pecas = pecasDaTela(raiz);
  const comConteudo = new Set<Element>();
  const soltas = pecas.filter((peca) => {
    const acima = pecaQueContem(peca, raiz);
    if (peca.tagName === 'H2') return acima === null;
    if (acima?.getAttribute('data-onda') === 'peca') return false;
    if (acima) comConteudo.add(acima);
    return true;
  });

  return soltas
    .filter((peca) => !jaVistas.has(peca))
    .map((elemento) => ({ elemento, moldura: elemento.getAttribute('data-onda') === 'bloco' && comConteudo.has(elemento) }));
}

function pontoNaTela(elemento: Element, origem: DOMRect) {
  const area = elemento.getBoundingClientRect();
  return { x: area.left - origem.left, y: area.top - origem.top };
}

function pecaDaAnimacao(alvo: Element, atrasos: ReadonlyMap<Element, number>): Element | null {
  for (let atual: Element | null = alvo; atual; atual = atual.parentElement) {
    if (atrasos.has(atual)) return atual;
  }
  return null;
}

function acertarAnimacoesComAOnda(raiz: HTMLElement, atrasos: ReadonlyMap<Element, number>): void {
  raiz.getAnimations({ subtree: true }).forEach((animacao) => {
    const efeito = animacao.effect;
    if (!(animacao instanceof CSSAnimation) || !(efeito instanceof KeyframeEffect) || !efeito.target) return;
    if (animacao.playState === 'paused' || efeito.getComputedTiming().iterations === Infinity) return;

    const peca = pecaDaAnimacao(efeito.target, atrasos);
    if (peca === efeito.target) animacao.finish();
    else if (peca) animacao.currentTime = Number(animacao.currentTime ?? 0) - (atrasos.get(peca) ?? 0);
  });
}

function entrarEmOnda(raiz: HTMLElement, jaVistas: ReadonlySet<Element>): void {
  alinharAoPixel(pecasDaTela(raiz));
  const movimentos = movimentosDaEntrada(raiz, jaVistas);
  const origem = raiz.getBoundingClientRect();
  const atrasos = atrasosDaOnda(movimentos.map(({ elemento }) => pontoNaTela(elemento, origem)), ESPALHAMENTO_DA_ENTRADA_MS);
  acertarAnimacoesComAOnda(raiz, new Map(movimentos.map(({ elemento }, indice) => [elemento, atrasos[indice] ?? 0])));

  movimentos.forEach(({ elemento, moldura }, indice) => {
    const atraso = atrasos[indice] ?? 0;
    const largura = elemento.offsetWidth;
    if (moldura) {
      elemento.animate([{ opacity: 0, transform: `translateY(0)${escalaDeEntrada(largura, 0.99)}` }, { opacity: 1, transform: 'none' }], {
        duration: DURACAO_DA_MOLDURA_MS,
        delay: atraso,
        easing: CURVA_DA_MOLDURA,
        fill: 'backwards',
      });
      return;
    }
    elemento.animate([{ opacity: 0, transform: `translateY(10px)${escalaDeEntrada(largura, 0.98)}` }, { opacity: 1, transform: 'none' }], {
      duration: DURACAO_DA_PECA_MS,
      delay: atraso + ATRASO_DA_PECA_MS,
      easing: CURVA_DA_PECA,
      fill: 'backwards',
    });
  });
}

function sairEmOnda(copia: HTMLElement): number {
  const pecas = pecasDaTela(copia).filter((peca) => pecaQueContem(peca, copia) === null);
  const origem = copia.getBoundingClientRect();
  const atrasos = atrasosDaVolta(pecas.map((peca) => pontoNaTela(peca, origem)), ESPALHAMENTO_DA_SAIDA_MS);

  pecas.forEach((peca, indice) => {
    peca.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(6px) scale(0.98)' }], {
      duration: DURACAO_DA_SAIDA_DA_PECA_MS,
      delay: atrasos[indice] ?? 0,
      easing: CURVA_DE_SAIDA,
      fill: 'forwards',
    });
  });
  segurarTelaSemOnda(copia);
  return DURACAO_DA_SAIDA_MS;
}

function segurarTelaSemOnda(copia: HTMLElement): void {
  const palco = copia.parentElement?.querySelector<HTMLElement>(':scope > :not([inert])');
  if (!palco || palco.querySelector('[data-onda-tela]')) return;
  const espera = DURACAO_DA_SAIDA_MS + FOLGA_ENTRE_AS_TELAS_MS;
  segurarAnimacoes(palco, espera);
  palco.animate([{ opacity: 0 }, { opacity: 0, offset: espera / (espera + DURACAO_DO_ESQUELETO_MS), easing: 'ease-out' }, { opacity: 1 }], {
    duration: espera + DURACAO_DO_ESQUELETO_MS,
  });
}

function outraTelaSaindo(raiz: HTMLElement): boolean {
  return Boolean(raiz.closest('main')?.querySelector(':scope > [inert]'));
}

function estaPronta(raiz: HTMLElement): boolean {
  return Boolean(raiz.querySelector('h1')) && !raiz.querySelector('[aria-busy="true"]');
}

function revelarEsqueleto(raiz: HTMLElement): Set<Element> {
  delete raiz.dataset.ondaTela;
  raiz.animate([{ opacity: 0 }, { opacity: 1 }], { duration: DURACAO_DO_ESQUELETO_MS, easing: 'ease-out' });
  return new Set(pecasDaTela(raiz));
}

function useEntradaEmOnda(ref: RefObject<HTMLDivElement>): void {
  useLayoutEffect(() => {
    const raiz = ref.current;
    if (!raiz || movimentoReduzido() || document.visibilityState === 'hidden') return;

    raiz.dataset.ondaTela = ESTADO_ESPERANDO;
    const montagem = performance.now();
    let inicioDaEspera = montagem;
    let jaVistas: Set<Element> | null = null;
    let quadro = 0;

    const conferir = () => {
      const agora = performance.now();
      if (outraTelaSaindo(raiz)) inicioDaEspera = agora;
      else if (estaPronta(raiz)) {
        delete raiz.dataset.ondaTela;
        entrarEmOnda(raiz, jaVistas ?? new Set());
        return;
      } else if (!jaVistas && raiz.querySelector('h1') && agora - inicioDaEspera >= ESPERA_ANTES_DO_ESQUELETO_MS) {
        jaVistas = revelarEsqueleto(raiz);
      }
      if (agora - montagem >= ESPERA_MAXIMA_MS) {
        delete raiz.dataset.ondaTela;
        return;
      }
      quadro = requestAnimationFrame(conferir);
    };

    quadro = requestAnimationFrame(conferir);
    return () => cancelAnimationFrame(quadro);
  }, [ref]);
}

function OndaDaTela({ children }: { children: ReactNode }) {
  const ref = useSaidaAnimada<HTMLDivElement>('dissolver', sairEmOnda);
  useEntradaEmOnda(ref);

  return (
    <div ref={ref} className={styles.tela}>
      {children}
    </div>
  );
}

interface TelaEmOndaProps {
  ativa: boolean;
  children: ReactNode;
}

export function TelaEmOnda({ ativa, children }: TelaEmOndaProps) {
  return ativa ? <OndaDaTela>{children}</OndaDaTela> : <>{children}</>;
}
