import type { CSSProperties } from 'react';
import { Info } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ValorMonetario } from '@/components/comum';
import { Botao, Painel, Selo } from '@/components/ui';
import { useTelas } from '@/providers/ProvedorTelas';
import { caminhos } from '@/routes/caminhos';
import type { AgendaResponseDTO, DiaAgendaResponseDTO } from '@/types';
import { formatarDiaDaSemana } from '@/utils/formatacao';
import { juntarClasses } from '@/utils/juntarClasses';
import { tomDaSituacao } from './aparencia';
import { EventoDaAgenda } from './EventoDaAgenda';
import {
  momentoDoMes,
  movimentosSeguintes,
  nomeDoDia,
  numeroDoDia,
  outrosDiasComPouco,
  quandoCai,
  rotuloDoDestaque,
  situacaoCurta,
} from './leitura';
import styles from './PainelDestaque.module.css';

interface PainelDestaqueProps {
  agenda: AgendaResponseDTO;
  dia: DiaAgendaResponseDTO;
  aoAbrirDia: (data: string) => void;
  className?: string | undefined;
}

const EVENTOS_NO_PAINEL = 3;
const ITENS_NOS_BLOCOS = 7;
const SEGUINTES_SEM_SOBRA = 2;
const FAIXAS_SEM_SOBRA = 3;

function pesoDoBloco(quantidade: number, semSobra: number): CSSProperties {
  return { '--peso': quantidade > semSobra ? 1000 : 1 } as CSSProperties;
}

function Seguintes({ agenda, destaque }: { agenda: AgendaResponseDTO; destaque: string }) {
  const seguintes = movimentosSeguintes(agenda, destaque).slice(0, ITENS_NOS_BLOCOS);
  if (seguintes.length === 0) return null;

  return (
    <section className={juntarClasses(styles.block, styles.nextBlock)} style={pesoDoBloco(seguintes.length, SEGUINTES_SEM_SOBRA)}>
      <h4 className={styles.blockTitle}>Depois disso</h4>
      <ul className={styles.next}>
        {seguintes.map(({ data, evento }, indice) => (
          <EventoDaAgenda
            key={indice}
            evento={evento}
            detalhe={`${formatarDiaDaSemana(data)}, ${numeroDoDia(data)} — ${situacaoCurta(evento)}`}
          />
        ))}
      </ul>
    </section>
  );
}

function OutrosDias({ agenda, destaque }: { agenda: AgendaResponseDTO; destaque: string }) {
  const faixas = outrosDiasComPouco(agenda, destaque).slice(0, ITENS_NOS_BLOCOS);
  if (faixas.length === 0) return null;

  return (
    <section className={juntarClasses(styles.block, styles.rangesBlock)} style={pesoDoBloco(faixas.length, FAIXAS_SEM_SOBRA)}>
      <h4 className={styles.blockTitle}>
        {agenda.menorSaldo.situacao === 'TRANQUILO' ? 'Outros dias de menor saldo' : 'Outros dias com pouco dinheiro'}
      </h4>
      <ul className={styles.ranges}>
        {faixas.map((faixa) => (
          <li key={faixa.rotulo} className={styles.range}>
            <span className={styles.rangeName}>{faixa.rotulo}</span>
            <span className={styles.track} aria-hidden="true">
              <span className={styles.fill} style={{ '--proporcao': faixa.proporcao } as CSSProperties} />
            </span>
            <ValorMonetario className={styles.rangeValue} valor={faixa.saldo} tom={faixa.saldo < 0 ? 'negative' : 'default'} />
          </li>
        ))}
      </ul>
    </section>
  );
}

function Observacao({ agenda }: { agenda: AgendaResponseDTO }) {
  const { estaOculto } = useTelas();
  if (momentoDoMes(agenda) === 'passado') return null;

  if (!agenda.temReceitaRecorrente) {
    return (
      <p className={styles.note}>
        <Info size={14} strokeWidth={1.75} aria-hidden="true" />
        <span>
          Cadastre seu salário em{' '}
          {estaOculto(caminhos.recorrentes) ? (
            'Recorrentes'
          ) : (
            <Link className={styles.noteLink} to={caminhos.recorrentes}>
              Recorrentes
            </Link>
          )}{' '}
          para a agenda contar com ele nos próximos meses.
        </span>
      </p>
    );
  }

  if (agenda.gastoVariavelMedio <= 0) return null;

  return (
    <p className={styles.note}>
      <Info size={14} strokeWidth={1.75} aria-hidden="true" />
      <span>
        O gasto do dia a dia fica de fora, porque não tem data certa. Costuma ser de{' '}
        <ValorMonetario className={styles.noteValue} valor={agenda.gastoVariavelMedio} tom="muted" /> por mês.
      </span>
    </p>
  );
}

export function PainelDestaque({ agenda, dia, aoAbrirDia, className }: PainelDestaqueProps) {
  const { situacao } = agenda.menorSaldo;
  const passou = dia.data < agenda.hoje;
  const mostrados = dia.eventos.length > EVENTOS_NO_PAINEL ? dia.eventos.slice(0, EVENTOS_NO_PAINEL - 1) : dia.eventos;
  const restantes = dia.eventos.length - mostrados.length;

  return (
    <Painel className={juntarClasses(styles.panel, className)}>
      <section className={styles.day} data-situacao={situacao} aria-label={nomeDoDia(dia.data)}>
        <header className={styles.header}>
          <div>
            <h3 className={styles.title}>{nomeDoDia(dia.data)}</h3>
            <p className={styles.when}>{quandoCai(dia.data, agenda.hoje)}</p>
          </div>
          <Selo tom={tomDaSituacao[situacao]}>{rotuloDoDestaque(situacao)}</Selo>
        </header>

        <p className={styles.line}>
          <span>{passou ? 'Começou o dia com' : 'Começa o dia com'}</span>
          <ValorMonetario className={styles.lineValue} valor={dia.saldoInicial} />
        </p>

        {dia.eventos.length > 0 ? (
          <ul className={styles.events}>
            {mostrados.map((evento, indice) => (
              <EventoDaAgenda key={indice} evento={evento} />
            ))}
          </ul>
        ) : (
          <p className={styles.empty}>Nada marcado para este dia</p>
        )}
        {restantes > 0 ? (
          <Botao className={styles.more} variante="ghost" tamanho="sm" onClick={() => aoAbrirDia(dia.data)}>
            Ver mais {restantes}
          </Botao>
        ) : null}

        <p className={juntarClasses(styles.line, styles.lastLine)}>
          <span>{passou ? 'Terminou o dia com' : 'Termina o dia com'}</span>
          <ValorMonetario className={styles.result} valor={dia.saldoFinal} animar contarAoAparecer />
        </p>
      </section>

      <div className={styles.blocks}>
        <Seguintes agenda={agenda} destaque={dia.data} />
        <OutrosDias agenda={agenda} destaque={dia.data} />
      </div>

      <Observacao agenda={agenda} />
    </Painel>
  );
}
