import { useCallback, useState } from 'react';
import { useNotificacoes } from '@/providers/ProvedorNotificacoes';
import { faturaService } from '@/services';
import type { FaturaCartaoResponseDTO } from '@/types';
import { capitalizar, formatarRotuloMes } from '@/utils/formatacao';

async function gravarPagamentoFatura(fatura: FaturaCartaoResponseDTO, desfazer: boolean): Promise<string> {
  if (desfazer) {
    await faturaService.desfazerPagamento(fatura.id);
    return 'Pagamento da fatura desfeito!';
  }

  await faturaService.registrarPagamento(fatura.id);
  return 'Fatura paga e debitada da conta!';
}

function rotuloDaFatura(fatura: FaturaCartaoResponseDTO): string {
  return `${capitalizar(formatarRotuloMes(fatura.mes))} — ${fatura.nomeCartao}`;
}

export function usePagamentoFatura<T>(dados: T, aoConcluir: () => void) {
  const toast = useNotificacoes();
  const [envio, setEnvio] = useState<{ origem: T } | null>(null);

  const emEspera = envio !== null && envio.origem === dados;

  const alternar = useCallback(
    async (fatura: FaturaCartaoResponseDTO, desfazer: boolean): Promise<boolean> => {
      setEnvio({ origem: dados });

      try {
        toast.sucesso(await gravarPagamentoFatura(fatura, desfazer), rotuloDaFatura(fatura));

        aoConcluir();
        return true;
      } catch (erro) {
        toast.erro(
          desfazer
            ? 'Não foi possível desfazer o pagamento da fatura!'
            : 'Não foi possível registrar o pagamento da fatura!',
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
