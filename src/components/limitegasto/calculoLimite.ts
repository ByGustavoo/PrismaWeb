import type { LimiteGastoRequestDTO, LimiteGastoResponseDTO } from '@/types';

interface LimiteCalculado {
  regra: 'RENDA' | 'COSTUME';
  valor: number;
}

function parteDe(base: number, percentual: number): number {
  return Math.round((Math.round(base * 100) * percentual) / 100) / 100;
}

export function limitePelaRenda({ renda, percentualRenda }: LimiteGastoResponseDTO): number | null {
  return renda === undefined ? null : parteDe(renda, percentualRenda);
}

export function limitePeloCostume({ costume, percentualCostume }: LimiteGastoResponseDTO): number | null {
  return costume === undefined ? null : parteDe(costume, 100 - percentualCostume);
}

export function diferenca(base: number | undefined, limite: number | null): number | null {
  return base === undefined || limite === null ? null : Math.round((base - limite) * 100) / 100;
}

export function limiteQueVale(limite: LimiteGastoResponseDTO): LimiteCalculado | null {
  const pelaRenda = limite.rendaAtiva ? limitePelaRenda(limite) : null;
  const peloCostume = limite.costumeAtivo ? limitePeloCostume(limite) : null;

  if (peloCostume !== null && (pelaRenda === null || peloCostume < pelaRenda)) return { regra: 'COSTUME', valor: peloCostume };
  return pelaRenda === null ? null : { regra: 'RENDA', valor: pelaRenda };
}

export function paraEnvio(limite: LimiteGastoResponseDTO): LimiteGastoRequestDTO {
  return {
    rendaAtiva: limite.rendaAtiva,
    percentualRenda: limite.percentualRenda,
    costumeAtivo: limite.costumeAtivo,
    percentualCostume: limite.percentualCostume,
  };
}
