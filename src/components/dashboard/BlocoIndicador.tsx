import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { ValorMonetario, IndicadorVariacao, tomDaVariacao } from '@/components/comum';
import type { Tendencia, VariacaoResponseDTO } from '@/types';
import styles from './BlocoIndicador.module.css';

interface BlocoIndicadorProps {
  rotulo: string;
  valor: number;
  icone: LucideIcon;
  variacao?: VariacaoResponseDTO;
  legendaVariacao?: string;
  sentidoFavoravel?: Exclude<Tendencia, 'ESTAVEL'>;
  iconeSegueVariacao?: boolean;
  notaRodape?: ReactNode;
}

const TOM_ICONE = { good: 'positive', bad: 'negative', flat: 'accent' } as const;

export function BlocoIndicador({
  rotulo,
  valor,
  icone: Icon,
  variacao,
  legendaVariacao,
  sentidoFavoravel,
  iconeSegueVariacao = false,
  notaRodape,
}: BlocoIndicadorProps) {
  const tomIcone = iconeSegueVariacao && variacao ? TOM_ICONE[tomDaVariacao(variacao, sentidoFavoravel)] : 'accent';

  return (
    <article data-onda="peca" className={`${styles.tile} card-hover-accent`}>
      <header className={styles.header}>
        <span className={styles.label}>{rotulo}</span>
        <span className={styles.iconBox} data-tom={tomIcone} aria-hidden="true">
          <Icon size={16} strokeWidth={2} />
        </span>
      </header>

      <ValorMonetario valor={valor} tamanho="lg" animar contarAoAparecer />

      <footer className={styles.footer}>
        {variacao ? (
          <IndicadorVariacao variacao={variacao} legenda={legendaVariacao} sentidoFavoravel={sentidoFavoravel} />
        ) : null}
        {notaRodape ? <span className={styles.footnote}>{notaRodape}</span> : null}
      </footer>
    </article>
  );
}
