import { useMemo } from 'react';
import type { CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Pause, Pencil, Play, Trash2 } from 'lucide-react';
import { ValorMonetario } from '@/components/comum';
import { GraficoHistoricoPreco } from '@/components/meta/GraficoHistoricoPreco';
import { VariacaoPreco } from '@/components/meta/VariacaoPreco';
import { Botao, Modal, Selo } from '@/components/ui';
import { ROTULO_LANCAMENTO_AUTOMATICO, rotuloFrequencia, rotuloSituacaoRecorrente } from '@/constants/recorrente/recorrente';
import { useIndicadoresRolagem } from '@/hooks/useIndicadoresRolagem';
import { useTelas } from '@/providers/ProvedorTelas';
import { PARAMETRO_BUSCA, caminhos } from '@/routes/caminhos';
import type { CobrancaRecorrenteResponseDTO, HistoricoRecorrenteResponseDTO, RecorrenteResponseDTO, Tendencia } from '@/types';
import { capitalizar, formatarDataNumerica, formatarRotuloRecebimento, formatarRotuloVencimento } from '@/utils/formatacao';
import { juntarClasses } from '@/utils/juntarClasses';
import { fraseDaRecorrente } from './leitura';
import styles from './ModalDetalheRecorrente.module.css';

interface ModalDetalheRecorrenteProps {
  recorrente: RecorrenteResponseDTO | null;
  salvando: boolean;
  aoFechar: () => void;
  aoEditar: (recurring: RecorrenteResponseDTO) => void;
  aoExcluir: (recurring: RecorrenteResponseDTO) => void;
  aoAlternar: (recurring: RecorrenteResponseDTO) => void;
}

interface EntradaCobranca {
  chave: string;
  cobranca: CobrancaRecorrenteResponseDTO;
  mudanca: number;
  percentual: number;
  primeira: boolean;
}

const palavras = {
  DESPESA: { valor: 'Por cobrança', primeira: 'Primeira cobrança', pago: 'Já pago em 12 meses', historico: 'Cobranças dos últimos 12 meses', proxima: 'Próxima cobrança' },
  RECEITA: { valor: 'Por recebimento', primeira: 'Primeiro recebimento', pago: 'Recebido em 12 meses', historico: 'Recebimentos dos últimos 12 meses', proxima: 'Próximo recebimento' },
} as const;

function tendenciaDe(mudanca: number): Tendencia {
  if (mudanca > 0) return 'ALTA';
  return mudanca < 0 ? 'BAIXA' : 'ESTAVEL';
}

function entradasDasCobrancas(historico: HistoricoRecorrenteResponseDTO | undefined): EntradaCobranca[] {
  if (!historico) return [];

  return historico.cobrancas
    .map((cobranca, indice) => {
      const anterior = indice > 0 ? historico.cobrancas[indice - 1] : undefined;
      const mudanca = anterior ? Math.round((cobranca.valor - anterior.valor) * 100) / 100 : 0;
      const percentual = anterior && anterior.valor > 0 ? (mudanca / anterior.valor) * 100 : 0;

      return { chave: `${cobranca.data}-${indice}`, cobranca, mudanca, percentual, primeira: indice === 0 };
    })
    .reverse();
}

function descricaoDaRecorrente(recorrente: RecorrenteResponseDTO): string {
  const partes = [recorrente.categoria?.nome, recorrente.nomeOrigem, rotuloFrequencia[recorrente.frequencia]];
  if (recorrente.lancarAutomaticamente && recorrente.situacao === 'ATIVO') partes.push(ROTULO_LANCAMENTO_AUTOMATICO);
  return partes.filter(Boolean).join(' — ');
}

function Cabecalho({ recorrente }: { recorrente: RecorrenteResponseDTO }) {
  const historico = recorrente.historico;
  const comVariacao = recorrente.assinatura && historico && historico.quantidade > 1;

  return (
    <header className={styles.head}>
      <div className={styles.headMain}>
        <span className={styles.headLabel}>{palavras[recorrente.tipo].valor}</span>
        <ValorMonetario valor={recorrente.valor} tamanho="lg" tom={recorrente.tipo === 'RECEITA' ? 'positive' : 'default'} animar />
        {comVariacao ? (
          <VariacaoPreco
            variacao={historico.variacao}
            percentual={historico.variacaoPercentual ?? 0}
            tendencia={historico.tendencia}
            legenda="Desde a primeira cobrança"
          />
        ) : (
          <span className={styles.headHint}>
            <ValorMonetario valor={recorrente.custoAnual} tamanho="sm" tom="muted" /> por ano
          </span>
        )}
      </div>
    </header>
  );
}

