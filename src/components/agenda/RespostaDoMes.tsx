import type { CSSProperties } from 'react';
import { CalendarCheck, TriangleAlert } from 'lucide-react';
import { ValorMonetario } from '@/components/comum';
import type { AgendaResponseDTO } from '@/types';
import { numerosDoMes, respostaDoMes } from './leitura';
import styles from './RespostaDoMes.module.css';

interface RespostaDoMesProps {
  agenda: AgendaResponseDTO;
  destaque: string;
}

export function RespostaDoMes({ agenda, destaque }: RespostaDoMesProps) {
  const { situacao } = agenda.menorSaldo;
  const Icone = situacao === 'TRANQUILO' ? CalendarCheck : TriangleAlert;

  return (
    <header className={styles.head}>
      <div className={styles.answer}>
        <span className={styles.icon} data-situacao={situacao} aria-hidden="true">
          <Icone size={18} strokeWidth={1.75} />
        </span>
        <h2 className={styles.title} aria-live="polite">
          {respostaDoMes(agenda, destaque)}
        </h2>
      </div>

      <dl className={styles.numbers}>
        {numerosDoMes(agenda).map((numero, indice) => (
          <div key={indice} className={styles.number} style={{ '--ordem': indice + 1 } as CSSProperties}>
            <dt>{numero.rotulo}</dt>
            <dd>
              <ValorMonetario
                className={styles.value}
                valor={numero.valor}
                tom={numero.entrada && numero.valor > 0 ? 'positive' : numero.valor < 0 ? 'negative' : 'default'}
                animar
                contarAoAparecer
              />
            </dd>
          </div>
        ))}
      </dl>
    </header>
  );
}
