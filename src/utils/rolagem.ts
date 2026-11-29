export function rolagemDe(element: HTMLElement): HTMLElement | null {
  let node = element.parentElement;
  while (node) {
    const overflow = getComputedStyle(node).overflowY;
    if (overflow === 'auto' || overflow === 'scroll') return node;
    node = node.parentElement;
  }
  return null;
}

export function revelarTopo(element: HTMLElement, espacoAbaixo: number, behavior: ScrollBehavior) {
  const scroller = rolagemDe(element);
  if (!scroller) return;
  const limit = scroller.getBoundingClientRect().bottom - espacoAbaixo;
  const top = element.getBoundingClientRect().top;
  if (top > limit) scroller.scrollBy({ top: top - limit, behavior });
}
