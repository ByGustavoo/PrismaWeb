const PASSOS_EIXO = 4;

const PASSOS_REDONDOS = [1, 2, 2.5, 5, 10];

const FOLGA_MINIMA_SERIE_PLANA = 0.02;

export interface EixoRedondo {
  domain: [number, number];
  ticks: number[];
}

export function eixoRedondo(min: number, max: number): EixoRedondo {
  const raw = (max - min) / PASSOS_EIXO;
  const magnitude = 10 ** Math.floor(Math.log10(raw || 1));
  const multiplier = PASSOS_REDONDOS.find((value) => magnitude * value >= raw) ?? 10;
  const step = magnitude * multiplier;

  const start = Math.floor(min / step) * step;
  const end = Math.ceil(max / step) * step;

  const ticks: number[] = [];
  for (let value = start; value <= end + step / 2; value += step) {
    ticks.push(Math.round(value * 100) / 100);
  }

  return { domain: [start, end], ticks };
}

export function eixoDosValores(valores: number[]): EixoRedondo | null {
  const finitos = valores.filter((valor) => Number.isFinite(valor));
  if (finitos.length === 0) return null;

  const menor = Math.min(...finitos);
  const maior = Math.max(...finitos);
  if (menor !== maior) return eixoRedondo(menor, maior);

  const folga = Math.max(Math.abs(menor) * FOLGA_MINIMA_SERIE_PLANA, 1);
  return eixoRedondo(menor - folga, maior + folga);
}
