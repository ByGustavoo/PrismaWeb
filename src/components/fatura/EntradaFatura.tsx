import { ArrowDownRight, ArrowRight, ArrowUpRight, Check, ChevronRight } from 'lucide-react';
import { ValorMonetario } from '@/components/comum';
import { Selo, Botao } from '@/components/ui';
import { rotuloDaFatura, tomDaFatura } from './aparencia';
import type { FaturaCartaoResponseDTO } from '@/types';
import { capitalizar, formatarRotuloVencimento, formatarDataCompleta, formatarRotuloMes } from '@/utils/formatacao';
import styles from './EntradaFatura.module.css';

interface EntradaFaturaProps {
  fatura: FaturaCartaoResponseDTO;
  aoAbrir: (invoice: FaturaCartaoResponseDTO) => void;
}

function rotuloItens(count: number): string {
  return `${count} ${count === 1 ? 'compra' : 'compras'}`;
}

export function DestaqueFatura({ fatura, aoAbrir }: EntradaFaturaProps) {
  const empty = fatura.quantidadeItens === 0;

  const previous = fatura.totalAnterior;
  const difference = previous !== undefined && previous > 0 ? fatura.total - previous : undefined;
  const changed = difference !== undefined && Math.abs(difference) >= 0.01;

  return (
    <article data-onda="peca" className={`${styles.highlight} card-hover-accent`}>
      <header className={styles.highlightHeader}>
        <span className={styles.cardName}>{fatura.nomeCartao}</span>
        <Selo tom={tomDaFatura(fatura)} ponto>
          {rotuloDaFatura(fatura)}
        </Selo>
      </header>

      <h3 className={styles.month}>{capitalizar(formatarRotuloMes(fatura.mes))}</h3>

      <ValorMonetario valor={fatura.total} tamanho="lg" />
      <span className={styles.items}>{empty ? 'Nenhuma compra ainda' : rotuloItens(fatura.quantidadeItens)}</span>

      {fatura.valorPago > 0 ? (
        <span className={styles.paid}>
          <Check size={14} strokeWidth={2.5} aria-hidden="true" />
          <span className={styles.paidPart}>
            <ValorMonetario valor={fatura.valorPago} tamanho="sm" tom="positive" /> já pago
          </span>
          <span className={styles.separator} aria-hidden="true">
            —
          </span>
          <span className={styles.paidPart}>
            Falta <ValorMonetario valor={fatura.valorRestante} tamanho="sm" />
          </span>
        </span>
      ) : null}

      {changed && difference !== undefined ? (
        <span className={styles.compare}>
          {difference > 0 ? (
            <ArrowUpRight className={styles.compareUp} size={14} strokeWidth={2.25} aria-hidden="true" />
          ) : (
            <ArrowDownRight className={styles.compareDown} size={14} strokeWidth={2.25} aria-hidden="true" />
          )}
          <ValorMonetario valor={Math.abs(difference)} tamanho="sm" tom="muted" />
          <span className={styles.separator} aria-hidden="true">
            —
          </span>
          {difference > 0 ? 'Acima da fatura anterior' : 'Abaixo da fatura anterior'}
        </span>
      ) : null}

      <dl className={styles.dates}>
        <div className={styles.date}>
          <dt>Fechamento</dt>
          <dd>{formatarDataCompleta(fatura.dataFechamento)}</dd>
        </div>
        <div className={styles.date}>
          <dt>Vencimento</dt>
          <dd>{formatarDataCompleta(fatura.dataVencimento)}</dd>
        </div>
      </dl>

      <footer className={styles.highlightFooter}>
        <span className={styles.due}>{capitalizar(formatarRotuloVencimento(fatura.dataVencimento))}</span>
        <Botao
          variante="secondary"
          tamanho="sm"
          icone={ArrowRight}
          posicaoIcone="right"
          disabled={empty}
          onClick={() => aoAbrir(fatura)}
        >
          Ver compras
        </Botao>
      </footer>
    </article>
  );
}

export function LinhaFatura({ fatura, aoAbrir }: EntradaFaturaProps) {
  return (
    <li data-onda="peca">
      <button type="button" className={styles.row} onClick={() => aoAbrir(fatura)}>
        <span className={styles.rowIdentity}>
          <span className={styles.rowMonth}>{capitalizar(formatarRotuloMes(fatura.mes))}</span>
          <span className={styles.rowCard}>
            {fatura.nomeCartao}
            <span className={styles.separator} aria-hidden="true">
              —
            </span>
            {rotuloItens(fatura.quantidadeItens)}
          </span>
        </span>

        <span className={styles.rowDates}>
          <span>
            Fecha <span className="tabular">{formatarDataCompleta(fatura.dataFechamento)}</span>
          </span>
          <span>
            Vence <span className="tabular">{formatarDataCompleta(fatura.dataVencimento)}</span>
          </span>
        </span>

        <span className={styles.rowValue}>
          <ValorMonetario valor={fatura.total} tamanho="sm" />
          {fatura.valorPago > 0 && fatura.valorRestante > 0 ? (
            <span className={styles.rowRemaining}>
              Falta <ValorMonetario valor={fatura.valorRestante} tamanho="sm" tom="muted" />
            </span>
          ) : null}
        </span>

        <span className={styles.rowStatus}>
          <Selo tom={tomDaFatura(fatura)} ponto>
            {rotuloDaFatura(fatura)}
          </Selo>
        </span>

        <ChevronRight className={styles.chevron} size={16} strokeWidth={2} aria-hidden="true" />
      </button>
    </li>
  );
}
