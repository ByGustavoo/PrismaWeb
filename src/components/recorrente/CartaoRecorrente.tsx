import type { ReactNode } from 'react';
import { CalendarClock, Minus, Pause, PiggyBank, Play, Trash2, Zap } from 'lucide-react';
import { ValorMonetario } from '@/components/comum';
import { CurvaDoCartao } from '@/components/graficos/CurvaDoCartao';
import { VariacaoPreco } from '@/components/meta/VariacaoPreco';
import { Botao, Selo } from '@/components/ui';
import { corDaPaleta } from '@/constants/cores';
import {
  DIAS_VENCIMENTO_PROXIMO,
  ROTULO_LANCAMENTO_AUTOMATICO,
  proximasOcorrencias,
  rotuloFrequencia,
  rotuloSituacaoRecorrente,
  tomSituacaoRecorrente,
} from '@/constants/recorrente/recorrente';
import type { RecorrenteResponseDTO } from '@/types';
import { diasEntre, hojeISO } from '@/utils/data';
import { capitalizar, formatarDataNumerica, formatarRotuloRecebimento, formatarRotuloVencimento } from '@/utils/formatacao';
import { juntarClasses } from '@/utils/juntarClasses';
import { leituraDaAssinatura } from './leitura';
import styles from './CartaoRecorrente.module.css';

interface AcoesDoCorpo {
  aoAlternar: (recurring: RecorrenteResponseDTO) => void;
  aoLigarLancamento: (recurring: RecorrenteResponseDTO) => void;
}

interface CartaoRecorrenteProps extends AcoesDoCorpo {
  recorrente: RecorrenteResponseDTO;
  aoAbrir: (recurring: RecorrenteResponseDTO) => void;
  aoExcluir: (recurring: RecorrenteResponseDTO) => void;
}

const LEGENDA_VARIACAO_ASSINATURA = 'Desde a primeira cobrança';

function Etiquetas({ recorrente }: { recorrente: RecorrenteResponseDTO }) {
  return (
    <span className={styles.tags}>
      {recorrente.situacao === 'ATIVO' && recorrente.lancarAutomaticamente ? <Selo tom="accent">{ROTULO_LANCAMENTO_AUTOMATICO}</Selo> : null}
      <Selo tom="neutral">{rotuloFrequencia[recorrente.frequencia]}</Selo>
    </span>
  );
}

function PorAno({ recorrente }: { recorrente: RecorrenteResponseDTO }) {
  if (recorrente.situacao === 'PAUSADO') {
    return (
      <p className={juntarClasses(styles.annual, styles.saving)}>
        <PiggyBank size={14} strokeWidth={2} aria-hidden="true" />
        Você economiza <ValorMonetario valor={recorrente.custoAnual} tamanho="sm" tom="positive" /> por ano
      </p>
    );
  }

  return (
    <p className={styles.annual}>
      <ValorMonetario valor={recorrente.custoAnual} tamanho="sm" /> por ano
    </p>
  );
}

type BlocoDaAssinatura = 'pausada' | 'proximas' | 'grafico';

const QUANTIDADE_PROXIMAS_COBRANCAS = 3;

function blocoDaAssinatura(recorrente: RecorrenteResponseDTO): BlocoDaAssinatura {
  if (recorrente.situacao === 'PAUSADO') return 'pausada';
  const historico = recorrente.historico;
  return historico && historico.quantidade > 1 && historico.menorValor !== historico.maiorValor ? 'grafico' : 'proximas';
}

function VariacaoDaAssinatura({ recorrente, bloco }: { recorrente: RecorrenteResponseDTO; bloco: BlocoDaAssinatura }) {
  const historico = recorrente.historico;

  if (bloco === 'grafico' && historico) {
    return (
      <VariacaoPreco
        variacao={historico.variacao}
        percentual={historico.variacaoPercentual ?? 0}
        tendencia={historico.tendencia}
        legenda={LEGENDA_VARIACAO_ASSINATURA}
        legendaAbaixo
        separarPercentual
      />
    );
  }

  if (bloco === 'proximas' && historico) {
    return (
      <span className={styles.sameValue}>
        <Minus size={14} strokeWidth={2.25} aria-hidden="true" />
        {historico.quantidade === 1 ? 'Primeira cobrança lançada' : `Mesmo valor em ${historico.quantidade} cobranças`}
      </span>
    );
  }

  return null;
}

