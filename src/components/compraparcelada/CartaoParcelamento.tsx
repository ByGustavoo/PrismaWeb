import { useEffect, useRef } from 'react';
import type { AnimationEvent, RefObject } from 'react';
import { ChevronRight, Pencil, Trash2 } from 'lucide-react';
import { ValorMonetario } from '@/components/comum';
import { Selo, Botao, BarraProgresso } from '@/components/ui';
import { corDaPaleta } from '@/constants/cores';
import { ehCompraAVista } from '@/constants/compraparcelada/compraParcelada';
import { useQuitacaoRecente } from '@/hooks/compraparcelada/useQuitacaoRecente';
import type { CompraParceladaResponseDTO, ParcelaResponseDTO, PlanoCompraParceladaResponseDTO } from '@/types';
import { formatarDataCompleta, formatarMesCurto } from '@/utils/formatacao';
import { juntarClasses } from '@/utils/juntarClasses';
import styles from './CartaoParcelamento.module.css';

interface CartaoParcelamentoProps {
  plano: PlanoCompraParceladaResponseDTO;
  aoEditar: (purchase: CompraParceladaResponseDTO) => void;
  aoExcluir: (purchase: CompraParceladaResponseDTO) => void;
  aoAbrirParcelas: (plan: PlanoCompraParceladaResponseDTO) => void;
}

const ESPERA_ROLAGEM_ATE_A_QUITACAO_MS = 650;

function revelarCartaoQuitado(card: HTMLLIElement): boolean {
  if (card.hasAttribute('data-origem-ativa')) return false;

  const { top, bottom } = card.getBoundingClientRect();
  if (top < 0 || bottom > window.innerHeight) {
    const reduzido = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    card.style.setProperty('--atraso-quitacao', `${ESPERA_ROLAGEM_ATE_A_QUITACAO_MS}ms`);
    card.scrollIntoView({ block: 'center', behavior: reduzido ? 'auto' : 'smooth' });
  }
  return true;
}

function useRevelarQuitacao(cardRef: RefObject<HTMLLIElement>, recente: boolean) {
  useEffect(() => {
    const card = cardRef.current;
    if (!recente || !card || revelarCartaoQuitado(card)) return;

    const observer = new MutationObserver(() => {
      if (revelarCartaoQuitado(card)) observer.disconnect();
    });
    observer.observe(card, { attributes: true, attributeFilter: ['data-origem-ativa'] });
    return () => observer.disconnect();
  }, [cardRef, recente]);
}

function IdentificacaoDaCompra({ plano, acabouDeQuitar }: { plano: PlanoCompraParceladaResponseDTO; acabouDeQuitar: boolean }) {
  const { compra: purchase } = plano;

  return (
    <span className={styles.identity}>
      <span className={styles.titleRow}>
        <span className={styles.title}>{purchase.descricao}</span>
        {ehCompraAVista(purchase.parcelas) ? <Selo tom="neutral">À vista</Selo> : null}
        {plano.parcelasRestantes === 0 ? (
          <Selo tom="positive" ponto className={acabouDeQuitar ? styles.seloQuitou : undefined}>
            Quitada
          </Selo>
        ) : null}
      </span>
      <span className={styles.meta}>
        {purchase.nomeCartao}
        {purchase.categoria ? (
          <>
            <span className={styles.separator} aria-hidden="true">
              —
            </span>
            <span className={styles.category}>
              <span
                className={styles.categoryDot}
                style={{ backgroundColor: corDaPaleta(purchase.categoria.tokenCor) }}
                aria-hidden="true"
              />
              {purchase.categoria.nome}
            </span>
          </>
        ) : null}
        <span className={styles.separator} aria-hidden="true">
          —
        </span>
        {formatarDataCompleta(purchase.dataCompra)}
      </span>
    </span>
  );
}

function ProgressoQuitado({ plano, ultima }: { plano: PlanoCompraParceladaResponseDTO; ultima: ParcelaResponseDTO | undefined }) {
  const parcelas = plano.compra.parcelas;

  return (
    <>
      <p className={styles.progressMain}>
        <span>
          <strong className="tabular">{parcelas}</strong> de <span className="tabular">{parcelas}</span>{' '}
          {ehCompraAVista(parcelas) ? 'parcela paga' : 'parcelas pagas'}
        </span>
      </p>
      {ultima ? (
        <p className={styles.progressSub}>
          {ultima.pagamentoAntecipado ? (
            'Quitada antes do prazo'
          ) : (
            <>
              Quitada em <span className="tabular">{formatarMesCurto(ultima.mes)}</span>
            </>
          )}
        </p>
      ) : null}
    </>
  );
}

