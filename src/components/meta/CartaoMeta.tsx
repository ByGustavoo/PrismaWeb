import { useState } from 'react';
import type { CSSProperties } from 'react';
import { ExternalLink, History, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { ValorMonetario } from '@/components/comum';
import { CurvaDoCartao } from '@/components/graficos/CurvaDoCartao';
import { Botao, DicaAcao, Selo } from '@/components/ui';
import { LEGENDA_VARIACAO_TOTAL_META, rotuloSituacaoMeta, tomSituacaoMeta } from '@/constants/meta/meta';
import type { AcompanhamentoMetaResponseDTO, MetaPrecoResponseDTO } from '@/types';
import { diasEntre, hojeISO } from '@/utils/data';
import { formatarDataNumerica } from '@/utils/formatacao';
import { juntarClasses } from '@/utils/juntarClasses';
import { VariacaoPreco } from './VariacaoPreco';
import { leituraNoCartao } from './aparencia';
import styles from './CartaoMeta.module.css';

interface CartaoMetaProps {
  acompanhamento: AcompanhamentoMetaResponseDTO;
  indice: number;
  chamado?: boolean;
  aoAbrir: (tracking: AcompanhamentoMetaResponseDTO) => void;
  aoRegistrarPreco: (tracking: AcompanhamentoMetaResponseDTO) => void;
  aoExcluir: (tracking: AcompanhamentoMetaResponseDTO) => void;
}

function dominioDe(url: string): string | null {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return null;
  }
}