function Analise({ recorrente }: { recorrente: RecorrenteResponseDTO }) {
  const historico = recorrente.historico;
  const despesa = recorrente.tipo === 'DESPESA';
  const vazio = <span className={styles.empty}>—</span>;

  return (
    <dl className={styles.analysis}>
      <div>
        <dt>{palavras[recorrente.tipo].primeira}</dt>
        <dd>{historico ? <ValorMonetario valor={historico.primeiroValor} tamanho="sm" animar /> : vazio}</dd>
      </div>
      <div>
        <dt>Menor valor</dt>
        <dd>{historico ? <ValorMonetario valor={historico.menorValor} tamanho="sm" tom={despesa ? 'positive' : 'default'} animar /> : vazio}</dd>
      </div>
      <div>
        <dt>Maior valor</dt>
        <dd>{historico ? <ValorMonetario valor={historico.maiorValor} tamanho="sm" tom={despesa ? 'negative' : 'default'} animar /> : vazio}</dd>
      </div>
      <div>
        <dt>Valor médio</dt>
        <dd>{historico ? <ValorMonetario valor={historico.valorMedio} tamanho="sm" tom="muted" animar /> : vazio}</dd>
      </div>
      <div>
        <dt>Por ano</dt>
        <dd>
          <ValorMonetario valor={recorrente.custoAnual} tamanho="sm" animar />
        </dd>
      </div>
      <div>
        <dt>{palavras[recorrente.tipo].pago}</dt>
        <dd>
          <ValorMonetario valor={historico?.totalPago ?? 0} tamanho="sm" animar />
          {historico ? (
            <span className={styles.caption}>
              {historico.quantidade} {despesa ? (historico.quantidade === 1 ? 'cobrança' : 'cobranças') : historico.quantidade === 1 ? 'recebimento' : 'recebimentos'}
            </span>
          ) : null}
        </dd>
      </div>
    </dl>
  );
}

function Grafico({ recorrente }: { recorrente: RecorrenteResponseDTO }) {
  const historico = recorrente.historico;
  const pontos = useMemo(
    () => historico?.cobrancas.map((cobranca, indice) => ({ id: `${cobranca.data}-${indice}`, data: cobranca.data, preco: cobranca.valor })) ?? [],
    [historico],
  );

  return (
    <div className={styles.chart}>
      {historico && historico.quantidade > 1 ? (
        <GraficoHistoricoPreco
          historico={pontos}
          precoMedio={historico.valorMedio}
          tendencia={recorrente.tipo === 'DESPESA' ? historico.tendencia : 'ESTAVEL'}
        />
      ) : (
        <p className={styles.chartHint}>
          A curva do valor aparece a partir {recorrente.tipo === 'DESPESA' ? 'da segunda cobrança lançada' : 'do segundo recebimento lançado'}.
        </p>
      )}
    </div>
  );
}

function ProximaCobranca({ recorrente, salvando, aoAlternar }: { recorrente: RecorrenteResponseDTO; salvando: boolean; aoAlternar: (recurring: RecorrenteResponseDTO) => void }) {
  const pausada = recorrente.situacao === 'PAUSADO';
  const receita = recorrente.tipo === 'RECEITA';
  const prazo = receita ? formatarRotuloRecebimento(recorrente.proximoVencimento) : formatarRotuloVencimento(recorrente.proximoVencimento);

  return (
    <section className={styles.next} aria-labelledby="recurring-next-title">
      <div className={styles.nextText}>
        <h3 className={styles.sectionTitle} id="recurring-next-title">
          {palavras[recorrente.tipo].proxima}
        </h3>
        <p className={styles.sectionHint}>
          {pausada ? (
            receita ? 'Pausada — Nenhum recebimento entra na previsão até você retomar.' : 'Pausada — Ela sai do custo e da previsão até você retomar.'
          ) : (
            <>
              <span className="tabular">{formatarDataNumerica(recorrente.proximoVencimento)}</span> — {capitalizar(prazo)} —{' '}
              {recorrente.lancarAutomaticamente ? `Lança sozinha em ${recorrente.nomeOrigem}` : `Você lança à mão em ${recorrente.nomeOrigem}`}
            </>
          )}
        </p>
      </div>

      <Botao variante="secondary" icone={pausada ? Play : Pause} disabled={salvando} onClick={() => aoAlternar(recorrente)}>
        {pausada ? 'Retomar' : 'Pausar'}
      </Botao>
    </section>
  );
}

