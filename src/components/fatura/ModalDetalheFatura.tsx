import { useCallback, useEffect, useRef } from 'react';
import { Check, Receipt, Repeat } from 'lucide-react';
import { aceitaPagamentoDaFatura, rotuloDaFatura, tomDaFatura } from './aparencia';
import { ValorMonetario } from '@/components/comum';
import { ControlePagamentoParcela, MarcaPagamento } from '@/components/compraparcelada';
import { Selo, Botao, EstadoVazio, BlocoCarregando, Modal } from '@/components/ui';
import { corDaPaleta } from '@/constants/cores';
import { useDadosAssincronos } from '@/hooks/useDadosAssincronos';
import { usePagamentoFatura } from '@/hooks/fatura/usePagamentoFatura';
import { usePagamentoParcela } from '@/hooks/compraparcelada/usePagamentoParcela';
import { faturaService } from '@/services';
import type { DetalheFaturaResponseDTO, FaturaCartaoResponseDTO, ID, ItemFaturaResponseDTO, ParcelaItemFaturaResponseDTO } from '@/types';
import { juntarClasses } from '@/utils/juntarClasses';
import { capitalizar, formatarDataCompleta, formatarRotuloMes, formatarDataCurta } from '@/utils/formatacao';
import styles from './ModalDetalheFatura.module.css';

interface ModalDetalheFaturaProps {
  fatura: FaturaCartaoResponseDTO | null;
  aoAlterar: () => void;
  aoFechar: () => void;
}

interface ParcelaEmEspera {
  idCompra: ID;
  numero: number;
}

interface ItemDaFaturaProps {
  item: ItemFaturaResponseDTO;
  emEspera: ParcelaEmEspera | null;
  bloqueado: boolean;
  aoAlternar: (item: ItemFaturaResponseDTO, installment: ParcelaItemFaturaResponseDTO) => void;
}

interface RodapeDaFaturaProps {
  podePagar: boolean;
  podeDesfazer: boolean;
  pagando: boolean;
  bloqueado: boolean;
  aoAlternar: (desfazer: boolean) => void;
  aoFechar: () => void;
}

const FOCO_NA_FATURA = 'fatura';

function aceitaPagamento(installment: ParcelaItemFaturaResponseDTO | undefined): installment is ParcelaItemFaturaResponseDTO {
  return installment !== undefined && (installment.situacao !== 'PAGA' || installment.pagamentoAntecipado);
}

function descreverParcela(item: ItemFaturaResponseDTO, installment: ParcelaItemFaturaResponseDTO): string {
  return installment.total === 1
    ? `compra ${item.descricao}`
    : `parcela ${installment.numero} de ${installment.total} de ${item.descricao}`;
}

function aceitaDesfazer(detail: DetalheFaturaResponseDTO | null): boolean {
  if (!detail || detail.valorPago <= 0) return false;
  return detail.valorRestante <= 0 || detail.itens.some((item) => item.paga && !item.parcela);
}

function focarDepoisDoPagamento(dialog: HTMLElement, target: string): void {
  if (target === FOCO_NA_FATURA) {
    dialog.querySelector<HTMLButtonElement>('[data-acao="pagamento-fatura"]:not(:disabled)')?.focus();
    return;
  }

  [...dialog.querySelectorAll<HTMLElement>('[data-item]')]
    .find((row) => row.dataset.item === target)
    ?.querySelector<HTMLButtonElement>('button:not(:disabled)')
    ?.focus();
}

function RodapeDaFatura({ podePagar, podeDesfazer, pagando, bloqueado, aoAlternar, aoFechar }: RodapeDaFaturaProps) {
  return (
    <>
      {podeDesfazer ? (
        <Botao
          variante="ghost"
          data-acao="pagamento-fatura"
          carregando={pagando && !podePagar}
          disabled={bloqueado}
          onClick={() => aoAlternar(true)}
        >
          Desfazer pagamento
        </Botao>
      ) : null}
      <Botao variante="secondary" onClick={aoFechar}>
        Fechar
      </Botao>
      {podePagar ? (
        <Botao icone={Check} data-acao="pagamento-fatura" carregando={pagando} disabled={bloqueado} onClick={() => aoAlternar(false)}>
          Já paguei esta fatura
        </Botao>
      ) : null}
    </>
  );
}

