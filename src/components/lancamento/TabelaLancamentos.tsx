import type { CSSProperties, MouseEvent } from 'react';
import { ArrowRight, ArrowUpDown, ChevronDown, ChevronUp, Layers, Pencil, Trash2, TrendingUp } from 'lucide-react';
import { ValorMonetario } from '@/components/comum';
import { Selo, Botao, CorpoTabela, CabecaTabela, Tabela, ContainerTabela, Celula, CelulaCabecalho, LinhaTabela } from '@/components/ui';
import { corDaPaleta } from '@/constants/cores';
import { notaLancamentoGerado, rotuloTipoLancamento, rotuloSituacaoLancamento } from '@/constants/lancamento/lancamento';
import type { DirecaoOrdenacao, LancamentoResponseDTO, OrdenacaoLancamento } from '@/types';
import { formatarDataCurta } from '@/utils/formatacao';
import { classePorTipo, iconePorTipo, sinalPorTipo, tomPorTipo, tomPorSituacao } from './aparencia';
import styles from './TabelaLancamentos.module.css';

interface TabelaLancamentosProps {
  lancamentos: LancamentoResponseDTO[];
  campoOrdenacao: OrdenacaoLancamento;
  direcaoOrdenacao: DirecaoOrdenacao;
  aoOrdenar: (field: OrdenacaoLancamento) => void;
  mostrarCategoria: boolean;
  aoEditar: (transaction: LancamentoResponseDTO) => void;
  aoExcluir: (transaction: LancamentoResponseDTO) => void;
}

interface CabecalhoOrdenavelProps {
  campo: OrdenacaoLancamento;
  rotulo: string;
  numerico?: boolean;
  ativo: boolean;
  direcao: DirecaoOrdenacao;
  aoOrdenar: (field: OrdenacaoLancamento) => void;
}

function CabecalhoOrdenavel({ campo, rotulo, numerico = false, ativo, direcao, aoOrdenar }: CabecalhoOrdenavelProps) {
  const Icon = !ativo ? ArrowUpDown : direcao === 'ASC' ? ChevronUp : ChevronDown;

  return (
    <CelulaCabecalho numerico={numerico} aria-sort={ativo ? (direcao === 'ASC' ? 'ascending' : 'descending') : 'none'}>
      <button
        type="button"
        className={`${styles.sortButton} ${ativo ? styles.sortActive : ''}`}
        onClick={() => aoOrdenar(campo)}
      >
        {rotulo}
        <Icon size={13} strokeWidth={2.5} aria-hidden="true" />
      </button>
    </CelulaCabecalho>
  );
}

interface LinhaLancamentoProps {
  transaction: LancamentoResponseDTO;
  indice: number;
  mostrarCategoria: boolean;
  aoEditar: (transaction: LancamentoResponseDTO) => void;
  aoExcluir: (transaction: LancamentoResponseDTO) => void;
}

function notaDoLancamento(transaction: LancamentoResponseDTO): string {
  return [notaLancamentoGerado(transaction), transaction.observacoes].filter(Boolean).join(' — ');
}

function CategoriaDoLancamento({ transaction }: { transaction: LancamentoResponseDTO }) {
  if (!transaction.categoria) return <span className={styles.empty}>—</span>;

  return (
    <span className={styles.category}>
      <span
        className={styles.categoryDot}
        style={{ backgroundColor: corDaPaleta(transaction.categoria.tokenCor) }}
        aria-hidden="true"
      />
      <span className={styles.umaLinha}>{transaction.categoria.nome}</span>
    </span>
  );
}

function OrigemDoLancamento({ transaction }: { transaction: LancamentoResponseDTO }) {
  if (!transaction.nomeContaDestino) return <span className={styles.umaLinha}>{transaction.nomeOrigem}</span>;

  return (
    <span className={`${styles.route} ${styles.umaLinha}`}>
      {transaction.nomeOrigem}
      <ArrowRight size={13} strokeWidth={2} aria-hidden="true" />
      {transaction.nomeContaDestino}
    </span>
  );
}

function AcoesDoLancamento({
  transaction,
  aoEditar,
  aoExcluir,
}: {
  transaction: LancamentoResponseDTO;
  aoEditar: (transaction: LancamentoResponseDTO) => void;
  aoExcluir: (transaction: LancamentoResponseDTO) => void;
}) {
  const soNoBotao = (acao: (transaction: LancamentoResponseDTO) => void) => (event: MouseEvent) => {
    event.stopPropagation();
    acao(transaction);
  };

  if (transaction.parcela) {
    return (
      <Botao
        variante="ghost"
        tamanho="sm"
        icone={Layers}
        aria-label={`Ver as parcelas de ${transaction.descricao}`}
        title="Ver as parcelas da compra"
        onClick={soNoBotao(aoEditar)}
      />
    );
  }

  if (transaction.investimento) {
    return (
      <Botao
        variante="ghost"
        tamanho="sm"
        icone={TrendingUp}
        aria-label={`Ver o investimento de ${transaction.descricao}`}
        title="Ver o investimento"
        onClick={soNoBotao(aoEditar)}
      />
    );
  }

  return (
    <>
      <Botao
        variante="ghost"
        tamanho="sm"
        icone={Pencil}
        aria-label={`Editar ${transaction.descricao}`}
        onClick={soNoBotao(aoEditar)}
      />
      <Botao
        variante="ghost"
        tamanho="sm"
        icone={Trash2}
        className={styles.delete}
        aria-label={`Excluir ${transaction.descricao}`}
        onClick={soNoBotao(aoExcluir)}
      />
    </>
  );
}

