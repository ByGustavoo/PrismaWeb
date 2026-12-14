import { useEffect, useLayoutEffect, useRef } from 'react';
import type { AnimationEvent } from 'react';
import { Check } from 'lucide-react';
import { ValorMonetario } from '@/components/comum';
import { useIndicadoresRolagem } from '@/hooks/useIndicadoresRolagem';
import { useQuitacaoRecente } from '@/hooks/compraparcelada/useQuitacaoRecente';
import { tomSituacaoParcela } from './aparencia';
import { Selo, Botao, BarraProgresso, Modal } from '@/components/ui';
import { ehCompraAVista, rotuloQuantidadeParcelas, rotuloSituacaoParcela } from '@/constants/compraparcelada/compraParcelada';
import type { ParcelaResponseDTO, PlanoCompraParceladaResponseDTO } from '@/types';
import { juntarClasses } from '@/utils/juntarClasses';
import { formatarDataCompleta, formatarMesCurto } from '@/utils/formatacao';
import { ControlePagamentoParcela } from './ControlePagamentoParcela';
import styles from './ModalParcelasCompra.module.css';

interface ModalParcelasCompraProps {
  plano: PlanoCompraParceladaResponseDTO | null;
  atualizando: boolean;
  parcelaEmEspera: number | null;
  pagamentoBloqueado: boolean;
  aoAlternarPagamento: (plan: PlanoCompraParceladaResponseDTO, installment: ParcelaResponseDTO) => Promise<boolean>;
  aoFechar: () => void;
}

interface LinhaDaParcelaProps {
  plano: PlanoCompraParceladaResponseDTO;
  installment: ParcelaResponseDTO;
  emEspera: boolean;
  bloqueado: boolean;
  aoAlternar: (installment: ParcelaResponseDTO) => void;
}

function alvoDaParcela(plano: PlanoCompraParceladaResponseDTO, installment: ParcelaResponseDTO): string {
  const { compra: purchase } = plano;
  return ehCompraAVista(purchase.parcelas)
    ? `compra ${purchase.descricao}`
    : `parcela ${installment.numero} de ${purchase.parcelas} de ${purchase.descricao}`;
}

function rolarAteAParcelaAtual(list: HTMLElement): void {
  const current = list.querySelector<HTMLElement>('[data-atual]');
  const lead = current?.previousElementSibling;
  const anchor = lead instanceof HTMLElement ? lead : current;
  list.scrollTop = anchor ? anchor.offsetTop : 0;
}

function SeloQuitada({ quitada }: { quitada: boolean }) {
  const { recente, encerrar } = useQuitacaoRecente(quitada);
  if (!quitada) return null;

  const terminarHalo = (event: AnimationEvent<HTMLSpanElement>) => {
    if (event.target === event.currentTarget && event.animationName.includes('haloQuitada')) encerrar();
  };

  return (
    <span className={juntarClasses(styles.quitada, recente && styles.quitadaAgora)} onAnimationEnd={terminarHalo}>
      <Selo tom="positive">
        <Check size={13} strokeWidth={2.5} aria-hidden="true" />
        Quitada
      </Selo>
    </span>
  );
}

function ResumoDaCompra({ plano }: { plano: PlanoCompraParceladaResponseDTO }) {
  const { compra: purchase } = plano;
  const settled = plano.parcelasRestantes === 0;

  return (
    <header className={styles.summary}>
      <dl className={styles.facts}>
        <div className={styles.fact}>
          <dt>Já pago</dt>
          <dd>
            <ValorMonetario valor={plano.valorPago} tamanho="md" tom={plano.valorPago > 0 ? 'positive' : 'muted'} />
          </dd>
        </div>
        <div className={styles.fact}>
          <dt>Falta pagar</dt>
          <dd>
            <ValorMonetario valor={plano.valorRestante} tamanho="md" tom={settled ? 'muted' : 'default'} />
          </dd>
        </div>
        <div className={styles.fact}>
          <dt>Total</dt>
          <dd>
            <ValorMonetario valor={purchase.valorTotal} tamanho="md" tom="muted" />
          </dd>
        </div>
      </dl>

      <BarraProgresso
        valor={plano.parcelasPagas / purchase.parcelas}
        tom={settled ? 'positive' : 'accent'}
        segmentos={purchase.parcelas}
        rotulo={`Parcelas pagas de ${purchase.descricao}`}
      />

      <div className={styles.progressRow}>
        <SeloQuitada quitada={settled} />
        <p className={styles.progress}>
          <span className="tabular">{plano.parcelasPagas}</span> de <span className="tabular">{purchase.parcelas}</span>{' '}
          {ehCompraAVista(purchase.parcelas) ? 'parcela paga' : 'parcelas pagas'}
        </p>
      </div>
    </header>
  );
}

