import type { CSSProperties, ReactNode } from 'react';
import { ArrowRight, Trash2 } from 'lucide-react';
import { ValorMonetario } from '@/components/comum';
import { Selo } from '@/components/ui';
import { corDaPaleta } from '@/constants/cores';
import { ehLancamentoGerado, notaLancamentoGerado, rotuloTipoLancamento, rotuloSituacaoLancamento } from '@/constants/lancamento/lancamento';
import type { LancamentoResponseDTO } from '@/types';
import { formatarDataCurta } from '@/utils/formatacao';
import { classePorTipo, iconePorTipo, sinalPorTipo, tomPorTipo, tomPorSituacao } from './aparencia';
import styles from './ListaLancamentos.module.css';

interface ListaLancamentosProps {
  lancamentos: LancamentoResponseDTO[];
  mostrarCategoria: boolean;
  aoEditar: (transaction: LancamentoResponseDTO) => void;
  aoExcluir: (transaction: LancamentoResponseDTO) => void;
}

interface CartaoLancamentoProps {
  transaction: LancamentoResponseDTO;
  indice: number;
  mostrarCategoria: boolean;
  aoEditar: (transaction: LancamentoResponseDTO) => void;
  aoExcluir: (transaction: LancamentoResponseDTO) => void;
}

function acaoDeAbrir(transaction: LancamentoResponseDTO): string {
  if (transaction.parcela) return 'Ver as parcelas de';
  return transaction.investimento ? 'Ver o investimento de' : 'Editar';
}

function TrechoDaLinha({ children }: { children: ReactNode }) {
  return (
    <>
      <span className={styles.separator} aria-hidden="true">
        —
      </span>
      {children}
    </>
  );
}

function DetalhesDoLancamento({ transaction }: { transaction: LancamentoResponseDTO }) {
  const generatedNote = notaLancamentoGerado(transaction);

  return (
    <span className={styles.meta}>
      <span className="tabular">{formatarDataCurta(transaction.data)}</span>
      <TrechoDaLinha>
        {transaction.nomeContaDestino ? (
          <span className={styles.route}>
            {transaction.nomeOrigem}
            <ArrowRight size={12} strokeWidth={2} aria-hidden="true" />
            {transaction.nomeContaDestino}
          </span>
        ) : (
          transaction.nomeOrigem
        )}
      </TrechoDaLinha>
      {generatedNote ? (
        <TrechoDaLinha>
          <span className={styles.note}>{generatedNote}</span>
        </TrechoDaLinha>
      ) : null}
      {transaction.observacoes ? (
        <TrechoDaLinha>
          <span className={styles.note}>{transaction.observacoes}</span>
        </TrechoDaLinha>
      ) : null}
    </span>
  );
}

function MarcasDoLancamento({ transaction, mostrarCategoria }: { transaction: LancamentoResponseDTO; mostrarCategoria: boolean }) {
  return (
    <span className={styles.tags}>
      {mostrarCategoria && transaction.categoria ? (
        <span className={styles.category}>
          <span
            className={styles.categoryDot}
            style={{ backgroundColor: corDaPaleta(transaction.categoria.tokenCor) }}
            aria-hidden="true"
          />
          {transaction.categoria.nome}
        </span>
      ) : null}
      <Selo tom={tomPorSituacao[transaction.situacao]} ponto>
        {rotuloSituacaoLancamento[transaction.situacao]}
      </Selo>
      {transaction.tipo === 'TRANSFERENCIA' ? <span className={styles.kindLabel}>{rotuloTipoLancamento[transaction.tipo]}</span> : null}
    </span>
  );
}

function CartaoLancamento({ transaction, indice, mostrarCategoria, aoEditar, aoExcluir }: CartaoLancamentoProps) {
  const Icon = iconePorTipo[transaction.tipo];

  return (
    <li data-onda="peca" data-origem-modal className={styles.card} style={{ '--i': indice } as CSSProperties}>
      <button type="button" className={styles.open} onClick={() => aoEditar(transaction)}>
        <span className="visually-hidden">
          {acaoDeAbrir(transaction)} {transaction.descricao}
        </span>
      </button>

      <div className={styles.content} data-conteudo-cartao>
        <div className={styles.top}>
          <span className={`${styles.kindIcon} ${styles[classePorTipo[transaction.tipo]]}`} aria-hidden="true">
            <Icon size={15} strokeWidth={2} />
          </span>

          <span className={styles.text}>
            <span className={styles.description}>{transaction.descricao}</span>
            <DetalhesDoLancamento transaction={transaction} />
          </span>

          <ValorMonetario valor={transaction.valor} tom={tomPorTipo[transaction.tipo]} sinal={sinalPorTipo[transaction.tipo]} />
        </div>

        <div className={styles.bottom}>
          <MarcasDoLancamento transaction={transaction} mostrarCategoria={mostrarCategoria} />

          {ehLancamentoGerado(transaction) ? null : (
            <button
              type="button"
              className={styles.delete}
              aria-label={`Excluir ${transaction.descricao}`}
              onClick={() => aoExcluir(transaction)}
            >
              <Trash2 size={16} strokeWidth={2} />
            </button>
          )}
        </div>
      </div>
    </li>
  );
}

export function ListaLancamentos({ lancamentos, mostrarCategoria, aoEditar, aoExcluir }: ListaLancamentosProps) {
  return (
    <ul className={styles.list}>
      {lancamentos.map((transaction, indice) => (
        <CartaoLancamento
          key={transaction.id}
          transaction={transaction}
          indice={indice}
          mostrarCategoria={mostrarCategoria}
          aoEditar={aoEditar}
          aoExcluir={aoExcluir}
        />
      ))}
    </ul>
  );
}