function ProgressoEmAndamento({ plano, ultima }: { plano: PlanoCompraParceladaResponseDTO; ultima: ParcelaResponseDTO | undefined }) {
  return (
    <>
      <p className={styles.progressMain}>
        <span>
          Parcela <strong className="tabular">{plano.parcelaAtual?.numero ?? plano.parcelasPagas + 1}</strong> de{' '}
          <span className="tabular">{plano.compra.parcelas}</span>
        </span>
        <span className={styles.remaining}>
          <strong className="tabular">{plano.parcelasRestantes}</strong> {plano.parcelasRestantes === 1 ? 'restante' : 'restantes'}
        </span>
      </p>
      <p className={styles.progressSub}>
        <span className="tabular">{plano.parcelasPagas}</span> {plano.parcelasPagas === 1 ? 'paga' : 'pagas'}
        {ultima ? (
          <>
            <span className={styles.separator} aria-hidden="true">
              —
            </span>
            Última parcela em <span className="tabular">{formatarMesCurto(ultima.mes)}</span>
          </>
        ) : null}
      </p>
    </>
  );
}

function FatosDaCompra({ plano }: { plano: PlanoCompraParceladaResponseDTO }) {
  const current = plano.parcelaAtual;

  return (
    <dl className={styles.facts}>
      <div className={styles.fact}>
        <dt>Já pago</dt>
        <dd>
          <ValorMonetario valor={plano.valorPago} tamanho="sm" tom={plano.valorPago > 0 ? 'positive' : 'muted'} />
        </dd>
      </div>
      <div className={styles.fact}>
        <dt>Falta pagar</dt>
        <dd>
          <ValorMonetario valor={plano.valorRestante} tamanho="sm" tom={plano.parcelasRestantes === 0 ? 'muted' : 'default'} />
        </dd>
      </div>
      <div className={styles.fact}>
        <dt>Próxima parcela</dt>
        <dd className="tabular">{current ? formatarMesCurto(current.mes) : '—'}</dd>
      </div>
    </dl>
  );
}

export function CartaoParcelamento({ plano, aoEditar, aoExcluir, aoAbrirParcelas }: CartaoParcelamentoProps) {
  const { compra: purchase } = plano;
  const settled = plano.parcelasRestantes === 0;
  const lastInstallment = plano.cronograma[plano.cronograma.length - 1];
  const cardRef = useRef<HTMLLIElement>(null);
  const quitacao = useQuitacaoRecente(settled);
  useRevelarQuitacao(cardRef, quitacao.recente);

  const terminarQuitacao = (event: AnimationEvent<HTMLLIElement>) => {
    if (event.target === event.currentTarget && event.animationName.includes('anelQuitacao')) quitacao.encerrar();
  };

  return (
    <li
      ref={cardRef}
      data-onda="peca"
      data-origem-modal
      className={juntarClasses(styles.card, 'card-hover-accent', quitacao.recente && styles.quitou)}
      onAnimationEnd={terminarQuitacao}
    >
      <header className={styles.header}>
        <IdentificacaoDaCompra plano={plano} acabouDeQuitar={quitacao.recente} />

        <span className={styles.actions}>
          <Botao variante="ghost" tamanho="sm" icone={Pencil} aria-label={`Editar ${purchase.descricao}`} onClick={() => aoEditar(purchase)} />
          <Botao
            variante="ghost"
            tamanho="sm"
            icone={Trash2}
            className={styles.delete}
            aria-label={`Excluir ${purchase.descricao}`}
            onClick={() => aoExcluir(purchase)}
          />
        </span>
      </header>

      <div className={styles.headline}>
        <span className={styles.plan}>
          <span className="tabular">{purchase.parcelas}x</span> de <ValorMonetario valor={plano.valorParcela} tamanho="md" />
        </span>
        <span className={styles.total}>
          Total <ValorMonetario valor={purchase.valorTotal} tamanho="sm" tom="muted" />
        </span>
      </div>

      <div className={styles.progress}>
        <BarraProgresso
          valor={plano.parcelasPagas / purchase.parcelas}
          tom={settled ? 'positive' : 'accent'}
          segmentos={purchase.parcelas}
          rotulo={`Parcelas pagas de ${purchase.descricao}`}
        />

        {settled ? <ProgressoQuitado plano={plano} ultima={lastInstallment} /> : <ProgressoEmAndamento plano={plano} ultima={lastInstallment} />}
      </div>

      <FatosDaCompra plano={plano} />

      <button
        type="button"
        className={styles.toggle}
        data-acao="parcelas"
        aria-haspopup="dialog"
        onClick={() => aoAbrirParcelas(plano)}
      >
        {ehCompraAVista(purchase.parcelas) ? 'Ver a parcela' : `Ver as ${purchase.parcelas} parcelas`}
        <ChevronRight className={styles.chevron} size={15} strokeWidth={2} />
      </button>
    </li>
  );
}