function LinhaDaParcela({ plano, installment, emEspera, bloqueado, aoAlternar }: LinhaDaParcelaProps) {
  const paid = installment.situacao === 'PAGA';
  const atual = installment.situacao === 'ATUAL';

  return (
    <li
      data-parcela={installment.numero}
      {...(atual ? { 'data-atual': '' } : {})}
      className={juntarClasses(styles.installment, paid && styles.installmentPaid, atual && styles.installmentCurrent)}
    >
      <span className={`${styles.number} tabular`}>
        {installment.numero}/{plano.compra.parcelas}
      </span>

      <span className={styles.when}>
        <span className={styles.monthLine}>
          <span className={`${styles.month} tabular`}>{formatarMesCurto(installment.mes)}</span>
          {atual ? (
            <Selo tom={tomSituacaoParcela.ATUAL} ponto pulsar>
              {rotuloSituacaoParcela.ATUAL}
            </Selo>
          ) : null}
        </span>
        <span className={`${styles.dueDate} tabular`}>Vence {formatarDataCompleta(installment.dataVencimento)}</span>
      </span>

      <span className={styles.value}>
        <ValorMonetario valor={installment.valor} tamanho="sm" tom={paid ? 'muted' : 'default'} />
      </span>

      <span className={styles.status}>
        <ControlePagamentoParcela
          discreto
          paga={paid}
          pagamentoAntecipado={installment.pagamentoAntecipado}
          alvo={alvoDaParcela(plano, installment)}
          emEspera={emEspera}
          bloqueado={bloqueado}
          aoAlternar={() => aoAlternar(installment)}
        />
      </span>
    </li>
  );
}

export function ModalParcelasCompra({
  plano,
  atualizando,
  parcelaEmEspera,
  pagamentoBloqueado,
  aoAlternarPagamento,
  aoFechar,
}: ModalParcelasCompraProps) {
  const focusAfterPayment = useRef<number | null>(null);
  const openId = plano?.compra.id ?? null;
  const scroll = useIndicadoresRolagem<HTMLUListElement>([openId]);
  const { ref: listRef, medir: measureScroll } = scroll;

  useLayoutEffect(() => {
    const list = listRef.current;
    if (!list) return;
    rolarAteAParcelaAtual(list);
    measureScroll();
  }, [openId, listRef, measureScroll]);

  useEffect(() => {
    const installmentNumber = focusAfterPayment.current;
    const list = listRef.current;
    if (installmentNumber === null || !list) return;
    focusAfterPayment.current = null;

    if (document.activeElement !== document.body) return;

    list.querySelector<HTMLButtonElement>(`[data-parcela="${installmentNumber}"] button:not(:disabled)`)?.focus();
  }, [plano]);

  if (!plano) return null;

  const { compra: purchase } = plano;
  const singlePayment = ehCompraAVista(purchase.parcelas);

  const togglePayment = async (installment: ParcelaResponseDTO) => {
    focusAfterPayment.current = installment.numero;
    const done = await aoAlternarPagamento(plano, installment);
    if (!done) focusAfterPayment.current = null;
  };

  return (
    <Modal
      aberto
      aoFechar={aoFechar}
      titulo={purchase.descricao}
      descricao={`${purchase.nomeCartao} — ${rotuloQuantidadeParcelas(purchase.parcelas)}`}
      tamanho="md"
      rodape={
        <Botao variante="secondary" onClick={aoFechar}>
          Fechar
        </Botao>
      }
    >
      <ResumoDaCompra plano={plano} />

      <div
        className={styles.frame}
        {...(scroll.acima ? { 'data-acima': '' } : {})}
        {...(scroll.abaixo ? { 'data-abaixo': '' } : {})}
      >
        <ul
          ref={listRef}
          className={`${styles.schedule} refreshing`}
          aria-busy={atualizando}
          aria-label={singlePayment ? `Parcela de ${purchase.descricao}` : `Parcelas de ${purchase.descricao}`}
          onScroll={measureScroll}
          {...(scroll.rolavel ? { tabIndex: 0 } : {})}
        >
          {plano.cronograma.map((installment) => (
            <LinhaDaParcela
              key={installment.numero}
              plano={plano}
              installment={installment}
              emEspera={parcelaEmEspera === installment.numero}
              bloqueado={pagamentoBloqueado}
              aoAlternar={(item) => void togglePayment(item)}
            />
          ))}
        </ul>
      </div>
    </Modal>
  );
}
