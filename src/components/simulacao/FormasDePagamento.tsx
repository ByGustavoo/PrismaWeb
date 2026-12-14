import { useState } from 'react';
import type { AnimationEvent, CSSProperties, ReactNode } from 'react';
import { CircleAlert, CircleCheck, CircleX, CreditCard, Wallet } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { tomLimite } from '@/components/cartao/aparencia';
import { ValorMonetario } from '@/components/comum';
import { BarraProgresso, Botao, Painel } from '@/components/ui';
import type { TomProgresso } from '@/components/ui';
import type { FormaCompra, OpcaoCompraResponseDTO, SimulacaoResponseDTO, VereditoCompra } from '@/types';
import { capitalizar, formatarRotuloPeriodo } from '@/utils/formatacao';
import { juntarClasses } from '@/utils/juntarClasses';
import { nomeDaForma, nomeDoMes, rotuloVeredito, semPreco, tomVeredito } from './resposta';
import styles from './FormasDePagamento.module.css';

interface FormasDePagamentoProps {
  simulacao: SimulacaoResponseDTO;
  nomeCartao: string | undefined;
  aoCadastrar: (opcao: OpcaoCompraResponseDTO) => void;
  aoDestacar: (forma: FormaCompra | null) => void;
}

interface LinhaDaFormaProps {
  opcao: OpcaoCompraResponseDTO;
  saldoAtual: number;
  nomeCartao: string | undefined;
  recomendada: boolean;
  ordem: number;
  movimento?: 'abrindo' | 'fechando' | undefined;
  aoTerminarMovimento?: () => void;
  aoCadastrar: () => void;
  aoDestacar: (forma: FormaCompra | null) => void;
}

const iconeDaForma: Record<FormaCompra, LucideIcon> = { A_VISTA: Wallet, PARCELADO: CreditCard };
const corDaForma: Record<FormaCompra, string> = { A_VISTA: 'var(--chart-1)', PARCELADO: 'var(--chart-7)' };
const iconeDoVeredito: Record<VereditoCompra, LucideIcon> = { CABE: CircleCheck, APERTADO: CircleAlert, NAO_CABE: CircleX };

function NomeDaForma({ opcao }: { opcao: OpcaoCompraResponseDTO }) {
  if (semPreco(opcao) || opcao.valorParcela === undefined) return <>{capitalizar(nomeDaForma(opcao))}</>;

  return (
    <>
      <span className="tabular">{opcao.parcelas}x</span> de <ValorMonetario className={styles.inherit} valor={opcao.valorParcela} />
    </>
  );
}

function QuandoSai({ opcao, nomeCartao }: { opcao: OpcaoCompraResponseDTO; nomeCartao: string | undefined }) {
  if (opcao.forma === 'A_VISTA') {
    if (semPreco(opcao)) return <>O dinheiro sai da conta hoje</>;
    return (
      <>
        <ValorMonetario className={styles.inherit} valor={opcao.valorTotal} /> saem da conta hoje
      </>
    );
  }

  const inicio = opcao.primeiroPagamento.slice(0, 7);
  const fim = opcao.ultimoPagamento.slice(0, 7);
  const periodo = inicio === fim ? `Em ${nomeDoMes(inicio)}` : `De ${formatarRotuloPeriodo(inicio, fim)}`;
  return (
    <>
      {periodo}
      {nomeCartao ? `, no ${nomeCartao}` : ''}
    </>
  );
}

function Dado({ rotulo, className, children }: { rotulo: string; className?: string | undefined; children: ReactNode }) {
  return (
    <div className={className}>
      <dt className={styles.label}>{rotulo}</dt>
      <dd className={styles.datum}>{children}</dd>
    </div>
  );
}

function Estado({ opcao }: { opcao: OpcaoCompraResponseDTO }) {
  const Icone = iconeDoVeredito[opcao.veredito];

  return (
    <div className={styles.state}>
      <dt className="visually-hidden">Resposta</dt>
      <dd className={styles.stateText}>
        {semPreco(opcao) ? (
          <span key="sem-preco" className={styles.chip} data-tom="neutral">
            Sem preço
          </span>
        ) : (
          <span key={opcao.veredito} className={styles.chip} data-tom={tomVeredito[opcao.veredito]}>
            <Icone size={15} strokeWidth={2.2} aria-hidden="true" />
            {rotuloVeredito[opcao.veredito]}
          </span>
        )}
        {opcao.cabeAPartirDe ? <span className={styles.wait}>Com folga em {nomeDoMes(opcao.cabeAPartirDe)}</span> : null}
      </dd>
    </div>
  );
}

function usoDaForma(opcao: OpcaoCompraResponseDTO, saldoAtual: number): { proporcao: number; tom: TomProgresso; de: string } {
  if (opcao.limite) {
    const { comprometidoDepois, limiteCredito } = opcao.limite;
    const proporcao = limiteCredito > 0 ? comprometidoDepois / limiteCredito : 1;
    return { proporcao, tom: tomLimite(proporcao), de: 'do limite do cartão' };
  }

  const proporcao = saldoAtual > 0 ? opcao.valorTotal / saldoAtual : 1;
  return { proporcao, tom: proporcao > 1 ? 'negative' : 'accent', de: 'do saldo de hoje' };
}