function ResumoDaFatura({ invoice }: { invoice: FaturaCartaoResponseDTO }) {
  return (
    <header className={styles.summary}>
      <div className={styles.summaryMain}>
        <span className={styles.summaryLabel}>Total da fatura</span>
        <ValorMonetario valor={invoice.total} tamanho="lg" />
        {invoice.valorPago > 0 ? (
          <span className={styles.summaryPaid}>
            <span>
              Já pago <ValorMonetario valor={invoice.valorPago} tamanho="sm" tom="positive" />
            </span>
            <span className={styles.separator} aria-hidden="true">
              —
            </span>
            <span>
              Falta pagar <ValorMonetario valor={invoice.valorRestante} tamanho="sm" />
            </span>
          </span>
        ) : null}
      </div>

      <dl className={styles.summaryDates}>
        <div>
          <dt>Fechamento</dt>
          <dd>{formatarDataCompleta(invoice.dataFechamento)}</dd>
        </div>
        <div>
          <dt>Vencimento</dt>
          <dd>{formatarDataCompleta(invoice.dataVencimento)}</dd>
        </div>
        <div>
          <dt>Situação</dt>
          <dd>
            <Selo tom={tomDaFatura(invoice)} ponto>
              {rotuloDaFatura(invoice)}
            </Selo>
          </dd>
        </div>
      </dl>
    </header>
  );
}

function TextoDoItem({ item }: { item: ItemFaturaResponseDTO }) {
  const installment = item.parcela;

  return (
    <span className={styles.itemText}>
      <span className={styles.itemDescription}>
        {item.descricao}
        {installment && installment.total > 1 ? (
          <span className={styles.installment}>
            {installment.numero}/{installment.total}
          </span>
        ) : null}
        {item.idRecorrente ? (
          <span className={styles.recurring}>
            <Repeat size={12} strokeWidth={2.25} aria-hidden="true" />
            Recorrente
          </span>
        ) : null}
      </span>

      {item.categoria ? (
        <span className={styles.category}>
          <span className={styles.categoryDot} style={{ backgroundColor: corDaPaleta(item.categoria.tokenCor) }} aria-hidden="true" />
          {item.categoria.nome}
        </span>
      ) : null}
    </span>
  );
}

function PagamentoDoItem({ item, emEspera, bloqueado, aoAlternar }: ItemDaFaturaProps) {
  const installment = item.parcela;

  if (aceitaPagamento(installment)) {
    return (
      <span className={styles.itemPayment}>
        <ControlePagamentoParcela
          paga={installment.situacao === 'PAGA'}
          pagamentoAntecipado={installment.pagamentoAntecipado}
          alvo={descreverParcela(item, installment)}
          emEspera={emEspera?.idCompra === installment.idCompra && emEspera.numero === installment.numero}
          bloqueado={bloqueado}
          aoAlternar={() => aoAlternar(item, installment)}
        />
      </span>
    );
  }

  if (!item.paga) return null;

  return (
    <span className={styles.itemPayment}>
      <MarcaPagamento />
    </span>
  );
}

function ItemDaFatura(props: ItemDaFaturaProps) {
  const { item } = props;

  return (
    <li className={styles.item} data-item={item.id}>
      <span className={`${styles.itemDate} tabular`}>{formatarDataCurta(item.data)}</span>
      <TextoDoItem item={item} />
      <span className={styles.itemValue}>
        <ValorMonetario valor={item.valor} tamanho="sm" tom={item.paga ? 'muted' : 'default'} />
      </span>
      <PagamentoDoItem {...props} />
    </li>
  );
}

