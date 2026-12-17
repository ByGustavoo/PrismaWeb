import { alinharAoPixel } from '@/utils/alinhamentoAoPixel';

const DURACAO_ABERTURA_DA_ORIGEM_MS = 460;
const DURACAO_SAIDA_MS = 220;
const CURVA_DA_SAIDA = 'cubic-bezier(0.4, 0, 0.2, 1)';
const DURACAO_SAIDA_DA_FOLHA_MS = 220;
const ESCALA_MINIMA_DA_ORIGEM = 0.24;
const LARGURA_MAXIMA_DA_FOLHA_PX = 599;
const FOLGA_DA_FOLHA_PX = 12;

interface RolagemCopiada {
  elemento: Element;
  topo: number;
  esquerda: number;
}

interface CopiaDoModal {
  overlay: HTMLElement;
  rolagens: RolagemCopiada[];
}

function curva(nome: string, padrao: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(nome).trim() || padrao;
}

function movimentoReduzido(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function transformacaoAteAOrigem(painel: DOMRect, origem: DOMRect): string {
  const escala = Math.max(ESCALA_MINIMA_DA_ORIGEM, Math.min(1, origem.width / painel.width, origem.height / painel.height));
  const dx = origem.left + origem.width / 2 - (painel.left + painel.width / 2);
  const dy = origem.top + origem.height / 2 - (painel.top + painel.height / 2);
  return `translate(${dx}px, ${dy}px) scale(${escala})`;
}

export function abrirDaOrigem(panel: HTMLElement, overlay: HTMLElement | null, origem: DOMRect): Animation[] {
  alinharAoPixel([panel]);
  const alvo = panel.getBoundingClientRect();
  if (alvo.width === 0 || alvo.height === 0) return [];

  const easing = curva('--ease-out', 'ease-out');
  const animacoes = [
    panel.animate(
      [
        { transform: transformacaoAteAOrigem(alvo, origem), opacity: 0, offset: 0 },
        { opacity: 1, offset: 0.35 },
        { transform: 'translate(0, 0) scale(1)', opacity: 1, offset: 1 },
      ],
      { duration: DURACAO_ABERTURA_DA_ORIGEM_MS, easing },
    ),
  ];
  if (overlay) {
    animacoes.push(overlay.animate([{ opacity: 0 }, { opacity: 1 }], { duration: DURACAO_ABERTURA_DA_ORIGEM_MS * 0.7, easing }));
  }
  return animacoes;
}

function ehCampo(elemento: Element): elemento is HTMLInputElement | HTMLTextAreaElement {
  return elemento instanceof HTMLInputElement || elemento instanceof HTMLTextAreaElement;
}

function copiarModal(overlay: HTMLElement): CopiaDoModal {
  const copia = overlay.cloneNode(true) as HTMLElement;
  const espelhos = copia.querySelectorAll('*');
  const rolagens: RolagemCopiada[] = [];

  overlay.querySelectorAll('*').forEach((original, indice) => {
    const espelho = espelhos[indice];
    if (!espelho) return;
    if (original.scrollTop !== 0 || original.scrollLeft !== 0) {
      rolagens.push({ elemento: espelho, topo: original.scrollTop, esquerda: original.scrollLeft });
    }
    if (ehCampo(original) && ehCampo(espelho)) espelho.value = original.value;
    if (original instanceof HTMLInputElement && espelho instanceof HTMLInputElement) espelho.checked = original.checked;
  });

  return { overlay: copia, rolagens };
}

function pousarCopia({ overlay, rolagens }: CopiaDoModal): void {
  overlay.setAttribute('inert', '');
  overlay.setAttribute('aria-hidden', 'true');
  overlay.style.pointerEvents = 'none';
  overlay.style.zIndex = 'calc(var(--z-modal) - 1)';
  document.body.appendChild(overlay);

  rolagens.forEach(({ elemento, topo, esquerda }) => {
    elemento.scrollTop = topo;
    elemento.scrollLeft = esquerda;
  });

  overlay.getAnimations({ subtree: true }).forEach((animacao) => {
    try {
      animacao.finish();
    } catch {
      return;
    }
  });
}

function quadrosDoPainel(): { quadros: Keyframe[]; duracao: number; easing: string } {
  if (window.innerWidth <= LARGURA_MAXIMA_DA_FOLHA_PX) {
    return {
      quadros: [{ transform: 'translateY(0)' }, { transform: `translateY(calc(100% + ${FOLGA_DA_FOLHA_PX}px))` }],
      duracao: DURACAO_SAIDA_DA_FOLHA_MS,
      easing: curva('--ease-in', 'ease-in'),
    };
  }

  return {
    quadros: [
      { transform: 'translateY(0) scale(1)', opacity: 1 },
      { transform: 'translateY(24px) scale(0.92)', opacity: 0 },
    ],
    duracao: DURACAO_SAIDA_MS,
    easing: CURVA_DA_SAIDA,
  };
}

function animarSaida(overlay: HTMLElement): Animation[] {
  const painel = overlay.firstElementChild;
  if (!(painel instanceof HTMLElement)) return [];

  const { quadros, duracao, easing } = quadrosDoPainel();
  const fundo = getComputedStyle(overlay);

  return [
    painel.animate(quadros, { duration: duracao, easing, fill: 'forwards' }),
    overlay.animate(
      [
        { backgroundColor: fundo.backgroundColor, backdropFilter: fundo.backdropFilter },
        { backgroundColor: 'transparent', backdropFilter: 'blur(0px)' },
      ],
      { duration: duracao, easing: curva('--ease-out', 'ease-out'), fill: 'forwards' },
    ),
  ];
}

export function sairDoModal(overlay: HTMLElement, aoTerminar: () => void): void {
  const copia = movimentoReduzido() || document.hidden ? null : copiarModal(overlay);

  queueMicrotask(() => {
    if (overlay.isConnected) return;
    if (!copia) {
      aoTerminar();
      return;
    }

    pousarCopia(copia);
    const animacoes = animarSaida(copia.overlay);
    void Promise.all(animacoes.map((animacao) => animacao.finished))
      .catch(() => undefined)
      .finally(() => {
        copia.overlay.remove();
        aoTerminar();
      });
  });
}
