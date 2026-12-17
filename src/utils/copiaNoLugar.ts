export function copiarNoLugar(original: HTMLElement): HTMLElement {
  const area = original.getBoundingClientRect();
  const copia = original.cloneNode(true) as HTMLElement;
  const camposDaCopia = copia.querySelectorAll('input, textarea');

  original.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('input, textarea').forEach((campo, indice) => {
    const espelho = camposDaCopia[indice];
    if (espelho instanceof HTMLInputElement || espelho instanceof HTMLTextAreaElement) espelho.value = campo.value;
  });
  copia.querySelectorAll('[id]:not(svg *)').forEach((elemento) => elemento.removeAttribute('id'));
  copia.removeAttribute('id');
  copia.setAttribute('inert', '');
  copia.setAttribute('aria-hidden', 'true');
  Object.assign(copia.style, {
    position: 'fixed',
    top: `${area.top}px`,
    left: `${area.left}px`,
    width: `${area.width}px`,
    height: `${area.height}px`,
    minHeight: '0',
    margin: '0',
    zIndex: '1',
    pointerEvents: 'none',
  });

  return copia;
}

export function terminarAnimacoes(elemento: HTMLElement): void {
  elemento.getAnimations({ subtree: true }).forEach((animacao) => {
    try {
      animacao.finish();
    } catch {
      animacao.cancel();
    }
  });
}
