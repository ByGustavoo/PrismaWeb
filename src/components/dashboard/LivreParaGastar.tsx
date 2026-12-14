import { useId, useState } from 'react';
import type { CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { CircleHelp, CreditCard } from 'lucide-react';
import { ValorMonetario } from '@/components/comum';
import { useTelas } from '@/providers/ProvedorTelas';
import type { LivreParaGastarResponseDTO } from '@/types';
import { juntarClasses } from '@/utils/juntarClasses';
import { mesDasProximasFaturas, notaDosDias, tituloDoLivre, trechosComprometidos } from './contaDoLivre';
import type { ChaveTrecho, TrechoComprometido } from './contaDoLivre';
import styles from './LivreParaGastar.module.css';

interface LivreParaGastarProps {
  livre: LivreParaGastarResponseDTO | null;
}

export function LivreParaGastar({ livre }: LivreParaGastarProps) {
  const [ultimo, setUltimo] = useState(livre);
  if (livre && livre !== ultimo) setUltimo(livre);

  const exibido = livre ?? ultimo;

  return (
    <div className={styles.reveal} data-aberto={livre !== null}>
      <div className={styles.clip}>{exibido ? <FaixaDoLivre livre={exibido} /> : null}</div>
    </div>
  );
}

function FaixaDoLivre({ livre }: { livre: LivreParaGastarResponseDTO }) {
  const titleId = useId();
  const explanationId = useId();
  const [explanationOpen, setExplanationOpen] = useState(false);
  const [destaque, setDestaque] = useState<ChaveTrecho | null>(null);
  const trechos = trechosComprometidos(livre);

  return (
    <section className={`${styles.panel} card-hover-accent`} aria-labelledby={titleId}>
      <div className={styles.layout}>
        <div className={styles.summary}>
          <div className={styles.heading}>
            <h2 id={titleId} className={styles.title}>
              {tituloDoLivre(livre)}
            </h2>
            <button
              type="button"
              className={styles.help}
              aria-label="Como esta conta é feita"
              aria-expanded={explanationOpen}
              aria-controls={explanationId}
              onClick={() => setExplanationOpen((open) => !open)}
            >
              <CircleHelp size={14} strokeWidth={2} aria-hidden="true" />
            </button>
          </div>
          <ValorMonetario
            valor={Math.abs(livre.valor)}
            tom={livre.valor > 0 ? 'positive' : livre.valor < 0 ? 'negative' : 'default'}
            tamanho="xl"
            animar
            contarAoAparecer
          />
          <p className={styles.daily}>
            {livre.porDia !== undefined ? <ValorMonetario valor={livre.porDia} animar /> : null}
            <span>{notaDosDias(livre)}</span>
          </p>
        </div>

        <div className={styles.breakdown}>
          <ContaEscrita livre={livre} />
          <BarraDoLivre trechos={trechos} livre={Math.max(livre.valor, 0)} destaque={destaque} />
          <LegendaDoLivre livre={livre} trechos={trechos} aoDestacar={setDestaque} />
        </div>
      </div>

      <div id={explanationId} className={styles.explanation} hidden={!explanationOpen}>
        <p>
          É o saldo de hoje mais o que ainda vai entrar, menos o que já tem destino até o fim do mês: faturas que vencem,
          recorrentes ainda sem lançamento, despesas agendadas ou pendentes e transferências para fora do saldo total.
        </p>
        <p>
          Compra no cartão de crédito só diminui este valor no mês em que a fatura vence. O número é diferente do da
          Previsão financeira porque lá também entra o que você costuma gastar.
        </p>
      </div>
    </section>
  );
}

function ContaEscrita({ livre }: { livre: LivreParaGastarResponseDTO }) {
  const faltando = livre.valor < 0;

  return (
    <dl className={styles.equation}>
      <div className={styles.term}>
        <dt>Saldo de hoje</dt>
        <dd>
          <ValorMonetario valor={livre.saldoAtual} tom={livre.saldoAtual < 0 ? 'negative' : 'default'} animar />
        </dd>
      </div>
      <div className={styles.term} data-operador="+">
        <dt>A receber</dt>
        <dd>
          <ValorMonetario valor={livre.receitas} animar />
        </dd>
      </div>
      <div className={styles.term} data-operador="−">
        <dt>Comprometido</dt>
        <dd>
          <ValorMonetario valor={livre.comprometido} animar />
        </dd>
      </div>
      <div className={juntarClasses(styles.term, styles.result)} data-operador="=">
        <dt>{faltando ? 'Falta' : 'Livre'}</dt>
        <dd>
          <ValorMonetario valor={livre.valor} tom={faltando ? 'negative' : livre.valor > 0 ? 'positive' : 'default'} animar />
        </dd>
      </div>
    </dl>
  );
}

interface BarraDoLivreProps {
  trechos: TrechoComprometido[];
  livre: number;
  destaque: ChaveTrecho | null;
}

function BarraDoLivre({ trechos, livre, destaque }: BarraDoLivreProps) {
  return (
    <div className={styles.bar} data-destaque={destaque !== null} aria-hidden="true">
      {trechos.map((trecho) => (
        <span
          key={trecho.chave}
          className={styles.segment}
          data-trecho={trecho.chave}
          data-ativo={trecho.chave === destaque}
          style={{ '--parte': trecho.valor } as CSSProperties}
        />
      ))}
      {livre > 0 ? (
        <span className={styles.segment} data-trecho="livre" style={{ '--parte': livre } as CSSProperties} />
      ) : null}
    </div>
  );
}

interface LegendaDoLivreProps {
  livre: LivreParaGastarResponseDTO;
  trechos: TrechoComprometido[];
  aoDestacar: (chave: ChaveTrecho | null) => void;
}

function LegendaDoLivre({ livre, trechos, aoDestacar }: LegendaDoLivreProps) {
  const { estaOculto } = useTelas();

  return (
    <div className={styles.legend}>
      {trechos.length > 0 ? (
        <ul className={styles.items}>
          {trechos.map((trecho) => (
            <li key={trecho.chave} onPointerEnter={() => aoDestacar(trecho.chave)} onPointerLeave={() => aoDestacar(null)}>
              {estaOculto(trecho.destino) ? (
                <span className={styles.item}>
                  <ItemDaLegenda trecho={trecho} />
                </span>
              ) : (
                <Link
                  className={styles.item}
                  to={trecho.destino}
                  onFocus={() => aoDestacar(trecho.chave)}
                  onBlur={() => aoDestacar(null)}
                >
                  <ItemDaLegenda trecho={trecho} />
                </Link>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p className={styles.note}>Nada comprometido até o fim do mês</p>
      )}

      {livre.proximasFaturas > 0 ? (
        <p className={juntarClasses(styles.note, styles.next)}>
          <CreditCard size={14} strokeWidth={2} aria-hidden="true" />
          <span>
            Em {mesDasProximasFaturas(livre)} vencem <ValorMonetario valor={livre.proximasFaturas} tom="muted" tamanho="sm" /> em
            faturas, fora desta conta
          </span>
        </p>
      ) : null}
    </div>
  );
}

function ItemDaLegenda({ trecho }: { trecho: TrechoComprometido }) {
  return (
    <>
      <span className={styles.marker} data-trecho={trecho.chave} aria-hidden="true" />
      <span className={styles.name}>{trecho.rotulo}</span>
      <ValorMonetario valor={trecho.valor} tamanho="sm" />
    </>
  );
}
