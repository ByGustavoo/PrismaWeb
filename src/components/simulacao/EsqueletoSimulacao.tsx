import type { CSSProperties } from 'react';
import { Esqueleto, Painel } from '@/components/ui';
import { useSaidaAnimada } from '@/hooks/useSaidaAnimada';
import { juntarClasses } from '@/utils/juntarClasses';
import styles from './EsqueletoSimulacao.module.css';

interface EsqueletoSimulacaoProps {
  className?: string | undefined;
  classNameGrafico?: string | undefined;
}

const LINHA_DE_SALDO = 'M0,8 C6,18 12,24 22,28 C32,32 42,34 52,32 C68,29 84,18 100,11';
const MARCAS = [0, 1, 2, 3, 4];
const MESES = [0, 1, 2, 3, 4, 5, 6, 7];

function LinhaCarregando() {
  return (
    <div className={styles.chart}>
      {MARCAS.map((marca) => (
        <span key={marca} className={styles.gridLine} style={{ '--posicao': marca } as CSSProperties} />
      ))}
      <svg className={styles.line} viewBox="0 0 100 40" preserveAspectRatio="none">
        <path d={LINHA_DE_SALDO} />
      </svg>
      <svg className={juntarClasses(styles.line, styles.glow)} viewBox="0 0 100 40" preserveAspectRatio="none">
        <path d={LINHA_DE_SALDO} />
      </svg>
    </div>
  );
}

function FormaCarregando() {
  return (
    <div className={styles.row}>
      <div className={styles.identity}>
        <Esqueleto largura={42} altura={42} raio="11px" />
        <div className={styles.lines}>
          <Esqueleto largura={96} altura={16} />
          <Esqueleto largura={190} altura={12} />
        </div>
      </div>
      <div className={styles.data}>
        <div className={styles.lines}>
          <Esqueleto largura={128} altura={12} />
          <Esqueleto largura={140} altura={22} />
        </div>
        <Esqueleto largura={104} altura={28} raio="var(--radius-pill)" />
        <div className={styles.lines}>
          <Esqueleto largura={112} altura={12} />
          <Esqueleto largura={92} altura={16} />
        </div>
        <div className={styles.lines}>
          <Esqueleto largura="72%" altura={12} />
          <Esqueleto altura={6} raio="var(--radius-pill)" />
        </div>
      </div>
      <Esqueleto altura="var(--control-height)" raio="var(--radius-sm)" />
    </div>
  );
}

export function EsqueletoSimulacao({ className, classNameGrafico }: EsqueletoSimulacaoProps) {
  const ref = useSaidaAnimada<HTMLDivElement>('dissolver');

  return (
    <div ref={ref} className={className} aria-busy="true">
      <span className="visually-hidden" role="status">
        Carregando a simulação
      </span>

      <Painel className={juntarClasses(styles.panel, styles.enter, classNameGrafico)} style={{ '--ordem': 1 } as CSSProperties}>
        <div className={styles.head}>
          <Esqueleto largura={26} altura={26} raio="50%" />
          <div className={styles.lines}>
            <Esqueleto largura={230} altura={19} />
            <Esqueleto largura={380} altura={13} />
          </div>
        </div>
        <LinhaCarregando />
        <div className={styles.months}>
          {MESES.map((mes) => (
            <Esqueleto key={mes} largura={26} altura={10} />
          ))}
        </div>
      </Painel>

      <Painel espacamento="none" className={styles.enter} style={{ '--ordem': 2 } as CSSProperties}>
        <FormaCarregando />
        <FormaCarregando />
      </Painel>
    </div>
  );
}
