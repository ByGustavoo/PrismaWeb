interface FaixaDaBarra {
  minimo: number;
  maximo: number;
  passo: number;
}

const PARTES_POR_PAGINA = 9;

function saltoDaPagina({ minimo, maximo, passo }: FaixaDaBarra): number {
  return Math.max(Math.round((maximo - minimo) / PARTES_POR_PAGINA / passo), 1) * passo;
}

function dentroDaFaixa(valor: number, { minimo, maximo, passo }: FaixaDaBarra): number {
  const encaixado = minimo + Math.round((valor - minimo) / passo) * passo;
  return Math.min(Math.max(encaixado, minimo), maximo);
}

export function valorNaPosicao(parte: number, faixa: FaixaDaBarra): number {
  return dentroDaFaixa(faixa.minimo + parte * (faixa.maximo - faixa.minimo), faixa);
}

export function valorPelaTecla(tecla: string, valor: number, faixa: FaixaDaBarra): number | null {
  switch (tecla) {
    case 'ArrowRight':
    case 'ArrowUp':
      return dentroDaFaixa(valor + faixa.passo, faixa);
    case 'ArrowLeft':
    case 'ArrowDown':
      return dentroDaFaixa(valor - faixa.passo, faixa);
    case 'PageUp':
      return dentroDaFaixa(valor + saltoDaPagina(faixa), faixa);
    case 'PageDown':
      return dentroDaFaixa(valor - saltoDaPagina(faixa), faixa);
    case 'Home':
      return faixa.minimo;
    case 'End':
      return faixa.maximo;
    default:
      return null;
  }
}