function QuadroDaPausada({ recorrente, aoAlternar }: { recorrente: RecorrenteResponseDTO; aoAlternar: (recurring: RecorrenteResponseDTO) => void }) {
  return (
    <div className={styles.pausedBox}>
      <strong>Pausada — Sem cobranças por enquanto</strong>
      <span>Enquanto estiver pausada, ela não gera cobrança nem entra na previsão.</span>
      <Botao className={styles.boxButton} variante="secondary" tamanho="sm" icone={Play} onClick={() => aoAlternar(recorrente)}>
        Retomar assinatura
      </Botao>
    </div>
  );
}

function ProximasCobrancas({ recorrente, aoLigarLancamento }: { recorrente: RecorrenteResponseDTO; aoLigarLancamento: (recurring: RecorrenteResponseDTO) => void }) {
  const datas = proximasOcorrencias(recorrente.proximoVencimento, recorrente.frequencia, QUANTIDADE_PROXIMAS_COBRANCAS);

  return (
    <div className={styles.upcoming}>
      <span className={styles.upcomingTitle}>
        <CalendarClock size={14} strokeWidth={2} aria-hidden="true" />
        Próximas cobranças
      </span>
      <ol className={styles.upcomingList}>
        {datas.map((data) => (
          <li key={data}>
            <span className={styles.upcomingDot} aria-hidden="true" />
            <span className={`${styles.upcomingDate} tabular`}>{formatarDataNumerica(data)}</span>
            <ValorMonetario valor={recorrente.valor} tamanho="sm" tom="muted" />
          </li>
        ))}
      </ol>
      <div className={styles.upcomingFoot}>
        {recorrente.lancarAutomaticamente ? (
          <span>Lança sozinha na data</span>
        ) : (
          <>
            <span>{recorrente.historico ? 'Você lança à mão' : 'Sem cobrança ainda'}</span>
            <Botao className={styles.boxButton} variante="secondary" tamanho="sm" icone={Zap} onClick={() => aoLigarLancamento(recorrente)}>
              Ligar “Lança sozinha”
            </Botao>
          </>
        )}
      </div>
    </div>
  );
}

function CorpoDaAssinatura({ recorrente, aoAlternar, aoLigarLancamento }: AcoesDoCorpo & { recorrente: RecorrenteResponseDTO }) {
  const historico = recorrente.historico;
  const primeira = historico?.cobrancas[0];
  const ultima = historico?.cobrancas.at(-1);
  const leitura = leituraDaAssinatura(recorrente);
  const LeituraIcone = leitura.icone;
  const pausada = recorrente.situacao === 'PAUSADO';
  const bloco = blocoDaAssinatura(recorrente);

  return (
    <>
      <div className={styles.subscriptionValue}>
        <span className={styles.valueLabelRow}>
          <span className={styles.valueLabel}>Por cobrança</span>
          <Etiquetas recorrente={recorrente} />
        </span>
        <span className={styles.valueRow}>
          <ValorMonetario valor={recorrente.valor} tamanho="lg" tom={pausada ? 'muted' : 'default'} />
          {pausada ? null : (
            <span className={styles.perYear}>
              <ValorMonetario valor={recorrente.custoAnual} tamanho="sm" /> por ano
            </span>
          )}
        </span>
        <VariacaoDaAssinatura recorrente={recorrente} bloco={bloco} />
      </div>

      {bloco === 'pausada' ? <QuadroDaPausada recorrente={recorrente} aoAlternar={aoAlternar} /> : null}
      {bloco === 'proximas' ? <ProximasCobrancas recorrente={recorrente} aoLigarLancamento={aoLigarLancamento} /> : null}

      {bloco === 'grafico' && historico && primeira && ultima ? (
        <>
          <CurvaDoCartao
            className={styles.curve}
            valores={historico.cobrancas.map((cobranca) => cobranca.valor)}
            tendencia={historico.tendencia}
            media={historico.valorMedio}
            nomeDoPrimeiro="Primeira"
            contagem={`${historico.quantidade} cobranças`}
            inicio={formatarDataNumerica(primeira.data)}
            fim={formatarDataNumerica(ultima.data)}
            degrau
          />
          <Selo tom={leitura.tom} className={styles.reading}>
            <LeituraIcone size={14} strokeWidth={2} aria-hidden="true" />
            {leitura.texto}
          </Selo>
        </>
      ) : null}
    </>
  );
}

