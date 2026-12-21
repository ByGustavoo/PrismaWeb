import { describe, expect, it } from 'vitest';
import type { LancamentoResponseDTO } from '@/types';
import { seloDoLancamento } from './lancamento';

const base: LancamentoResponseDTO = {
  id: 'lan-1',
  descricao: 'Mercado',
  valor: 542,
  tipo: 'DESPESA',
  situacao: 'PAGO',
  forma: 'CARTAO_CREDITO',
  data: '2026-12-24',
  categoria: null,
  idOrigem: 'car-1',
  nomeOrigem: 'Aurora Platinum',
};

describe('seloDoLancamento', () => {
  it('mostra a parcela como numero e total', () => {
    expect(seloDoLancamento({ ...base, parcela: { idCompra: 'cmp-1', numero: 2, total: 3 } })).toBe('Parcela 2/3');
  });

  it('marca o lancamento gerado por uma recorrente', () => {
    expect(seloDoLancamento({ ...base, recorrente: { id: 'rec-1', frequencia: 'MENSAL' } })).toBe('Recorrente');
  });

  it('nao poe selo no lancamento avulso', () => {
    expect(seloDoLancamento(base)).toBeUndefined();
  });
});