export function CartaoMeta({ acompanhamento, indice, chamado = false, aoAbrir, aoRegistrarPreco, aoExcluir }: CartaoMetaProps) {
  const { meta: goal, analise: analysis } = acompanhamento;
  const [imageBroken, setImageBroken] = useState(false);
  const host = goal.url ? dominioDe(goal.url) : null;
  const leitura = leituraNoCartao(acompanhamento);
  const LeituraIcone = leitura.icone;
  const primeiro = goal.historico[0];
  const ultimo = goal.historico[goal.historico.length - 1];

  return (
    <li
      data-onda="peca"
      className={juntarClasses(styles.card, 'list-item-in', chamado && styles.called)}
      style={{ '--i': indice } as CSSProperties}
      data-meta-id={goal.id}
    >
      <button type="button" className={styles.open} onClick={() => aoAbrir(acompanhamento)}>
        <span className="visually-hidden">Ver histórico de preços de {goal.nome}</span>
      </button>

      <div className={styles.content}>
        <div className={styles.top}>
          <span className={styles.thumb}>
            {goal.urlImagem && !imageBroken ? (
              <img
                src={goal.urlImagem}
                alt=""
                loading="lazy"
                width={48}
                height={48}
                onError={() => setImageBroken(true)}
              />
            ) : (
              <ShoppingBag size={20} strokeWidth={1.75} aria-hidden="true" />
            )}
          </span>

          <span className={styles.identity}>
            <span className={styles.name}>{goal.nome}</span>
            <span className={styles.meta}>
              {host ?? 'Sem link'}
              <span className={styles.separator} aria-hidden="true">
                —
              </span>
              {analysis.quantidadeRegistros} {analysis.quantidadeRegistros === 1 ? 'registro' : 'registros'}
            </span>
          </span>
        </div>

        <div className={styles.figures}>
          <span className={styles.price}>
            <span className={styles.figureLabel}>{goal.situacao === 'COMPRADA' ? 'Preço pago' : 'Preço atual'}</span>
            <ValorMonetario valor={analysis.precoAtual} tamanho="lg" />
          </span>
          {analysis.quantidadeRegistros > 1 ? (
            <VariacaoPreco
              variacao={analysis.variacao}
              percentual={analysis.variacaoPercentual}
              tendencia={analysis.tendencia}
              legenda={LEGENDA_VARIACAO_TOTAL_META}
              legendaAbaixo
              separarPercentual
            />
          ) : null}
        </div>

        {analysis.quantidadeRegistros === 1 && primeiro ? (
          <HistoricoDeUmPreco registro={primeiro} aoRegistrar={() => aoRegistrarPreco(acompanhamento)} />
        ) : null}

        {analysis.quantidadeRegistros > 1 && primeiro && ultimo ? (
          <CurvaDoCartao
            className={styles.curve}
            valores={goal.historico.map((entry) => entry.preco)}
            tendencia={analysis.tendencia}
            media={analysis.precoMedio}
            nomeDoPrimeiro="Primeiro"
            contagem={`${goal.historico.length} registros`}
            inicio={formatarDataNumerica(primeiro.data)}
            fim={formatarDataNumerica(ultimo.data)}
          />
        ) : null}

        <Selo tom={leitura.tom} className={styles.reading}>
          <LeituraIcone size={14} strokeWidth={2} aria-hidden="true" />
          {leitura.texto}
        </Selo>

        <div className={styles.bottom}>
          <Selo tom={tomSituacaoMeta[goal.situacao]} ponto={goal.situacao === 'ACOMPANHANDO'}>
            {rotuloSituacaoMeta[goal.situacao]}
          </Selo>

          <span className={styles.actions}>
            <DicaAcao texto="Registrar preço">
              <button
                type="button"
                className={styles.action}
                aria-label={`Registrar um preço novo para ${goal.nome}`}
                onClick={() => aoRegistrarPreco(acompanhamento)}
              >
                <Plus size={16} strokeWidth={2} />
              </button>
            </DicaAcao>

            {goal.url ? (
              <DicaAcao texto="Abrir o site">
                <a
                  className={styles.action}
                  href={goal.url}
                  target="_blank"
                  rel="noreferrer noopener"
                  aria-label={`Abrir a página de ${goal.nome} em uma nova aba`}
                >
                  <ExternalLink size={16} strokeWidth={2} />
                </a>
              </DicaAcao>
            ) : null}

            <DicaAcao texto="Excluir">
              <button
                type="button"
                className={`${styles.action} ${styles.delete}`}
                aria-label={`Excluir ${goal.nome}`}
                onClick={() => aoExcluir(acompanhamento)}
              >
                <Trash2 size={16} strokeWidth={2} />
              </button>
            </DicaAcao>
          </span>
        </div>
      </div>
    </li>
  );
}

function textoDoTempoSemRegistro(data: string): string {
  const dias = diasEntre(data, hojeISO());
  if (dias <= 0) return 'Registrado hoje';
  return dias === 1 ? 'Há 1 dia sem registro' : `Há ${dias} dias sem registro`;
}

function HistoricoDeUmPreco({ registro, aoRegistrar }: { registro: MetaPrecoResponseDTO; aoRegistrar: () => void }) {
  return (
    <div className={styles.history}>
      <span className={styles.historyTitle}>
        <History size={14} strokeWidth={2} aria-hidden="true" />
        Histórico de preços
      </span>
      <ol className={styles.historyList}>
        <li>
          <span className={styles.historyDot} aria-hidden="true" />
          <span className={`${styles.historyDate} tabular`}>{formatarDataNumerica(registro.data)}</span>
          <ValorMonetario valor={registro.preco} tamanho="sm" tom="muted" />
        </li>
        <li className={styles.historyNext}>
          <span className={styles.historyDot} aria-hidden="true" />
          <span className={styles.historyDate}>Próximo registro</span>
          <span aria-hidden="true">—</span>
        </li>
      </ol>
      <div className={styles.historyFoot}>
        <span>{textoDoTempoSemRegistro(registro.data)}</span>
        <Botao className={styles.historyButton} variante="secondary" tamanho="sm" icone={Plus} onClick={aoRegistrar}>
          Registrar preço
        </Botao>
      </div>
    </div>
  );
}
