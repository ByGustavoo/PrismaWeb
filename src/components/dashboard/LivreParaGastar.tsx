import { useId, useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { CircleHelp, CreditCard, SlidersHorizontal } from 'lucide-react';
import { ValorMonetario } from '@/components/comum';
import { Botao } from '@/components/ui';
import { caminhos } from '@/routes/caminhos';
import { useTelas } from '@/providers/ProvedorTelas';
import type { LivreParaGastarResponseDTO } from '@/types';
import { juntarClasses } from '@/utils/juntarClasses';
import {
  mesDasProximasFaturas,
  notaDoLimite,
  rotuloDosDias,
  seguePeloLimite,
  termosDaConta,
  tituloDoLivre,
  trechosDaConta,
} from './contaDoLivre';
import type { ChaveTrecho, TrechoDaConta } from './contaDoLivre';
import { ModalContaDoLivre } from './ModalContaDoLivre';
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
  const [explanationOpen, setExplanationOpen] = useState(false);
  const [destaque, setDestaque] = useState<ChaveTrecho | null>(null);
  const trechos = trechosDaConta(livre);

  return (
    <section data-onda="bloco" className={`${styles.panel} card-hover-accent`} aria-labelledby={titleId}>
      <h2 id={titleId} className="visually-hidden">
        Livre para gastar
      </h2>

      <div className={styles.layout}>
        <ResumoDoLivre livre={livre} />

        <div className={styles.breakdown}>
          <div className={styles.account}>
            <ContaEscrita livre={livre} />
            <Botao
              className={styles.explain}
              variante="secondary"
              tamanho="sm"
              icone={CircleHelp}
              aria-haspopup="dialog"
              onClick={() => setExplanationOpen(true)}
            >
              Entenda a conta
            </Botao>
            <BarraDoLivre trechos={trechos} destaque={destaque} />
            <LegendaDoLivre livre={livre} trechos={trechos} aoDestacar={setDestaque} />
            <NotasDoLivre livre={livre} />
          </div>
        </div>
      </div>

      <ModalContaDoLivre aberto={explanationOpen} aoFechar={() => setExplanationOpen(false)} livre={livre} />
    </section>
  );
}

function ResumoDoLivre({ livre }: { livre: LivreParaGastarResponseDTO }) {
  return (
    <dl className={styles.summary}>
      <LinhaDoResumo rotulo="Dias que faltam no mês">
        <span className={styles.days}>
          <span className={juntarClasses('tabular', styles.figure)}>{livre.diasRestantes}</span>
          {rotuloDosDias(livre)}
        </span>
      </LinhaDoResumo>
      <LinhaDoResumo rotulo="Dá para gastar por dia">
        <ValorMonetario className={styles.figure} valor={livre.porDia ?? 0} animar contarAoAparecer />
      </LinhaDoResumo>
      <LinhaDoResumo rotulo={tituloDoLivre(livre)}>
        <ValorMonetario
          className={styles.figure}
          valor={Math.abs(livre.valor)}
          tom={livre.valor > 0 ? 'positive' : livre.valor < 0 ? 'negative' : 'default'}
          animar
          contarAoAparecer
        />
      </LinhaDoResumo>
    </dl>
  );
}

function LinhaDoResumo({ rotulo, children }: { rotulo: string; children: ReactNode }) {
  return (
    <div className={styles.line}>
      <dt>{rotulo}</dt>
      <dd>{children}</dd>
    </div>
  );
}

function ContaEscrita({ livre }: { livre: LivreParaGastarResponseDTO }) {
  return (
    <dl className={styles.equation}>
      {termosDaConta(livre).map(({ rotulo, valor, operador }) => (
        <div
          key={operador ? `${operador}${rotulo}` : 'base'}
          className={juntarClasses(styles.term, operador === '=' && styles.result)}
          data-operador={operador}
        >
          <dt>{rotulo}</dt>
          <dd>
            <ValorMonetario
              valor={valor}
              tom={valor < 0 ? 'negative' : operador === '=' && valor > 0 ? 'positive' : 'default'}
              animar
            />
          </dd>
        </div>
      ))}
    </dl>
  );
}

function BarraDoLivre({ trechos, destaque }: { trechos: TrechoDaConta[]; destaque: ChaveTrecho | null }) {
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
    </div>
  );
}

interface LegendaDoLivreProps {
  livre: LivreParaGastarResponseDTO;
  trechos: TrechoDaConta[];
  aoDestacar: (chave: ChaveTrecho | null) => void;
}

function LegendaDoLivre({ livre, trechos, aoDestacar }: LegendaDoLivreProps) {
  const { estaOculto } = useTelas();
  const peloLimite = seguePeloLimite(livre);
  const itens = peloLimite ? trechos : trechos.filter((trecho) => trecho.chave !== 'livre');

  if (itens.length === 0) {
    return <p className={juntarClasses(styles.note, styles.items)}>Nada comprometido até o fim do mês</p>;
  }

  return (
    <ul className={styles.items}>
      {itens.map((trecho) => (
        <li key={trecho.chave} onPointerEnter={() => aoDestacar(trecho.chave)} onPointerLeave={() => aoDestacar(null)}>
          {trecho.destino && !estaOculto(trecho.destino) ? (
            <Link
              className={styles.item}
              to={trecho.destino}
              onFocus={() => aoDestacar(trecho.chave)}
              onBlur={() => aoDestacar(null)}
            >
              <ItemDaLegenda trecho={trecho} comValor />
            </Link>
          ) : (
            <span className={styles.item}>
              <ItemDaLegenda trecho={trecho} comValor={!peloLimite} />
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}

function ItemDaLegenda({ trecho, comValor }: { trecho: TrechoDaConta; comValor: boolean }) {
  return (
    <>
      <span className={styles.marker} data-trecho={trecho.chave} aria-hidden="true" />
      <span className={styles.name}>{trecho.rotulo}</span>
      {comValor ? <ValorMonetario valor={trecho.valor} tamanho="sm" /> : null}
    </>
  );
}

function NotasDoLivre({ livre }: { livre: LivreParaGastarResponseDTO }) {
  return (
    <div className={styles.notes}>
      {!seguePeloLimite(livre) && livre.proximasFaturas > 0 ? (
        <p className={juntarClasses(styles.note, styles.next)}>
          <CreditCard size={14} strokeWidth={2} aria-hidden="true" />
          <span>
            Em {mesDasProximasFaturas(livre)} vencem <ValorMonetario valor={livre.proximasFaturas} tom="muted" tamanho="sm" /> em
            faturas, fora desta conta
          </span>
        </p>
      ) : null}
      <Link className={juntarClasses(styles.note, styles.next)} to={caminhos.configuracoes}>
        <SlidersHorizontal size={14} strokeWidth={2} aria-hidden="true" />
        <span>{notaDoLimite(livre)}</span>
      </Link>
    </div>
  );
}
