import type { ReactNode } from 'react';
import { CreditCard, PiggyBank, SlidersHorizontal, TrendingUp } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { ValorMonetario } from '@/components/comum';
import { Modal } from '@/components/ui';
import type { LivreParaGastarResponseDTO } from '@/types';
import { regraPorExtenso, resumoDaConta, rotuloDoLimite, seguePeloLimite } from './contaDoLivre';
import styles from './ModalContaDoLivre.module.css';

interface ModalContaDoLivreProps {
  aberto: boolean;
  aoFechar: () => void;
  livre: LivreParaGastarResponseDTO;
}

export function ModalContaDoLivre({ aberto, aoFechar, livre }: ModalContaDoLivreProps) {
  return (
    <Modal aberto={aberto} aoFechar={aoFechar} titulo="Como esta conta é feita" descricao={resumoDaConta(livre)}>
      {seguePeloLimite(livre) ? <ContaPeloLimite livre={livre} /> : <ContaPeloSaldo livre={livre} />}
    </Modal>
  );
}

function ContaPeloLimite({ livre }: { livre: LivreParaGastarResponseDTO }) {
  return (
    <>
      <dl className={styles.account}>
        <LinhaDaConta rotulo={rotuloDoLimite(livre)} explicacao={regraPorExtenso(livre)}>
          <ValorMonetario valor={livre.limite ?? 0} />
        </LinhaDaConta>
        <LinhaDaConta rotulo="Já gastou" explicacao="Despesas feitas neste mês">
          <ValorMonetario valor={livre.gastoFeito} sinal="minus" />
        </LinhaDaConta>
        <LinhaDaConta rotulo="Ainda vai sair" explicacao="Despesas agendadas, pendentes e recorrentes deste mês">
          <ValorMonetario valor={livre.gastoPrevisto} sinal="minus" />
        </LinhaDaConta>
        <TotalDaConta livre={livre} rotuloNegativo="Passou do limite" />
      </dl>

      <ul className={styles.notes}>
        <Observacao icone={PiggyBank} titulo="Dinheiro guardado">
          Fica fora desta conta, e o que vai para investimentos não conta como gasto.
        </Observacao>
        <Observacao icone={CreditCard} titulo="Compra no crédito">
          Conta no dia da compra. A parcelada conta uma parcela por mês.
        </Observacao>
      </ul>
    </>
  );
}

function ContaPeloSaldo({ livre }: { livre: LivreParaGastarResponseDTO }) {
  return (
    <>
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
        <TotalDaConta livre={livre} rotuloNegativo="Falta para fechar o mês" />
      </dl>

      <ul className={styles.notes}>
        <Observacao icone={SlidersHorizontal} titulo="Limite de gastos">
          {livre.limite === undefined
            ? 'Está desligado, então a conta usa todo o seu saldo. Ligue em Configurações.'
            : 'O seu saldo é menor que o limite, então vale o dinheiro que você tem.'}
        </Observacao>
        <Observacao icone={CreditCard} titulo="Compra no crédito">
          Só diminui este valor no mês em que a fatura vence.
        </Observacao>
        <Observacao icone={TrendingUp} titulo="Previsão financeira">
          Mostra outro número porque também conta o que você costuma gastar.
        </Observacao>
      </ul>
    </>
  );
}

function TotalDaConta({ livre, rotuloNegativo }: { livre: LivreParaGastarResponseDTO; rotuloNegativo: string }) {
  const faltando = livre.valor < 0;

  return (
    <div className={styles.total} data-tom={faltando ? 'negativo' : livre.valor > 0 ? 'positivo' : 'neutro'}>
      <dt>{faltando ? rotuloNegativo : 'Livre para gastar'}</dt>
      <dd>
        <ValorMonetario
          valor={Math.abs(livre.valor)}
          tom={faltando ? 'negative' : livre.valor > 0 ? 'positive' : 'default'}
          className={styles.totalValue}
        />
      </dd>
    </div>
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
