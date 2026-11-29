import type { CSSProperties, ReactElement } from 'react';
import styles from './PulsoGrafico.module.css';

export const DURACAO_ANIMACAO_SERIE_MS = 800;

const PROPORCAO_ATRASO_PULSO = 0.75;
const DISTANCIA_ROTULO_PX = 14;

interface PontoPulso {
  cx?: number;
  cy?: number;
}

interface RotuloPulso {
  texto: string;
  cor: string | undefined;
  contorno: string | undefined;
}

interface FormaPulsoOpcoes {
  cor: string | undefined;
  superficie: string;
  animar: boolean;
  atrasoMs?: number;
  rotulo?: RotuloPulso;
}

export function formaPulso({ cor, superficie, animar, atrasoMs, rotulo }: FormaPulsoOpcoes) {
  const atraso = animar ? (atrasoMs ?? DURACAO_ANIMACAO_SERIE_MS * PROPORCAO_ATRASO_PULSO) : 0;

  return function FormaPulso({ cx, cy }: PontoPulso): ReactElement {
    if (cx === undefined || cy === undefined) return <g />;

    return (
      <g className={styles.pulse} style={{ '--atraso-pulso': `${atraso}ms` } as CSSProperties}>
        <circle className={styles.pulseHalo} cx={cx} cy={cy} r={6} fill={cor} />
        <circle className={styles.pulseDot} cx={cx} cy={cy} r={4.5} fill={cor} stroke={superficie} strokeWidth={2} />
        {rotulo ? (
          <text
            className={styles.pulseLabel}
            x={cx + 4}
            y={cy - DISTANCIA_ROTULO_PX}
            textAnchor="end"
            fill={rotulo.cor}
            stroke={rotulo.contorno}
          >
            {rotulo.texto}
          </text>
        ) : null}
      </g>
    );
  };
}
