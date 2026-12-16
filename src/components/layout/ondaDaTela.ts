export interface PontoDaOnda {
  x: number;
  y: number;
}

const PESO_HORIZONTAL = 0.55;

function distanciaDoCanto({ x, y }: PontoDaOnda): number {
  return Math.max(0, x) * PESO_HORIZONTAL + Math.max(0, y);
}

export function atrasosDaOnda(pontos: readonly PontoDaOnda[], espalhamento: number): number[] {
  const distancias = pontos.map(distanciaDoCanto);
  const maior = Math.max(0, ...distancias);
  if (maior === 0) return distancias.map(() => 0);
  return distancias.map((distancia) => Math.round((distancia / maior) * espalhamento));
}

export function atrasosDaVolta(pontos: readonly PontoDaOnda[], espalhamento: number): number[] {
  return atrasosDaOnda(pontos, espalhamento).map((atraso) => espalhamento - atraso);
}
