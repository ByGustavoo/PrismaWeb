import { useRef } from 'react';
import type { AnimationEvent, ReactNode } from 'react';
import { usePartidaVisivel } from '@/hooks/usePartidaVisivel';
import { prefereMenosMovimento } from '@/utils/animarNumero';
import { juntarClasses } from '@/utils/juntarClasses';
import styles from './RevelarGrafico.module.css';

const DURACAO_DA_MUDANCA_MS = 800;
const DURACAO_IMEDIATA_MS = 1;

interface AnimacaoDaSerie {
  isAnimationActive: boolean;
  animationDuration: number;
}

interface RevelarGraficoProps {
  sentido?: 'direita' | 'cima';
  duracaoDaMudanca?: number;
  children: (animacao: AnimacaoDaSerie) => ReactNode;
}

export function RevelarGrafico({ sentido = 'direita', duracaoDaMudanca = DURACAO_DA_MUDANCA_MS, children }: RevelarGraficoProps) {
  const ref = useRef<HTMLDivElement>(null);
  const { fase, terminar } = usePartidaVisivel(ref, true);

  const chegar = (evento: AnimationEvent) => {
    if (evento.target !== evento.currentTarget) return;
    evento.stopPropagation();
    terminar();
  };

  return (
    <div
      ref={ref}
      className={juntarClasses(styles.janela, fase !== 'pronta' && styles.revelando, fase === 'andando' && styles.andando)}
      data-sentido={sentido}
      onAnimationEnd={chegar}
    >
      <div className={styles.conteudo}>
        {children({
          isAnimationActive: !prefereMenosMovimento(),
          animationDuration: fase === 'pronta' ? duracaoDaMudanca : DURACAO_IMEDIATA_MS,
        })}
      </div>
    </div>
  );
}