function CorpoComum({ recorrente }: { recorrente: RecorrenteResponseDTO }) {
  const paused = recorrente.situacao === 'PAUSADO';
  const income = recorrente.tipo === 'RECEITA';

  return (
    <>
      <div className={styles.figures}>
        <ValorMonetario valor={recorrente.valor} tamanho="lg" tom={paused ? 'muted' : income ? 'positive' : 'default'} />
        <Etiquetas recorrente={recorrente} />
      </div>
      {income ? null : <PorAno recorrente={recorrente} />}
    </>
  );
}

function Vencimento({ recorrente }: { recorrente: RecorrenteResponseDTO }): ReactNode {
  const paused = recorrente.situacao === 'PAUSADO';
  const income = recorrente.tipo === 'RECEITA';
  const days = diasEntre(hojeISO(), recorrente.proximoVencimento);
  const dueSoon = !income && !paused && days >= 0 && days <= DIAS_VENCIMENTO_PROXIMO;
  const dueLabel = income ? formatarRotuloRecebimento(recorrente.proximoVencimento) : formatarRotuloVencimento(recorrente.proximoVencimento);

  return (
    <span className={`${styles.due} ${dueSoon ? styles.dueSoon : ''}`}>
      {paused ? (
        income ? 'Sem recebimento enquanto pausada' : 'Sem vencimento enquanto pausada'
      ) : (
        <>
          {formatarDataNumerica(recorrente.proximoVencimento)}
          <span className={styles.separator} aria-hidden="true">
            —
          </span>
          {capitalizar(dueLabel)}
        </>
      )}
    </span>
  );
}

export function CartaoRecorrente({ recorrente, aoAbrir, aoAlternar, aoExcluir, aoLigarLancamento }: CartaoRecorrenteProps) {
  const paused = recorrente.situacao === 'PAUSADO';

  return (
    <li data-onda="peca" className={juntarClasses(styles.card, recorrente.assinatura && styles.subscription)} data-origem-modal="">
      <button type="button" className={styles.open} onClick={() => aoAbrir(recorrente)}>
        <span className="visually-hidden">Ver o detalhe de {recorrente.descricao}</span>
      </button>

      <div className={styles.content}>
        <div className={styles.top}>
          <span className={styles.identity}>
            <span className={styles.name}>{recorrente.descricao}</span>
            <span className={styles.meta}>
              {recorrente.categoria ? (
                <>
                  <span
                    className={styles.marker}
                    style={{ backgroundColor: corDaPaleta(recorrente.categoria.tokenCor) }}
                    aria-hidden="true"
                  />
                  {recorrente.categoria.nome}
                  <span className={styles.separator} aria-hidden="true">
                    —
                  </span>
                </>
              ) : null}
              <span className={styles.origin}>{recorrente.nomeOrigem}</span>
            </span>
          </span>

          <span className={styles.actions}>
            <button
              type="button"
              className={styles.action}
              aria-label={paused ? `Retomar ${recorrente.descricao}` : `Pausar ${recorrente.descricao}`}
              onClick={() => aoAlternar(recorrente)}
            >
              {paused ? <Play size={16} strokeWidth={2} /> : <Pause size={16} strokeWidth={2} />}
            </button>
            <button
              type="button"
              className={`${styles.action} ${styles.delete}`}
              aria-label={`Excluir ${recorrente.descricao}`}
              onClick={() => aoExcluir(recorrente)}
            >
              <Trash2 size={16} strokeWidth={2} />
            </button>
          </span>
        </div>

        {recorrente.assinatura ? (
          <CorpoDaAssinatura recorrente={recorrente} aoAlternar={aoAlternar} aoLigarLancamento={aoLigarLancamento} />
        ) : (
          <CorpoComum recorrente={recorrente} />
        )}

        <div className={styles.bottom}>
          {recorrente.assinatura && paused ? null : <Vencimento recorrente={recorrente} />}

          {paused ? (
            <Selo tom={tomSituacaoRecorrente[recorrente.situacao]} ponto>
              {rotuloSituacaoRecorrente[recorrente.situacao]}
            </Selo>
          ) : null}
        </div>
      </div>
    </li>
  );
}
