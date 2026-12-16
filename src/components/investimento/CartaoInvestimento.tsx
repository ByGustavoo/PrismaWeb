import { Plus, Trash2 } from 'lucide-react';
import { PercentualComSinal, ValorMonetario } from '@/components/comum';
import { BarraProgresso, Selo } from '@/components/ui';
import { ehAcaoPorQuantidade, iconeClasseAtivo, nomeDoInvestimento, rotuloClasseAtivo, rotuloQuantidadeAcoes } from '@/constants/investimento/investimento';
import type { PosicaoResponseDTO } from '@/types';
import { formatarDataNumerica, formatarMesCurto } from '@/utils/formatacao';
import { corDaClasse, tomRendimento } from './aparencia';
import styles from './CartaoInvestimento.module.css';

interface CartaoInvestimentoProps {
  posicao: PosicaoResponseDTO;
  aoAbrir: (position: PosicaoResponseDTO) => void;
  aoAdicionarAporte: (position: PosicaoResponseDTO) => void;
  aoExcluir: (position: PosicaoResponseDTO) => void;
}

export function CartaoInvestimento({ posicao, aoAbrir, aoAdicionarAporte, aoExcluir }: CartaoInvestimentoProps) {
  const { investimento: investment, rendimento: profit, rentabilidade: profitability, participacao: share } = posicao;
  const Icon = iconeClasseAtivo[investment.classeAtivo];
  const name = nomeDoInvestimento(investment);
  const stock = ehAcaoPorQuantidade(investment) ? investment : null;

  return (
    <li data-onda="peca" className={styles.card}>
      <button type="button" className={styles.open} onClick={() => aoAbrir(posicao)}>
        <span className="visually-hidden">Ver histórico de {name}</span>
      </button>

      <div className={styles.content}>
        <div className={styles.top}>
          <span
            className={styles.iconBox}
            style={{ color: corDaClasse(investment.classeAtivo) }}
            aria-hidden="true"
          >
            <Icon size={18} strokeWidth={1.75} />
          </span>

          <span className={styles.identity}>
            <span className={styles.name}>{name}</span>
            <span className={styles.meta}>
              {rotuloClasseAtivo[investment.classeAtivo]}
              <span className={styles.separator} aria-hidden="true">
                —
              </span>
              {investment.instituicao}
            </span>
          </span>

          {investment.reservaEmergencia ? (
            <Selo tom="accent" className={styles.reserve}>
              Reserva
            </Selo>
          ) : null}

          <button
            type="button"
            className={styles.delete}
            aria-label={`Excluir ${name}`}
            onClick={() => aoExcluir(posicao)}
          >
            <Trash2 size={16} strokeWidth={2} />
          </button>
        </div>

        <div className={styles.figures}>
          <span className={styles.value}>
            <span className={styles.figureLabel}>Valor atual</span>
            <ValorMonetario valor={investment.valorAtual} tamanho="lg" />
          </span>

          <span className={styles.profit}>
            <span className={styles.figureLabel}>Resultado</span>
            <span className={styles.profitRow}>
              <ValorMonetario valor={profit} tom={tomRendimento(profit)} sinal="auto" />
              <PercentualComSinal valor={profitability * 100} className={styles.percent} />
            </span>
          </span>
        </div>

        <div className={styles.share}>
          <BarraProgresso
            valor={share}
            rotulo={`Participação de ${name} na carteira`}
            className={styles.shareBar}
          />
          <span className={styles.shareLabel}>
            <span className="tabular">{Math.round(share * 100)}%</span> da carteira — Aportado{' '}
            <ValorMonetario className={styles.inline} valor={investment.aportado} tamanho="sm" tom="muted" />
          </span>
        </div>

        <div className={styles.footer}>
          {stock ? (
            <p className={styles.since}>
              <span className="tabular">{rotuloQuantidadeAcoes(stock.quantidade)}</span>
              <span className={styles.separator} aria-hidden="true">
                —
              </span>
              Preço médio{' '}
              {stock.precoMedio !== undefined ? (
                <ValorMonetario className={styles.inline} valor={stock.precoMedio} tamanho="sm" tom="muted" />
              ) : (
                '—'
              )}
            </p>
          ) : (
            <p className={styles.since}>
              Desde {formatarMesCurto(investment.dataInicio.slice(0, 7))}
              <span className={styles.separator} aria-hidden="true">
                —
              </span>
              Saldo de {formatarDataNumerica(investment.dataAtualizacao).slice(0, 5)}
            </p>
          )}
          <button type="button" className={styles.contribute} onClick={() => aoAdicionarAporte(posicao)}>
            <Plus size={14} strokeWidth={2.25} aria-hidden="true" />
            {stock ? 'Comprar' : 'Aporte'}
            <span className="visually-hidden"> {stock ? 'mais' : 'em'} {name}</span>
          </button>
        </div>
      </div>
    </li>
  );
}
