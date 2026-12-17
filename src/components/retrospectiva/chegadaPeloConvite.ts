import { segurarAnimacoes } from '@/utils/animacoesEmEspera';
import { copiarNoLugar, terminarAnimacoes } from '@/utils/copiaNoLugar';

const ATRIBUTO_ANO_DO_CONVITE = 'data-ano-em-voo';

const DURACAO_SAIDA_DA_TELA_MS = 300;
const ATRASO_DO_VOO_MS = 80;
const DURACAO_DO_VOO_MS = 760;
const DURACAO_DA_TROCA_MS = 160;
const DURACAO_CHEGADA_DA_TELA_MS = 600;
const ESPERA_MAXIMA_PELA_TELA_MS = 1500;
const CURVA_DA_SAIDA = 'cubic-bezier(0.4, 0, 1, 1)';
const CURVA_DO_VOO = 'cubic-bezier(0.5, 0, 0.1, 1)';

interface Caixa {
  left: number;
  top: number;
  width: number;
  height: number;
}

interface EstiloDoAno {
  fontFamily: string;
  fontWeight: string;
  fontSize: string;
  letterSpacing: string;
}

interface Partida {
  copia: HTMLElement;
  area: Caixa;
  texto: string;
  estilo: EstiloDoAno;
  desistencia: number;
}

let partida: Partida | null = null;

export function deslocamentoDoVoo(origem: Caixa, alvo: Caixa, escala: number): { x: number; y: number } {
  return {
    x: alvo.left - origem.left,
    y: alvo.top + alvo.height / 2 - (origem.top + (origem.height * escala) / 2),
  };
}

function semMovimento(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches || document.visibilityState === 'hidden';
}

function apagar(elemento: HTMLElement, duracao: number, curva: string): void {
  const remover = () => elemento.remove();
  elemento.animate([{ opacity: 1 }, { opacity: 0 }], { duration: duracao, easing: curva, fill: 'forwards' }).finished.then(remover, remover);
}

function tomarPartida(): Partida | null {
  const atual = partida;
  partida = null;
  if (atual) window.clearTimeout(atual.desistencia);
  return atual;
}

function desistir(): void {
  const atual = tomarPartida();
  if (atual) apagar(atual.copia, DURACAO_SAIDA_DA_TELA_MS, CURVA_DA_SAIDA);
}

export function partirDoConvite(ano: HTMLElement | null): void {
  const raiz = document.getElementById('root');
  if (!ano || !raiz || semMovimento()) return;

  tomarPartida()?.copia.remove();
  ano.setAttribute(ATRIBUTO_ANO_DO_CONVITE, '');
  const copia = copiarNoLugar(raiz);
  ano.removeAttribute(ATRIBUTO_ANO_DO_CONVITE);
  copia.style.background = 'var(--canvas)';
  document.body.appendChild(copia);
  terminarAnimacoes(copia);

  const { left, top, width, height } = ano.getBoundingClientRect();
  const { fontFamily, fontWeight, fontSize, letterSpacing } = getComputedStyle(ano);
  partida = {
    copia,
    area: { left, top, width, height },
    texto: ano.textContent ?? '',
    estilo: { fontFamily, fontWeight, fontSize, letterSpacing },
    desistencia: window.setTimeout(desistir, ESPERA_MAXIMA_PELA_TELA_MS),
  };
}

function areaDoTexto(elemento: HTMLElement, texto: string): Caixa | null {
  if (!texto) return null;
  const andar = document.createTreeWalker(elemento, NodeFilter.SHOW_TEXT);
  for (let no = andar.nextNode(); no; no = andar.nextNode()) {
    const posicao = no.textContent?.indexOf(texto) ?? -1;
    if (posicao < 0) continue;
    const trecho = document.createRange();
    trecho.setStart(no, posicao);
    trecho.setEnd(no, posicao + texto.length);
    const { left, top, width, height } = trecho.getBoundingClientRect();
    return { left, top, width, height };
  }
  return null;
}

function montarVoo(atual: Partida, titulo: HTMLElement) {
  const destino = getComputedStyle(titulo);
  const tamanhoOrigem = parseFloat(atual.estilo.fontSize);
  const tamanhoDestino = parseFloat(destino.fontSize);
  const espacamento = (parseFloat(destino.letterSpacing) || 0) / tamanhoDestino;

  const voo = document.createElement('div');
  voo.setAttribute('aria-hidden', 'true');
  Object.assign(voo.style, {
    position: 'fixed',
    left: `${atual.area.left}px`,
    top: `${atual.area.top}px`,
    zIndex: '2',
    lineHeight: '1',
    whiteSpace: 'nowrap',
    color: 'var(--text)',
    pointerEvents: 'none',
    transformOrigin: '0 0',
    fontFamily: destino.fontFamily,
    fontWeight: destino.fontWeight,
    fontSize: `${tamanhoOrigem}px`,
    letterSpacing: `${espacamento}em`,
  });
  voo.textContent = atual.texto;
  document.body.appendChild(voo);

  const altura = voo.getBoundingClientRect().height;
  voo.style.top = `${atual.area.top + (atual.area.height - altura) / 2}px`;

  return { voo, escala: tamanhoDestino / tamanhoOrigem };
}

function voar(atual: Partida, titulo: HTMLElement, alvo: Caixa): () => void {
  const { voo, escala } = montarVoo(atual, titulo);
  const partidaDoVoo = voo.getBoundingClientRect();
  const { x, y } = deslocamentoDoVoo(partidaDoVoo, alvo, escala);
  const tempo = { duration: DURACAO_DO_VOO_MS, delay: ATRASO_DO_VOO_MS, easing: CURVA_DO_VOO, fill: 'both' as const };

  const espera = titulo.animate([{ opacity: 0 }, { opacity: 0 }], { duration: ATRASO_DO_VOO_MS + DURACAO_DO_VOO_MS, fill: 'forwards' });
  const movimento = voo.animate([{ transform: 'translate(0, 0) scale(1)' }, { transform: `translate(${x}px, ${y}px) scale(${escala})` }], tempo);

  movimento.finished.then(
    () => {
      espera.cancel();
      titulo.animate([{ opacity: 0 }, { opacity: 1 }], { duration: DURACAO_DA_TROCA_MS, easing: 'ease-out' });
      apagar(voo, DURACAO_DA_TROCA_MS, 'ease-in');
    },
    () => voo.remove(),
  );

  return () => {
    movimento.cancel();
    voo.remove();
  };
}

export function chegarPeloConvite(tela: HTMLElement, titulo: HTMLElement | null): () => void {
  const atual = tomarPartida();
  if (!atual) return () => undefined;

  const { copia } = atual;
  if (titulo) titulo.style.animation = 'none';
  const alvo = titulo ? areaDoTexto(titulo, atual.texto) : null;
  apagar(copia, DURACAO_SAIDA_DA_TELA_MS, CURVA_DA_SAIDA);
  if (!titulo || !alvo) return () => copia.remove();

  copia.querySelector<HTMLElement>(`[${ATRIBUTO_ANO_DO_CONVITE}]`)?.style.setProperty('visibility', 'hidden');
  segurarAnimacoes(tela, ATRASO_DO_VOO_MS + DURACAO_DO_VOO_MS);
  tela.animate([{ opacity: 0 }, { opacity: 0, offset: 0.3 }, { opacity: 1 }], { duration: DURACAO_CHEGADA_DA_TELA_MS });
  const desfazerVoo = voar(atual, titulo, alvo);

  return () => {
    copia.remove();
    desfazerVoo();
  };
}
