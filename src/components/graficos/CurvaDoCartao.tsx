import { useId, useLayoutEffect, useRef, useState } from 'react';
import type { ReactNode, RefObject } from 'react';
import { ValorMonetario } from '@/components/comum/ValorMonetario';
import type { Tendencia } from '@/types';
import { juntarClasses } from '@/utils/juntarClasses';
import { geometriaDaCurva } from './geometriaDaCurva';
import styles from './CurvaDoCartao.module.css';

interface CurvaDoCartaoProps {
  valores: number[];
  tendencia: Tendencia;
  inicio: string;
  fim: string;
  media?: number;
  nomeDoPrimeiro: string;
  contagem: string;
  degrau?: boolean;
  className?: string;
}

const ALTURA = 84;

const classeDaTendencia: Record<Tendencia, string> = {
  ALTA: 'up',
  BAIXA: 'down',
  ESTAVEL: 'flat',
};

function useLargura(ref: RefObject<HTMLDivElement>): number {
  const [largura, setLargura] = useState(0);

  useLayoutEffect(() => {
    const elemento = ref.current;
    if (!elemento) return undefined;

    setLargura(elemento.clientWidth);
    const observador = new ResizeObserver(() => setLargura(elemento.clientWidth));
    observador.observe(elemento);
    return () => observador.disconnect();
  }, [ref]);

  return largura;
}

export function CurvaDoCartao({ valores, tendencia, inicio, fim, media, nomeDoPrimeiro, contagem, degrau = false, className }: CurvaDoCartaoProps) {
  const areaRef = useRef<HTMLDivElement>(null);
  const largura = useLargura(areaRef);
  const gradiente = useId();
  const curva = geometriaDaCurva(valores, { largura, altura: ALTURA, degrau, ...(media !== undefined ? { media } : {}) });
  const unico = valores.length === 1;
  const primeiroValor = valores[0];
  const ultimoValor = valores[valores.length - 1];

  return (
    <div className={juntarClasses(styles.curva, styles[classeDaTendencia[tendencia]], className)} aria-hidden="true">
      <div ref={areaRef} className={styles.area}>
        {curva ? (
          <svg className={styles.svg} width={largura} height={ALTURA} viewBox={`0 0 ${largura} ${ALTURA}`} focusable="false">
            <defs>
              <linearGradient id={gradiente} x1="0" x2="0" y1="0" y2="1">
                <stop offset="0" stopColor="currentColor" stopOpacity="0.22" />
                <stop offset="1" stopColor="currentColor" stopOpacity="0" />
              </linearGradient>
            </defs>

            {unico ? (
              <line className={styles.guia} x1={4} x2={largura - 4} y1={curva.ultimo.y} y2={curva.ultimo.y} />
            ) : (
              <path d={curva.area} fill={`url(#${gradiente})`} />
            )}

            {curva.mediaY !== null && media !== undefined ? (
              <line className={styles.media} x1={4} x2={largura - 4} y1={curva.mediaY} y2={curva.mediaY} />
            ) : null}

            {unico ? null : <path className={styles.linha} d={curva.linha} />}

            {degrau ? null : curva.pontos.slice(0, -1).map((ponto) => (
              <circle key={`${ponto.x}-${ponto.y}`} className={styles.ponto} cx={ponto.x} cy={ponto.y} r={2.5} />
            ))}

            <circle className={styles.halo} cx={curva.ultimo.x} cy={curva.ultimo.y} r={7} />
            <circle className={styles.cabeca} cx={curva.ultimo.x} cy={curva.ultimo.y} r={4} />
          </svg>
        ) : null}
      </div>

      {unico || primeiroValor === undefined || ultimoValor === undefined ? (
        <div className={styles.eixo}>
          <span className="tabular">{inicio}</span>
        </div>
      ) : (
        <div className={styles.regua} data-com-media={media !== undefined}>
          <Marco amostra={<span className={styles.amostraLinha} />} nome={nomeDoPrimeiro} valor={primeiroValor} legenda={inicio} />
          {media !== undefined ? (
            <Marco amostra={<span className={styles.amostraMedia} />} nome="Média" valor={media} legenda={contagem} />
          ) : null}
          <Marco amostra={<span className={styles.amostraPonto} />} nome="Mais recente" valor={ultimoValor} legenda={fim} />
        </div>
      )}
    </div>
  );
}

interface MarcoProps {
  amostra: ReactNode;
  nome: string;
  valor: number;
  legenda: string;
}

function Marco({ amostra, nome, valor, legenda }: MarcoProps) {
  return (
    <span className={styles.marco}>
      <span className={styles.nome}>
        {amostra}
        {nome}
      </span>
      <ValorMonetario valor={valor} tamanho="sm" className={styles.valor} />
      <span className="tabular">{legenda}</span>
    </span>
  );
}
