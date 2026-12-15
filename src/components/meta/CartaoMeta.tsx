import { useState } from 'react';
import type { CSSProperties } from 'react';
import { ExternalLink, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { ValorMonetario } from '@/components/comum';
import { CurvaDoCartao } from '@/components/graficos/CurvaDoCartao';
import { DicaAcao, Selo } from '@/components/ui';
import { LEGENDA_VARIACAO_TOTAL_META, rotuloSituacaoMeta, tomSituacaoMeta } from '@/constants/meta/meta';
import type { AcompanhamentoMetaResponseDTO } from '@/types';
import { formatarDiaEMesNumerico } from '@/utils/formatacao';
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
  const archived = goal.situacao !== 'ACOMPANHANDO';
  const leitura = leituraNoCartao(acompanhamento);
  const LeituraIcone = leitura.icone;
  const primeiro = goal.historico[0];
  const ultimo = goal.historico[goal.historico.length - 1];

  return (
    <li
      className={juntarClasses(styles.card, archived && styles.archived, 'list-item-in', chamado && styles.called)}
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
          ) : (
            <span className={styles.firstOnly}>Registre o preço de novo para ver a evolução</span>
          )}
        </div>

        {primeiro && ultimo ? (
          <CurvaDoCartao
            className={styles.curve}
            valores={goal.historico.map((entry) => entry.preco)}
            tendencia={analysis.tendencia}
            media={analysis.precoMedio}
            inicio={formatarDiaEMesNumerico(primeiro.data)}
            fim={formatarDiaEMesNumerico(ultimo.data)}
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
