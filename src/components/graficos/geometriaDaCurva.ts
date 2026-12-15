interface PontoDaCurva {
  x: number;
  y: number;
}

interface GeometriaDaCurva {
  linha: string;
  area: string;
  pontos: PontoDaCurva[];
  primeiro: PontoDaCurva;
  ultimo: PontoDaCurva;
  mediaY: number | null;
}

interface OpcoesDaCurva {
  largura: number;
  altura: number;
  degrau?: boolean;
  media?: number;
  respiroTopo?: number;
  respiroBase?: number;
  respiroLados?: number;
}

const FOLGA_DA_FAIXA = 0.18;

function faixaDosValores(valores: number[]): { menor: number; maior: number } {
  const menor = Math.min(...valores);
  const maior = Math.max(...valores);

  if (maior === menor) {
    const folga = Math.abs(maior) * 0.1 || 1;
    return { menor: menor - folga, maior: maior + folga };
  }

  const folga = (maior - menor) * FOLGA_DA_FAIXA;
  return { menor: menor - folga, maior: maior + folga };
}

function caminho(pontos: PontoDaCurva[]): string {
  return pontos.map((ponto, indice) => `${indice ? 'L' : 'M'}${ponto.x.toFixed(1)} ${ponto.y.toFixed(1)}`).join('');
}

function pontosEmDegrau(valores: number[], inicio: number, passo: number, y: (valor: number) => number): PontoDaCurva[] {
  return valores.flatMap((valor, indice) => [
    { x: inicio + indice * passo, y: y(valor) },
    { x: inicio + (indice + 1) * passo, y: y(valor) },
  ]);
}

export function geometriaDaCurva(valores: number[], opcoes: OpcoesDaCurva): GeometriaDaCurva | null {
  const { largura, altura, degrau = false, media } = opcoes;
  const topo = opcoes.respiroTopo ?? 20;
  const base = opcoes.respiroBase ?? 4;
  const lados = opcoes.respiroLados ?? 4;

  if (valores.length === 0 || largura <= lados * 2 || altura <= topo + base) return null;

  const { menor, maior } = faixaDosValores(valores);
  const y = (valor: number) => topo + (1 - (valor - menor) / (maior - menor)) * (altura - topo - base);
  const util = largura - lados * 2;
  const unico = valores.length === 1;
  const iguais = Math.min(...valores) === Math.max(...valores);

  const pontos = unico
    ? [{ x: largura / 2, y: y(valores[0] ?? 0) }]
    : valores.map((valor, indice) => ({ x: lados + (indice * util) / (valores.length - 1), y: y(valor) }));

  const tracado = degrau && !unico ? pontosEmDegrau(valores, lados, util / valores.length, y) : pontos;
  const primeiro = tracado[0] ?? { x: lados, y: altura / 2 };
  const ultimo = tracado[tracado.length - 1] ?? primeiro;
  const linha = caminho(tracado);

  return {
    linha,
    area: unico ? '' : `${linha}L${ultimo.x.toFixed(1)} ${altura - base}L${primeiro.x.toFixed(1)} ${altura - base}Z`,
    pontos,
    primeiro,
    ultimo,
    mediaY: media === undefined || unico || iguais ? null : y(media),
  };
}
