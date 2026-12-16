import type { ReactNode } from 'react';
import { juntarClasses } from '@/utils/juntarClasses';
import styles from './BarraResumo.module.css';

interface ItemResumo {
  rotulo: string;
  valor: ReactNode;
  variacao?: ReactNode;
  dica?: ReactNode;
}

interface BarraResumoProps {
  itens: ItemResumo[];
}

export function BarraResumo({ itens }: BarraResumoProps) {
  return (
    <div data-onda="bloco" className={styles.frame}>
      <dl className={styles.bar} data-itens={itens.length}>
        {itens.map((item) => (
          <div key={item.rotulo} data-onda="peca" className={juntarClasses(styles.item, item.variacao ? styles.itemWithDelta : undefined)}>
            <dt className={styles.label}>{item.rotulo}</dt>
            <dd className={styles.value}>{item.valor}</dd>
            {item.variacao ? <dd className={styles.delta}>{item.variacao}</dd> : null}
            {item.dica ? <dd className={styles.hint}>{item.dica}</dd> : null}
          </div>
        ))}
      </dl>
    </div>
  );
}
