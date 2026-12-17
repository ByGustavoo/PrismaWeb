export const DURACAO_DA_CONTAGEM_MS = 1200;

const AVANCO_MAXIMO_POR_QUADRO_MS = 34;
const QUADROS_DA_CONTAGEM = 72;

export function avancarContagem(decorrido: number, intervalo: number, duracao = DURACAO_DA_CONTAGEM_MS): number {
  const avanco = Math.min(Math.max(intervalo, 0), AVANCO_MAXIMO_POR_QUADRO_MS);
  return Math.min(decorrido + avanco, duracao);
}

export function valorDaContagem(de: number, ate: number, decorrido: number, duracao = DURACAO_DA_CONTAGEM_MS): number {
  if (decorrido >= duracao) return ate;
  return de + (ate - de) * (1 - (1 - decorrido / duracao) ** 2);
}

export function quadrosDaContagem(alvo: number): number[] {
  const ultimo = QUADROS_DA_CONTAGEM - 1;
  return Array.from({ length: QUADROS_DA_CONTAGEM }, (_, quadro) => valorDaContagem(0, alvo, quadro, ultimo));
}
