interface Ponto {
  x: number;
  y: number;
}

export interface Transformacao {
  centro: Ponto;
  escala: Ponto;
  deslocamento: Ponto;
}

const PARADO: Ponto = { x: 0, y: 0 };
const ESCALA_MINIMA_LEGIVEL = 0.05;
const POSICOES_DO_FLUXO = ['static', 'relative'];
const SELETOR_DO_ALINHADO = '[data-alinhado]';

const FOLGA_DO_ARREDONDAMENTO = 1e-6;

export function deslocamentoAteOPixel(posicao: number, densidade: number): number {
  return Math.round(posicao * densidade) / densidade - posicao;
}

export function deslocamentoAteOPixelAEsquerda(posicao: number, densidade: number): number {
  return Math.floor(posicao * densidade + FOLGA_DO_ARREDONDAMENTO) / densidade - posicao;
}

export function desfazerTransformacao(ponto: Ponto, { centro, escala, deslocamento }: Transformacao): Ponto {
  return {
    x: (ponto.x - centro.x - deslocamento.x) / escala.x + centro.x,
    y: (ponto.y - centro.y - deslocamento.y) / escala.y + centro.y,
  };
}

function transformacaoDe(elemento: Element, canto: Ponto): Transformacao | 'girada' | null {
  const estilo = getComputedStyle(elemento);
  if (estilo.transform === 'none') return null;

  const matriz = new DOMMatrixReadOnly(estilo.transform);
  if (matriz.b !== 0 || matriz.c !== 0) return 'girada';
  const [origemX = 0, origemY = 0] = estilo.transformOrigin.split(' ').map(parseFloat);
  const deslocamento = { x: matriz.e, y: matriz.f };
  return {
    centro: { x: canto.x + matriz.a * origemX - deslocamento.x, y: canto.y + matriz.d * origemY - deslocamento.y },
    escala: { x: matriz.a, y: matriz.d },
    deslocamento,
  };
}

function cantoNaTela(elemento: Element): Ponto {
  const area = elemento.getBoundingClientRect();
  return { x: area.left, y: area.top };
}

function cantoDepoisDaAnimacao(elemento: HTMLElement): Ponto | null {
  const linhagem: Element[] = [];
  for (let atual: Element | null = elemento; atual; atual = atual.parentElement) linhagem.unshift(atual);

  const desfeitas: Transformacao[] = [];
  const desfazerTodas = (ponto: Ponto) => desfeitas.reduce(desfazerTransformacao, ponto);
  for (const atual of linhagem) {
    const transformacao = transformacaoDe(atual, desfazerTodas(cantoNaTela(atual)));
    if (!transformacao) continue;
    if (transformacao === 'girada' || Math.min(transformacao.escala.x, transformacao.escala.y) < ESCALA_MINIMA_LEGIVEL) return null;
    desfeitas.push(transformacao);
  }

  const canto = desfazerTodas(cantoNaTela(elemento));
  return { x: canto.x + window.scrollX, y: canto.y + window.scrollY };
}

function deslocamentoDeQuemContem(elemento: Element, deslocamentos: ReadonlyMap<Element, Ponto>): Ponto {
  for (let acima = elemento.parentElement; acima; acima = acima.parentElement) {
    const deslocamento = deslocamentos.get(acima);
    if (deslocamento) return deslocamento;
  }
  return PARADO;
}

function podeAlinhar(elemento: HTMLElement): boolean {
  if (elemento.matches(SELETOR_DO_ALINHADO)) return true;
  const { position, top, left } = getComputedStyle(elemento);
  return POSICOES_DO_FLUXO.includes(position) && [top, left].every((valor) => valor === 'auto' || parseFloat(valor) === 0);
}

function comOsJaAlinhados(elementos: readonly HTMLElement[]): HTMLElement[] {
  const internos = elementos.flatMap((elemento) => [...elemento.querySelectorAll<HTMLElement>(SELETOR_DO_ALINHADO)]);
  return [...new Set([...elementos, ...internos])];
}

export function alinharAoPixel(elementos: readonly HTMLElement[]): void {
  const pecas = comOsJaAlinhados(elementos).filter(podeAlinhar);
  pecas.forEach((peca) => {
    peca.style.removeProperty('left');
    peca.style.removeProperty('top');
  });

  const densidade = window.devicePixelRatio || 1;
  const deslocamentos = new Map<HTMLElement, Ponto>();
  pecas.forEach((peca) => {
    const canto = cantoDepoisDaAnimacao(peca);
    if (!canto) return;
    deslocamentos.set(peca, { x: deslocamentoAteOPixelAEsquerda(canto.x, densidade), y: deslocamentoAteOPixel(canto.y, densidade) });
  });

  deslocamentos.forEach((deslocamento, peca) => {
    const herdado = deslocamentoDeQuemContem(peca, deslocamentos);
    peca.dataset.alinhado = '';
    Object.assign(peca.style, {
      position: 'relative',
      left: `${deslocamento.x - herdado.x}px`,
      top: `${deslocamento.y - herdado.y}px`,
    });
  });
}

function criaCamada(animacao: Animation, elemento: HTMLElement): boolean {
  const efeito = animacao.effect;
  if (!(efeito instanceof KeyframeEffect) || efeito.pseudoElement) return false;
  if (efeito.getComputedTiming().iterations === Infinity) return false;
  const quadros = efeito.getKeyframes();
  if (quadros.some((quadro) => 'transform' in quadro)) return true;
  return quadros.some((quadro) => 'opacity' in quadro) && getComputedStyle(elemento).position !== 'static';
}

function quemPosiciona(elemento: HTMLElement): HTMLElement {
  const { position, top, left } = getComputedStyle(elemento);
  const preenche = position === 'absolute' && parseFloat(top) === 0 && parseFloat(left) === 0;
  return preenche && elemento.offsetParent instanceof HTMLElement ? elemento.offsetParent : elemento;
}

export function alinharNaChegada(): () => void {
  const chegando = new Set<HTMLElement>();
  let quadro = 0;

  const alinhar = () => {
    quadro = 0;
    alinharAoPixel([...chegando].filter((elemento) => elemento.isConnected));
    chegando.clear();
  };

  const aoComecar = ({ target }: AnimationEvent) => {
    if (!(target instanceof HTMLElement) || !target.getAnimations().some((animacao) => criaCamada(animacao, target))) return;
    chegando.add(quemPosiciona(target));
    if (quadro === 0) quadro = requestAnimationFrame(alinhar);
  };

  document.addEventListener('animationstart', aoComecar, true);
  return () => {
    document.removeEventListener('animationstart', aoComecar, true);
    cancelAnimationFrame(quadro);
  };
}
