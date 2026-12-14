import { describe, expect, it } from 'vitest';
import { SEM_CARTAO, entradaInicial, paraFiltro } from './entrada';

const base = { ...entradaInicial(''), idCartao: 'cartao-1' };

describe('paraFiltro', () => {
  it('espera a escolha do cartao antes de pedir a simulacao', () => {
    expect(paraFiltro(entradaInicial(''))).toBeNull();
  });

  it('manda cartao e parcelas sempre juntos', () => {
    expect(paraFiltro(base)).toEqual({ idCartao: 'cartao-1', parcelas: 10 });
    expect(paraFiltro({ ...base, idCartao: SEM_CARTAO, valorAVista: '100,00' })).toEqual({ valorAVista: 100 });
  });

  it('nao manda valor zerado, negativo ou fora do formato', () => {
    expect(paraFiltro({ ...base, valorAVista: '0,00', saldoMinimo: '-5,00' })).toEqual({ idCartao: 'cartao-1', parcelas: 10 });
  });

  it('so manda o total parcelado quando ha preco a vista', () => {
    expect(paraFiltro({ ...base, valorParcelado: '120,00' })).not.toHaveProperty('valorParcelado');
    expect(paraFiltro({ ...base, valorAVista: '100,00', valorParcelado: '120,00' })).toEqual({
      valorAVista: 100,
      valorParcelado: 120,
      idCartao: 'cartao-1',
      parcelas: 10,
    });
  });
});
