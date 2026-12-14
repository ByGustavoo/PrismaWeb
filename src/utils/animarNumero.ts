function desacelerar(progresso: number): number {
  return 1 - (1 - progresso) ** 3;
}

export function prefereMenosMovimento(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function animarNumero(de: number, ate: number, duracao: number, aoAndar: (valor: number) => void, aoChegar?: () => void) {
  const inicio = performance.now();
  let quadro = 0;

  const andar = (agora: number) => {
    const progresso = Math.min(Math.max((agora - inicio) / duracao, 0), 1);
    aoAndar(progresso === 1 ? ate : de + (ate - de) * desacelerar(progresso));
    if (progresso < 1) quadro = requestAnimationFrame(andar);
    else aoChegar?.();
  };

  quadro = requestAnimationFrame(andar);
  return () => cancelAnimationFrame(quadro);
}