function LinhaLancamento({ transaction, indice, mostrarCategoria, aoEditar, aoExcluir }: LinhaLancamentoProps) {
  const nota = notaDoLancamento(transaction);
  const Icon = iconePorTipo[transaction.tipo];

  return (
    <LinhaTabela
      interativo
      data-origem-modal
      className={styles.linha}
      style={{ '--i': indice } as CSSProperties}
      onClick={() => aoEditar(transaction)}
    >
      <Celula className={`${styles.muted} ${styles.date} tabular`}>{formatarDataCurta(transaction.data)}</Celula>

      <Celula>
        <button type="button" className={styles.descriptionButton}>
          <span className={`${styles.description} ${styles.umaLinha}`}>{transaction.descricao}</span>
          {nota ? <span className={styles.notes}>{nota}</span> : null}
        </button>
      </Celula>

      {mostrarCategoria ? (
        <Celula>
          <CategoriaDoLancamento transaction={transaction} />
        </Celula>
      ) : null}

      <Celula className={styles.muted}>
        <OrigemDoLancamento transaction={transaction} />
      </Celula>

      <Celula>
        <span className={`${styles.kind} ${styles[classePorTipo[transaction.tipo]]}`}>
          <Icon size={14} strokeWidth={2} aria-hidden="true" />
          {rotuloTipoLancamento[transaction.tipo]}
        </span>
      </Celula>

      <Celula numerico>
        <ValorMonetario valor={transaction.valor} tom={tomPorTipo[transaction.tipo]} tamanho="sm" sinal={sinalPorTipo[transaction.tipo]} />
      </Celula>

      <Celula>
        <Selo tom={tomPorSituacao[transaction.situacao]} ponto>
          {rotuloSituacaoLancamento[transaction.situacao]}
        </Selo>
      </Celula>

      <Celula numerico>
        <div className={styles.actions}>
          <AcoesDoLancamento transaction={transaction} aoEditar={aoEditar} aoExcluir={aoExcluir} />
        </div>
      </Celula>
    </LinhaTabela>
  );
}

function CabecalhoDaTabela({
  campoOrdenacao,
  direcaoOrdenacao,
  aoOrdenar,
  mostrarCategoria,
}: Pick<TabelaLancamentosProps, 'campoOrdenacao' | 'direcaoOrdenacao' | 'aoOrdenar' | 'mostrarCategoria'>) {
  const ordenavel = (campo: OrdenacaoLancamento) => ({
    campo,
    ativo: campoOrdenacao === campo,
    direcao: direcaoOrdenacao,
    aoOrdenar,
  });

  return (
    <CabecaTabela>
      <LinhaTabela>
        <CabecalhoOrdenavel rotulo="Data" {...ordenavel('DATA')} />
        <CabecalhoOrdenavel rotulo="Descrição" {...ordenavel('DESCRICAO')} />
        {mostrarCategoria ? <CelulaCabecalho>Categoria</CelulaCabecalho> : null}
        <CelulaCabecalho>Conta/cartão</CelulaCabecalho>
        <CelulaCabecalho>Tipo</CelulaCabecalho>
        <CabecalhoOrdenavel rotulo="Valor" numerico {...ordenavel('VALOR')} />
        <CelulaCabecalho>Situação</CelulaCabecalho>
        <CelulaCabecalho numerico>Ações</CelulaCabecalho>
      </LinhaTabela>
    </CabecaTabela>
  );
}

export function TabelaLancamentos({
  lancamentos,
  campoOrdenacao,
  direcaoOrdenacao,
  aoOrdenar,
  aoEditar,
  aoExcluir,
  mostrarCategoria,
}: TabelaLancamentosProps) {
  return (
    <ContainerTabela>
      <Tabela className={styles.table}>
        <CabecalhoDaTabela
          campoOrdenacao={campoOrdenacao}
          direcaoOrdenacao={direcaoOrdenacao}
          aoOrdenar={aoOrdenar}
          mostrarCategoria={mostrarCategoria}
        />

        <CorpoTabela>
          {lancamentos.map((transaction, indice) => (
            <LinhaLancamento
              key={transaction.id}
              transaction={transaction}
              indice={indice}
              mostrarCategoria={mostrarCategoria}
              aoEditar={aoEditar}
              aoExcluir={aoExcluir}
            />
          ))}
        </CorpoTabela>
      </Tabela>
    </ContainerTabela>
  );
}
