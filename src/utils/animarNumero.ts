import { avancarContagem, valorDaContagem } from './contagem';

export function prefereMenosMovimento(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function animarNumero(de: number, ate: number, duracao: number, aoAndar: (valor: number) => void, aoChegar?: () => void) {
  let anterior: number | null = null;
  let decorrido = 0;
  let quadro = 0;

  const andar = (agora: number) => {
    decorrido = avancarContagem(decorrido, agora - (anterior ?? agora), duracao);
    anterior = agora;
    aoAndar(valorDaContagem(de, ate, decorrido, duracao));
    if (decorrido < duracao) quadro = requestAnimationFrame(andar);
    else aoChegar?.();
  };

  quadro = requestAnimationFrame(andar);
  return () => cancelAnimationFrame(quadro);
}