function Historico({ recorrente, entradas }: { recorrente: RecorrenteResponseDTO; entradas: EntradaCobranca[] }) {
  const rolagem = useIndicadoresRolagem<HTMLDivElement>([recorrente.id]);
  const despesa = recorrente.tipo === 'DESPESA';

  return (
    <section className={styles.historySection} aria-labelledby="recurring-history-title">
      <h3 className={styles.sectionTitle} id="recurring-history-title">
        {palavras[recorrente.tipo].historico}
      </h3>

      {entradas.length === 0 ? (
        <p className={styles.historyEmpty}>Nada lançado ainda.</p>
      ) : (
        <div className={styles.historyFrame} {...(rolagem.acima ? { 'data-acima': '' } : {})} {...(rolagem.abaixo ? { 'data-abaixo': '' } : {})}>
          <div
            ref={rolagem.ref}
            className={styles.historyScroll}
            role="region"
            aria-labelledby="recurring-history-title"
            onScroll={rolagem.medir}
            {...(rolagem.rolavel ? { tabIndex: 0 } : {})}
          >
            <ul className={styles.history}>
              {entradas.map((entrada, indice) => (
                <li key={entrada.chave} className={juntarClasses(styles.item, 'list-item-in')} style={{ '--i': indice } as CSSProperties}>
                  <div className={styles.entry}>
                    <span className={`${styles.entryDate} tabular`}>{formatarDataNumerica(entrada.cobranca.data)}</span>
                    <span className={styles.entryText}>
                      <ValorMonetario valor={entrada.cobranca.valor} tamanho="sm" />
                    </span>
                    {entrada.primeira ? (
                      <span className={styles.entryFirst}>{despesa ? 'Primeira do período' : 'Primeiro do período'}</span>
                    ) : despesa && entrada.mudanca !== 0 ? (
                      <VariacaoPreco tamanho="sm" separarPercentual variacao={entrada.mudanca} percentual={entrada.percentual} tendencia={tendenciaDe(entrada.mudanca)} />
                    ) : (
                      <span className={styles.entryFirst}>{entrada.mudanca === 0 ? 'Mesmo valor' : 'Valor diferente'}</span>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </section>
  );
}

function Lateral({ recorrente }: { recorrente: RecorrenteResponseDTO }) {
  const { estaOculto } = useTelas();
  const destino = `${caminhos.lancamentos}?${PARAMETRO_BUSCA}=${encodeURIComponent(recorrente.descricao)}`;

  return (
    <div className={styles.side}>
      {estaOculto(destino) ? null : (
        <div className={styles.quickActions}>
          <Link className={styles.link} to={destino}>
            <ArrowUpRight size={16} strokeWidth={2} aria-hidden="true" />
            Ver em Lançamentos
          </Link>
        </div>
      )}

      {recorrente.observacoes ? (
        <div className={styles.notes}>
          <span className={styles.notesLabel}>Sua observação</span>
          <p className={styles.notesText}>{recorrente.observacoes}</p>
        </div>
      ) : null}
    </div>
  );
}

export function ModalDetalheRecorrente({ recorrente, salvando, aoFechar, aoEditar, aoExcluir, aoAlternar }: ModalDetalheRecorrenteProps) {
  const entradas = useMemo(() => entradasDasCobrancas(recorrente?.historico), [recorrente]);

  if (!recorrente) return null;

  const frase = fraseDaRecorrente(recorrente);

  return (
    <Modal
      aberto
      aoFechar={aoFechar}
      titulo={recorrente.descricao}
      seloTitulo={
        <Selo tom={recorrente.situacao === 'ATIVO' ? 'accent' : 'neutral'} ponto={recorrente.situacao === 'ATIVO'}>
          {rotuloSituacaoRecorrente[recorrente.situacao]}
        </Selo>
      }
      descricao={descricaoDaRecorrente(recorrente)}
      tamanho="xl"
      rodape={
        <>
          <Botao className={styles.footerStart} variante="ghost" icone={Trash2} disabled={salvando} onClick={() => aoExcluir(recorrente)}>
            Excluir
          </Botao>
          <Botao variante="secondary" icone={Pencil} disabled={salvando} onClick={() => aoEditar(recorrente)}>
            Editar
          </Botao>
          <Botao onClick={aoFechar}>Fechar</Botao>
        </>
      }
    >
      <div className={styles.body}>
        <Cabecalho recorrente={recorrente} />

        <p className={juntarClasses(styles.insight, styles[frase.tom])}>
          <span className={styles.insightDot} aria-hidden="true" />
          {frase.texto}
        </p>

        <Analise recorrente={recorrente} />
        <Grafico recorrente={recorrente} />
        <ProximaCobranca recorrente={recorrente} salvando={salvando} aoAlternar={aoAlternar} />

        <div className={styles.aside}>
          <Historico recorrente={recorrente} entradas={entradas} />
          <Lateral recorrente={recorrente} />
        </div>
      </div>
    </Modal>
  );
}
