const SELETOR_ORIGEM_MODAL = '[data-origem-modal]';
const ATRIBUTO_ORIGEM_ATIVA = 'data-origem-ativa';
const VALIDADE_DO_TOQUE_MS = 1500;

let ultimoToque: { alvo: Element; instante: number } | null = null;
const aberturasPorOrigem = new WeakMap<Element, Set<object>>();

document.addEventListener(
  'pointerdown',
  (event) => {
    ultimoToque = event.target instanceof Element ? { alvo: event.target, instante: performance.now() } : null;
  },
  true,
);

document.addEventListener(
  'keydown',
  () => {
    ultimoToque = null;
  },
  true,
);

function alvoDaInteracao(): Element | null {
  if (ultimoToque && performance.now() - ultimoToque.instante < VALIDADE_DO_TOQUE_MS) return ultimoToque.alvo;
  return document.activeElement;
}

export function elementoDeOrigem(): Element | null {
  const origem = alvoDaInteracao()?.closest(SELETOR_ORIGEM_MODAL) ?? null;
  return origem?.isConnected ? origem : null;
}

export function marcarOrigemAtiva(origem: Element, abertura: object): void {
  const aberturas = aberturasPorOrigem.get(origem) ?? new Set<object>();
  aberturas.add(abertura);
  aberturasPorOrigem.set(origem, aberturas);
  origem.setAttribute(ATRIBUTO_ORIGEM_ATIVA, '');
}

export function liberarOrigemAtiva(origem: Element, abertura: object): void {
  const aberturas = aberturasPorOrigem.get(origem);
  aberturas?.delete(abertura);
  if (!aberturas || aberturas.size === 0) origem.removeAttribute(ATRIBUTO_ORIGEM_ATIVA);
}
