export interface MedidasDaLista {
  disponivel: number;
  cabecalho: number;
  item: number;
  espaco: number;
}

const FOLGA_DE_ARREDONDAMENTO_PX = 0.5;

export function itensQueCabem({ disponivel, cabecalho, item, espaco }: MedidasDaLista, maximo: number): number {
  if (item <= 0) return maximo;
  const cabem = Math.floor((disponivel - cabecalho + espaco + FOLGA_DE_ARREDONDAMENTO_PX) / (item + espaco));
  return Math.min(maximo, Math.max(1, cabem));
}
