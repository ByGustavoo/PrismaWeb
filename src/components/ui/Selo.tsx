import type { ReactNode } from 'react';
import { juntarClasses } from '@/utils/juntarClasses';
import styles from './Selo.module.css';

export type TomSelo = 'neutral' | 'positive' | 'negative' | 'warning' | 'accent';

interface SeloProps {
  tom?: TomSelo;
  ponto?: boolean;
  pulsar?: boolean;
  children: ReactNode;
  className?: string;
}

export function Selo({ tom = 'neutral', ponto = false, pulsar = false, children, className }: SeloProps) {
  return (
    <span className={juntarClasses(styles.badge, styles[tom], className)}>
      {ponto ? <span className={juntarClasses(styles.dot, pulsar && styles.pulsing)} aria-hidden="true" /> : null}
      {children}
    </span>
  );
}
