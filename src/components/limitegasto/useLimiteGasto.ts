import { useCallback, useEffect, useRef, useState } from 'react';
import type { EstadoGravacao } from '@/components/comum';
import { useDadosAssincronos } from '@/hooks/useDadosAssincronos';
import { useNotificacoes } from '@/providers/ProvedorNotificacoes';
import { limiteGastoService } from '@/services';
import type { LimiteGastoRequestDTO, LimiteGastoResponseDTO } from '@/types';
import { paraEnvio } from './calculoLimite';

const ESPERA_PARA_SALVAR_MS = 500;

export function useLimiteGasto() {
  const toast = useNotificacoes();
  const loaded = useDadosAssincronos((signal) => limiteGastoService.buscar(signal));
  const [limite, setLimite] = useState<LimiteGastoResponseDTO | null>(null);
  const [saveState, setSaveState] = useState<EstadoGravacao>('parado');
  const atual = useRef<LimiteGastoResponseDTO | null>(null);
  const salvo = useRef<LimiteGastoResponseDTO | null>(null);
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const pending = useRef(0);
  const timer = useRef(0);

  const mostrar = useCallback((proximo: LimiteGastoResponseDTO) => {
    atual.current = proximo;
    setLimite(proximo);
  }, []);

  useEffect(() => {
    if (!loaded.dados) return;
    salvo.current = loaded.dados;
    mostrar(loaded.dados);
  }, [loaded.dados, mostrar]);

  const salvar = () => {
    window.clearTimeout(timer.current);
    timer.current = 0;
    if (!atual.current) return;

    const envio = paraEnvio(atual.current);
    setSaveState('salvando');
    pending.current += 1;

    queue.current = queue.current
      .then(() => limiteGastoService.atualizar(envio))
      .then((resposta) => {
        salvo.current = resposta;
      })
      .catch((causa: unknown) => {
        if (salvo.current) mostrar(salvo.current);
        toast.erro('Não foi possível salvar o limite de gastos!', causa);
      })
      .finally(() => {
        pending.current -= 1;
        if (pending.current === 0) setSaveState('salvo');
      });
  };

  const salvarRef = useRef(salvar);
  salvarRef.current = salvar;

  useEffect(
    () => () => {
      if (timer.current) salvarRef.current();
    },
    [],
  );

  const alterar = (escolha: Partial<LimiteGastoRequestDTO>) => {
    if (!atual.current) return;
    mostrar({ ...atual.current, ...escolha });
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => salvarRef.current(), ESPERA_PARA_SALVAR_MS);
  };

  const salvarAgora = () => {
    if (timer.current) salvar();
  };

  return { limite, saveState, loaded, alterar, salvarAgora };
}
