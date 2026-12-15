import type { CSSProperties } from 'react';
import { Esqueleto, Painel } from '@/components/ui';
import { useSaidaAnimada } from '@/hooks/useSaidaAnimada';
import { juntarClasses } from '@/utils/juntarClasses';
import styles from './EsqueletoAgenda.module.css';

interface EsqueletoAgendaProps {
  className?: string | undefined;
}

const CASAS = Array.from({ length: 35 }, (_, indice) => indice);
const LINHAS = [0, 1, 2];

export function EsqueletoAgenda({ className }: EsqueletoAgendaProps) {
  const ref = useSaidaAnimada<HTMLDivElement>('dissolver');

  return (
    <div ref={ref} className={className} aria-busy="true">
      <span className="visually-hidden" role="status">
        Carregando a agenda
      </span>

      <Painel className={juntarClasses(styles.panel, styles.enter)}>
        <div className={styles.head}>
          <Esqueleto largura={40} altura={40} raio="10px" />
          <Esqueleto largura={280} altura={20} />
          <Esqueleto className={styles.numbers} largura={380} altura={34} />
        </div>
        <div className={styles.grid}>
          {CASAS.map((casa) => (
            <span key={casa} className={styles.cell} style={{ '--casa': (casa % 7) + Math.floor(casa / 7) } as CSSProperties} />
          ))}
        </div>
      </Painel>

      <Painel className={juntarClasses(styles.panel, styles.enter)} style={{ '--ordem': 1 } as CSSProperties}>
        <Esqueleto largura="60%" altura={18} />
        <div className={styles.lines}>
          {LINHAS.map((linha) => (
            <Esqueleto key={linha} altura={34} raio="var(--radius-sm)" />
          ))}
        </div>
        <Esqueleto className={styles.block} altura="100%" raio="var(--radius-md)" />
      </Painel>
    </div>
  );
}