export function ModalDetalheFatura({ fatura, aoAlterar, aoFechar }: ModalDetalheFaturaProps) {
  const invoiceId = fatura?.id ?? null;
  const listRef = useRef<HTMLUListElement>(null);
  const focusAfterPayment = useRef<string | null>(null);

  const fetchDetail = useCallback(
    (signal: AbortSignal) => (invoiceId ? faturaService.buscar(invoiceId, signal) : Promise.resolve(null)),
    [invoiceId],
  );

  const { dados, carregando, erro, recarregar } = useDadosAssincronos(fetchDetail, [invoiceId]);

  const refresh = useCallback(() => {
    recarregar();
    aoAlterar();
  }, [recarregar, aoAlterar]);

  const pagamento = usePagamentoParcela(dados, refresh);
  const pagamentoFatura = usePagamentoFatura(dados, refresh);

  useEffect(() => {
    const target = focusAfterPayment.current;
    const dialog = listRef.current?.closest<HTMLElement>('[role="dialog"]');
    if (target === null || !dialog) return;
    focusAfterPayment.current = null;

    if (document.activeElement === document.body) focarDepoisDoPagamento(dialog, target);
  }, [dados]);

  if (!fatura) return null;

  const detail = dados?.id === fatura.id ? dados : null;
  const invoice = detail ?? fatura;
  const items = detail?.itens ?? [];
  const withPayment = items.some((item) => item.paga || aceitaPagamento(item.parcela));
  const busy = pagamento.emEspera !== null || pagamentoFatura.emEspera;

  const acompanharFoco = async (alvo: string, alternar: () => Promise<boolean>) => {
    focusAfterPayment.current = alvo;
    if (!(await alternar())) focusAfterPayment.current = null;
  };

  const toggleInvoicePayment = (undo: boolean) => {
    if (!detail) return;
    void acompanharFoco(FOCO_NA_FATURA, () => pagamentoFatura.alternar(detail, undo));
  };

  const togglePayment = (item: ItemFaturaResponseDTO, installment: ParcelaItemFaturaResponseDTO) => {
    void acompanharFoco(item.id, () =>
      pagamento.alternar({
        idCompra: installment.idCompra,
        descricao: item.descricao,
        numero: installment.numero,
        totalParcelas: installment.total,
        pagamentoAntecipado: installment.pagamentoAntecipado,
      }),
    );
  };

  return (
    <Modal
      aberto
      aoFechar={aoFechar}
      titulo={`Fatura de ${capitalizar(formatarRotuloMes(fatura.mes))}`}
      descricao={fatura.nomeCartao}
      tamanho="lg"
      rodape={
        <RodapeDaFatura
          podePagar={detail !== null && aceitaPagamentoDaFatura(detail)}
          podeDesfazer={aceitaDesfazer(detail)}
          pagando={pagamentoFatura.emEspera}
          bloqueado={busy}
          aoAlternar={toggleInvoicePayment}
          aoFechar={aoFechar}
        />
      }
    >
      <ResumoDaFatura invoice={invoice} />

      {!detail && carregando ? (
        <BlocoCarregando linhas={5} altura={220} />
      ) : erro ? (
        <EstadoVazio titulo="Não foi possível carregar as compras" descricao={erro.message} />
      ) : items.length === 0 ? (
        <EstadoVazio icone={Receipt} titulo="Nenhuma compra nesta fatura" descricao="O ciclo ainda não recebeu lançamentos neste cartão." />
      ) : (
        <ul
          ref={listRef}
          className={juntarClasses(styles.items, withPayment && styles.itemsWithPayment, 'refreshing')}
          aria-busy={carregando}
        >
          {items.map((item) => (
            <ItemDaFatura key={item.id} item={item} emEspera={pagamento.emEspera} bloqueado={busy} aoAlternar={togglePayment} />
          ))}
        </ul>
      )}
    </Modal>
  );
}
