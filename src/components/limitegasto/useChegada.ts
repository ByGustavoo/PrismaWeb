import { useEffect, useRef, useState } from 'react';
import { animarNumero, prefereMenosMovimento } from '@/utils/animarNumero';
import { DURACAO_DA_CONTAGEM_MS } from '@/utils/contagem';

const DURACAO_AO_LIGAR_MS = 600;
const DURACAO_DA_MUDANCA_MS = 350;

export function useChegada(ligada: boolean, percentual: number): number {
  const [progresso, setProgresso] = useState(() => (ligada && !prefereMenosMovimento() ? 0 : 1));
  const jaChegou = useRef(false);
  const ultimoPercentual = useRef(percentual);
  const parar = useRef(() => {});

  useEffect(() => {
    if (!ligada || prefereMenosMovimento()) {
      jaChegou.current = true;
      setProgresso(1);
      return;
    }

    const duracao = jaChegou.current ? DURACAO_AO_LIGAR_MS : DURACAO_DA_CONTAGEM_MS;
    parar.current = animarNumero(0, 1, duracao, setProgresso, () => {
      jaChegou.current = true;
    });
    return () => parar.current();
  }, [ligada]);

  useEffect(() => {
    if (ultimoPercentual.current === percentual) return;
    ultimoPercentual.current = percentual;
    jaChegou.current = true;
    parar.current();
    setProgresso(1);
  }, [percentual]);

  return progresso;
}

export function useValorSuave(alvo: number): number {
  const [valor, setValor] = useState(() => (prefereMenosMovimento() ? alvo : 0));
  const atual = useRef(valor);
  const jaChegou = useRef(false);

  useEffect(() => {
    const mostrar = (proximo: number) => {
      atual.current = proximo;
      setValor(proximo);
    };

    if (prefereMenosMovimento()) {
      mostrar(alvo);
      return;
    }

    return animarNumero(
      atual.current,
      alvo,
      jaChegou.current ? DURACAO_DA_MUDANCA_MS : DURACAO_DA_CONTAGEM_MS,
      mostrar,
      () => {
        jaChegou.current = true;
      },
    );
  }, [alvo]);

  return valor;
}