function Uso({ opcao, saldoAtual }: { opcao: OpcaoCompraResponseDTO; saldoAtual: number }) {
  const { proporcao, tom, de } = usoDaForma(opcao, saldoAtual);

  return (
    <div className={styles.usage}>
      <dt className={styles.label}>
        Usa <strong className="tabular">{Math.round(proporcao * 100)}%</strong> {de}
      </dt>
      <dd className={styles.datum}>
        <BarraProgresso valor={proporcao} tom={tom} rotulo={`Quanto a compra usa ${de}`} />
      </dd>
    </div>
  );
}

function LinhaDaForma({
  opcao,
  saldoAtual,
  nomeCartao,
  recomendada,
  ordem,
  movimento,
  aoTerminarMovimento,
  aoCadastrar,
  aoDestacar,
}: LinhaDaFormaProps) {
  const Icone = iconeDaForma[opcao.forma];
  const aguardando = semPreco(opcao);
  const saldo = opcao.menorSaldo.saldo;

  const sobra = (
    <Dado key="sobra" rotulo={`${saldo < 0 ? 'Falta' : 'Sobra'} em ${nomeDoMes(opcao.menorSaldo.mes)}`}>
      <ValorMonetario
        className={aguardando ? styles.number : styles.bigNumber}
        valor={saldo}
        tom={saldo < 0 ? 'negative' : 'default'}
        animar
        contarAoAparecer
      />
    </Dado>
  );
  const maximo = (
    <Dado key="maximo" rotulo="Dá para gastar até">
      <ValorMonetario className={aguardando ? styles.bigNumber : styles.number} valor={opcao.valorMaximo} animar contarAoAparecer />
    </Dado>
  );

  return (
    <li
      className={juntarClasses(styles.slot, movimento && styles[movimento])}
      style={{ '--ordem': ordem } as CSSProperties}
      {...(movimento === 'fechando' ? { inert: '' } : {})}
      onAnimationEnd={(event: AnimationEvent<HTMLLIElement>) => {
        if (event.target === event.currentTarget) aoTerminarMovimento?.();
      }}
    >
      <div className={styles.clip}>
        <div
          className={styles.row}
          onPointerEnter={(event) => {
            if (event.pointerType === 'mouse') aoDestacar(opcao.forma);
          }}
          onPointerLeave={() => aoDestacar(null)}
        >
          <div className={styles.identity}>
            <span className={styles.icon} style={{ '--cor': corDaForma[opcao.forma] } as CSSProperties} aria-hidden="true">
              <Icone size={20} strokeWidth={1.9} />
            </span>
            <div className={styles.identityText}>
              <h3 className={styles.name}>
                <NomeDaForma opcao={opcao} />
              </h3>
              <p className={styles.when}>
                <QuandoSai opcao={opcao} nomeCartao={nomeCartao} />
              </p>
            </div>
          </div>

          <dl className={styles.data}>
            {aguardando
              ? [maximo, <Estado key="estado" opcao={opcao} />, sobra]
              : [sobra, <Estado key="estado" opcao={opcao} />, maximo]}
            <Uso opcao={opcao} saldoAtual={saldoAtual} />
          </dl>

          <Botao className={styles.action} variante={recomendada ? 'primary' : 'secondary'} disabled={aguardando} onClick={aoCadastrar}>
            Cadastrar {nomeDaForma(opcao)}
          </Botao>
        </div>
      </div>
    </li>
  );
}

interface PresencaDoParcelado {
  opcao: OpcaoCompraResponseDTO | undefined;
  movimento: 'abrindo' | 'fechando' | undefined;
  terminar: () => void;
}

function usePresencaDoParcelado(parcelado: OpcaoCompraResponseDTO | undefined): PresencaDoParcelado {
  const [guardada, setGuardada] = useState(parcelado);
  const [abrindo, setAbrindo] = useState(false);

  if (parcelado && parcelado !== guardada) {
    if (!guardada) setAbrindo(true);
    setGuardada(parcelado);
  }

  const fechando = !parcelado && guardada !== undefined;

  return {
    opcao: parcelado ?? guardada,
    movimento: fechando ? 'fechando' : abrindo ? 'abrindo' : undefined,
    terminar: () => {
      setAbrindo(false);
      if (fechando) setGuardada(undefined);
    },
  };
}

export function FormasDePagamento({ simulacao, nomeCartao, aoCadastrar, aoDestacar }: FormasDePagamentoProps) {
  const { saldoAtual, aVista, recomendacao } = simulacao;
  const parcelado = usePresencaDoParcelado(simulacao.parcelado);
  const { opcao } = parcelado;

  return (
    <Painel espacamento="none">
      <h2 className="visually-hidden">Formas de pagamento</h2>
      <ul className={styles.list}>
        <LinhaDaForma
          opcao={aVista}
          saldoAtual={saldoAtual}
          nomeCartao={undefined}
          recomendada={recomendacao === 'A_VISTA'}
          ordem={0}
          aoCadastrar={() => aoCadastrar(aVista)}
          aoDestacar={aoDestacar}
        />
        {opcao ? (
          <LinhaDaForma
            opcao={opcao}
            saldoAtual={saldoAtual}
            nomeCartao={nomeCartao}
            recomendada={recomendacao === 'PARCELADO'}
            ordem={1}
            movimento={parcelado.movimento}
            aoTerminarMovimento={parcelado.terminar}
            aoCadastrar={() => aoCadastrar(opcao)}
            aoDestacar={aoDestacar}
          />
        ) : null}
      </ul>
    </Painel>
  );
}
