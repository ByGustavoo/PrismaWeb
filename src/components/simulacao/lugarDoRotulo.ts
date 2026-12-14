export interface Ponto {
  x: number;
  y: number;
}

export interface Caixa {
  x: number;
  y: number;
  largura: number;
  altura: number;
}

interface Obstaculos {
  linhas: Ponto[][];
  caixas: Caixa[];
}

const FOLGA_CONFORTAVEL = 10;
const PASSO_DA_AMOSTRA = 4;

function alturaDaLinha(linha: Ponto[], x: number): number | null {
  for (let indice = 1; indice < linha.length; indice += 1) {
    const inicio = linha[indice - 1];
    const fim = linha[indice];
    if (!inicio || !fim || x < inicio.x || x > fim.x) continue;

    const avanco = fim.x === inicio.x ? 0 : (x - inicio.x) / (fim.x - inicio.x);
    return inicio.y + (fim.y - inicio.y) * avanco;
  }

  return null;
}

function folgaDaLinha(caixa: Caixa, linha: Ponto[]): number {
  let menor = Infinity;

  for (let x = caixa.x; x <= caixa.x + caixa.largura; x += PASSO_DA_AMOSTRA) {
    const y = alturaDaLinha(linha, x);
    if (y !== null) menor = Math.min(menor, Math.max(caixa.y - y, y - (caixa.y + caixa.altura)));
  }

  return menor;
}

function folgaDaCaixa(caixa: Caixa, outra: Caixa): number {
  const horizontal = Math.max(outra.x - (caixa.x + caixa.largura), caixa.x - (outra.x + outra.largura));
  const vertical = Math.max(outra.y - (caixa.y + caixa.altura), caixa.y - (outra.y + outra.altura));
  return Math.max(horizontal, vertical);
}

function folga(caixa: Caixa, { linhas, caixas }: Obstaculos): number {
  return Math.min(...linhas.map((linha) => folgaDaLinha(caixa, linha)), ...caixas.map((outra) => folgaDaCaixa(caixa, outra)));
}

export function lugarDoRotulo(candidatos: Caixa[], obstaculos: Obstaculos): Caixa | null {
  const avaliados = candidatos.map((caixa) => ({ caixa, folga: folga(caixa, obstaculos) }));
  const confortavel = avaliados.find((avaliado) => avaliado.folga >= FOLGA_CONFORTAVEL);
  if (confortavel) return confortavel.caixa;

  return avaliados.reduce<(typeof avaliados)[number] | null>(
    (melhor, avaliado) => (melhor === null || avaliado.folga > melhor.folga ? avaliado : melhor),
    null,
  )?.caixa ?? null;
}
