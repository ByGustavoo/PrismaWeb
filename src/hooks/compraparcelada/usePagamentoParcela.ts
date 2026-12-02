import { useCallback, useState } from 'react';
import { useNotificacoes } from '@/providers/ProvedorNotificacoes';
import { compraParceladaService } from '@/services';
import type { ID } from '@/types';

interface ParcelaAlvo {
  idCompra: ID;
  descricao: string;
  numero: number;
  totalParcelas: number;
  pagamentoAntecipado: boolean;
}

interface ParcelaEmEspera {
  idCompra: ID;
  numero: number;
}

interface Envio<T> extends ParcelaEmEspera {
  origem: T;
}

async function gravarPagamentoParcela(alvo: ParcelaAlvo): Promise<string> {
  const aVista = alvo.totalParcelas === 1;

  if (alvo.pagamentoAntecipado) {
    await compraParceladaService.desfazerPagamentoParcela(alvo.idCompra, alvo.numero);
    return aVista ? 'Pagamento da compra desfeito!' : 'Pagamento da parcela desfeito!';
  }

  await compraParceladaService.registrarPagamentoParcela(alvo.idCompra, alvo.numero);
  return aVista ? 'Compra paga e lançada em despesas!' : 'Parcela paga e lançada em despesas!';
}

function rotuloDaParcela(alvo: ParcelaAlvo): string {
  return alvo.totalParcelas === 1 ? alvo.descricao : `${alvo.numero}/${alvo.totalParcelas} — ${alvo.descricao}`;
}

export function usePagamentoParcela<T>(dados: T, aoConcluir: () => void) {
  const toast = useNotificacoes();
  const [envio, setEnvio] = useState<Envio<T> | null>(null);

  const emEspera: ParcelaEmEspera | null = envio !== null && envio.origem === dados ? envio : null;

  const alternar = useCallback(
    async (alvo: ParcelaAlvo): Promise<boolean> => {
      setEnvio({ idCompra: alvo.idCompra, numero: alvo.numero, origem: dados });

      try {
        toast.sucesso(await gravarPagamentoParcela(alvo), rotuloDaParcela(alvo));

        aoConcluir();
        return true;
      } catch (erro) {
        toast.erro(
          alvo.pagamentoAntecipado ? 'Não foi possível desfazer o pagamento!' : 'Não foi possível registrar o pagamento!',
          erro,
        );
        setEnvio(null);
        return false;
      }
    },
    [aoConcluir, dados, toast],
  );

  return { emEspera, alternar };
}
