import type { ReactNode } from 'react';
import { ValorMonetario } from '@/components/comum';
import { BarraDeslizante, Interruptor } from '@/components/ui';
import { juntarClasses } from '@/utils/juntarClasses';
import styles from './RegraDeGasto.module.css';
import { useChegada } from './useChegada';

interface RegraDeGastoProps {
  titulo: string;
  dica: ReactNode;
  ligada: boolean;
  percentual: number;
  escreverPercentual: (percentual: number) => string;
  faixa: { minimo: number; maximo: number; passo: number };
  limite: number | null;
  rotuloDaSobra: string;
  sobra: number | null;
  semBase: string;
  aoLigar: (ligada: boolean) => void;
  aoMudar: (percentual: number) => void;
  aoSoltar: () => void;
}

export function RegraDeGasto({
  titulo,
  dica,
  ligada,
  percentual,
  escreverPercentual,
  faixa,
  limite,
  rotuloDaSobra,
  sobra,
  semBase,
  aoLigar,
  aoMudar,
  aoSoltar,
}: RegraDeGastoProps) {
  const progresso = useChegada(ligada, percentual);
  const percentualVisivel = escreverPercentual(Math.round(percentual * progresso));

  return (
    <section className={styles.rule} aria-label={titulo} data-ligada={ligada}>
      <div className={styles.header}>
        <Interruptor checked={ligada} onChange={aoLigar} rotulo={titulo} dica={dica} className={styles.switch} />
        <span className={juntarClasses('tabular', styles.percent)}>{percentualVisivel}</span>
      </div>

      <BarraDeslizante
        valor={percentual}
        {...faixa}
        rotulo={titulo}
        textoDoValor={escreverPercentual(percentual)}
        progresso={progresso}
        onChange={aoMudar}
        aoSoltar={aoSoltar}
        disabled={!ligada}
        className={styles.slider}
      />

      <p className={styles.values}>
        {limite === null || sobra === null ? (
          <span>{semBase}</span>
        ) : (
          <>
            <span className={styles.value}>
              Gastar até <ValorQueCresce valor={limite} progresso={progresso} />
            </span>
            <span className={styles.value}>
              {rotuloDaSobra} <ValorQueCresce valor={sobra} progresso={progresso} />
            </span>
          </>
        )}
      </p>
    </section>
  );
}

function ValorQueCresce({ valor, progresso }: { valor: number; progresso: number }) {
  return (
    <span className={styles.growing}>
      <ValorMonetario valor={valor} className={styles.reserve} />
      <ValorMonetario valor={Math.round(valor * progresso * 100) / 100} />
    </span>
  );
}
