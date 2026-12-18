interface Ponto {
  x: number;
  y: number;
}

export function pontosDaSerie(valores: number[], largura: number, altura: number): Ponto[] {
  if (valores.length === 0) return [];
  const minimo = Math.min(...valores);
  const maximo = Math.max(...valores);
  const faixa = maximo - minimo || 1;
  const passo = valores.length > 1 ? largura / (valores.length - 1) : 0;

  return valores.map((valor, indice) => ({
    x: valores.length > 1 ? indice * passo : largura / 2,
    y: maximo === minimo ? altura / 2 : altura - ((valor - minimo) / faixa) * altura,
  }));
}

export function caminhoDaSerie(valores: number[], largura: number, altura: number): string {
  return pontosDaSerie(valores, largura, altura)
    .map((ponto, indice) => `${indice === 0 ? 'M' : 'L'}${arredondar(ponto.x)},${arredondar(ponto.y)}`)
    .join(' ');
}

export function alturasDasBarras(valores: number[], altura: number, minima: number): number[] {
  const maior = Math.max(...valores.map(Math.abs), 0);
  if (maior === 0) return valores.map(() => minima);
  return valores.map((valor) => Math.max(minima, (Math.abs(valor) / maior) * altura));
}

function arredondar(valor: number): number {
  return Math.round(valor * 10) / 10;
}
