import { useState } from 'react';
import { useNotificacoes } from '@/providers/ProvedorNotificacoes';

export interface ConfirmacaoGravacao {
  titulo: string;
  descricao?: string;
}

export type Gravar = (pedido: () => Promise<unknown>, confirmacao: ConfirmacaoGravacao | null, falha: string) => Promise<boolean>;

export function useGravacao() {
  const toast = useNotificacoes();
  const [salvando, setSalvando] = useState(false);

  const gravar: Gravar = async (pedido, confirmacao, falha) => {
    setSalvando(true);

    try {
      await pedido();
      if (confirmacao) toast.sucesso(confirmacao.titulo, confirmacao.descricao);
      return true;
    } catch (causa) {
      toast.erro(falha, causa);
      return false;
    } finally {
      setSalvando(false);
    }
  };

  return { salvando, gravar };
}
