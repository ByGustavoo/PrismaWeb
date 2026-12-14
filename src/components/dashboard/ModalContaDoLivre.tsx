import type { ReactNode } from 'react';
import { CreditCard, TrendingUp } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { ValorMonetario } from '@/components/comum';
import { Modal } from '@/components/ui';
import type { LivreParaGastarResponseDTO } from '@/types';
import { resumoDaConta } from './contaDoLivre';
import styles from './ModalContaDoLivre.module.css';

interface ModalContaDoLivreProps {
  aberto: boolean;
  aoFechar: () => void;
  livre: LivreParaGastarResponseDTO;
}

export function ModalContaDoLivre({ aberto, aoFechar, livre }: ModalContaDoLivreProps) {
  const faltando = livre.valor < 0;

  return (
    <Modal aberto={aberto} aoFechar={aoFechar} titulo="Como esta conta é feita" descricao={resumoDaConta(livre)}>
      <dl className={styles.account}>
        <LinhaDaConta rotulo="Saldo de hoje" explicacao="O que você tem nas contas que somam no saldo total">
          <ValorMonetario valor={livre.saldoAtual} tom={livre.saldoAtual < 0 ? 'negative' : 'default'} />
        </LinhaDaConta>
        <LinhaDaConta rotulo="A receber" explicacao="Receitas que ainda vão cair neste mês">
          <ValorMonetario valor={livre.receitas} sinal="plus" />
        </LinhaDaConta>
        <LinhaDaConta rotulo="Comprometido" explicacao="Faturas que vencem, recorrentes, agendados e aportes">
          <ValorMonetario valor={livre.comprometido} sinal="minus" />
        </LinhaDaConta>
        <div className={styles.total} data-tom={faltando ? 'negativo' : livre.valor > 0 ? 'positivo' : 'neutro'}>
          <dt>{faltando ? 'Falta para fechar o mês' : 'Livre para gastar'}</dt>
          <dd>
            <ValorMonetario
              valor={Math.abs(livre.valor)}
              tom={faltando ? 'negative' : livre.valor > 0 ? 'positive' : 'default'}
              className={styles.totalValue}
            />
          </dd>
        </div>
      </dl>

      <ul className={styles.notes}>
        <Observacao icone={CreditCard} titulo="Compra no crédito">
          Só diminui este valor no mês em que a fatura vence.
        </Observacao>
        <Observacao icone={TrendingUp} titulo="Previsão financeira">
          Mostra outro número porque também conta o que você costuma gastar.
        </Observacao>
      </ul>
    </Modal>
  );
}

interface LinhaDaContaProps {
  rotulo: string;
  explicacao: string;
  children: ReactNode;
}

function LinhaDaConta({ rotulo, explicacao, children }: LinhaDaContaProps) {
  return (
    <div className={styles.row}>
      <dt>
        {rotulo}
        <span className={styles.detail}>{explicacao}</span>
      </dt>
      <dd>{children}</dd>
    </div>
  );
}

interface ObservacaoProps {
  icone: LucideIcon;
  titulo: string;
  children: ReactNode;
}

function Observacao({ icone: Icone, titulo, children }: ObservacaoProps) {
  return (
    <li className={styles.note}>
      <span className={styles.icon} aria-hidden="true">
        <Icone size={16} strokeWidth={2} />
      </span>
      <div>
        <strong>{titulo}</strong>
        <p>{children}</p>
      </div>
    </li>
  );
}
