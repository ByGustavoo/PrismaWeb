import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ValorMonetario } from '@/components/comum';
import { Botao, Modal, Selo } from '@/components/ui';
import { useTelas } from '@/providers/ProvedorTelas';
import type { AgendaResponseDTO, DiaAgendaResponseDTO, EventoAgendaResponseDTO } from '@/types';
import { juntarClasses } from '@/utils/juntarClasses';
import { iconeDoEvento, tomDaSituacao } from './aparencia';
import {
  contagemDeMovimentos,
  detalheDoEvento,
  nomeDoDia,
  quandoCai,
  rotuloDoDestaque,
  saldosDepoisDeCada,
  tomDoEvento,
} from './leitura';
import styles from './ModalDoDia.module.css';

interface ModalDoDiaProps {
  agenda: AgendaResponseDTO;
  data: string | null;
  destaque: string;
  aoMudarDia: (data: string) => void;
  aoFechar: () => void;
}

interface PassarDiaProps {
  rotulo: string;
  icone: typeof ChevronLeft;
  destino: string | undefined;
  aoMudarDia: (data: string) => void;
}

interface PontaDoDiaProps {
  rotulo: string;
  valor: number;
  fim?: boolean;
}

const LEGENDA = [
  { tom: 'entrada', rotulo: 'Entra' },
  { tom: 'saida', rotulo: 'Sai' },
  { tom: 'pendente', rotulo: 'Pendente' },
] as const;

function PassarDia({ rotulo, icone, destino, aoMudarDia }: PassarDiaProps) {
  return (
    <Botao
      className={styles.step}
      variante="ghost"
      tamanho="sm"
      icone={icone}
      aria-label={destino ? `${rotulo}: ${nomeDoDia(destino)}` : rotulo}
      aria-disabled={destino ? undefined : true}
      onClick={() => destino && aoMudarDia(destino)}
    />
  );
}

function PontaDoDia({ rotulo, valor, fim = false }: PontaDoDiaProps) {
  return (
    <li className={juntarClasses(styles.node, styles.edge, fim && styles.end)}>
      <span className={styles.dot} aria-hidden="true" />
      <span className={styles.edgeLabel}>{rotulo}</span>
      <ValorMonetario className={fim ? styles.result : styles.edgeValue} valor={valor} tom={valor < 0 ? 'negative' : 'default'} />
    </li>
  );
}

function ConteudoDoMovimento({ evento, saldo }: { evento: EventoAgendaResponseDTO; saldo: number }) {
  const Icone = iconeDoEvento(evento);
  const tom = tomDoEvento(evento);

  return (
    <>
      <span className={styles.icon} data-tom={tom} aria-hidden="true">
        <Icone size={16} strokeWidth={1.75} />
      </span>
      <span className={styles.text}>
        <span className={styles.name}>{evento.descricao}</span>
        <span className={styles.detail} data-tom={tom}>
          {detalheDoEvento(evento)}
        </span>
      </span>
      <span className={styles.amounts}>
        <ValorMonetario className={styles.value} valor={evento.valor} sinal="auto" tom={evento.valor > 0 ? 'positive' : 'negative'} />
        <span className={styles.after}>
          Fica <ValorMonetario className={styles.afterValue} valor={saldo} tom="muted" />
        </span>
      </span>
    </>
  );
}

function Movimento({ evento, saldo }: { evento: EventoAgendaResponseDTO; saldo: number }) {
  const { estaOculto } = useTelas();

  if (estaOculto(evento.rota)) {
    return (
      <li className={styles.node}>
        <div className={styles.row}>
          <ConteudoDoMovimento evento={evento} saldo={saldo} />
        </div>
      </li>
    );
  }

  return (
    <li className={styles.node}>
      <Link className={juntarClasses(styles.row, styles.link)} to={evento.rota}>
        <ConteudoDoMovimento evento={evento} saldo={saldo} />
        <ChevronRight className={styles.chevron} size={16} strokeWidth={1.75} aria-hidden="true" />
      </Link>
    </li>
  );
}

function LinhaDoTempo({ dia, passou }: { dia: DiaAgendaResponseDTO; passou: boolean }) {
  const saldos = saldosDepoisDeCada(dia);

  return (
    <ol className={styles.timeline}>
      <PontaDoDia rotulo={passou ? 'Começou o dia com' : 'Começa o dia com'} valor={dia.saldoInicial} />
      {dia.eventos.length > 0 ? (
        dia.eventos.map((evento, posicao) => <Movimento key={posicao} evento={evento} saldo={saldos[posicao] ?? dia.saldoFinal} />)
      ) : (
        <li className={juntarClasses(styles.node, styles.quiet)}>Nada entrou nem saiu neste dia. O saldo continua o mesmo.</li>
      )}
      <PontaDoDia rotulo={passou ? 'Terminou o dia com' : 'Termina o dia com'} valor={dia.saldoFinal} fim />
    </ol>
  );
}

export function ModalDoDia({ agenda, data, destaque, aoMudarDia, aoFechar }: ModalDoDiaProps) {
  const indice = agenda.dias.findIndex((dia) => dia.data === data);
  const dia = agenda.dias[indice];
  if (!dia) return null;

  const { situacao } = agenda.menorSaldo;

  return (
    <Modal
      aberto
      aoFechar={aoFechar}
      titulo={nomeDoDia(dia.data)}
      descricao={`${quandoCai(dia.data, agenda.hoje)} — ${contagemDeMovimentos(dia.eventos.length)}`}
      seloTitulo={dia.data === destaque ? <Selo tom={tomDaSituacao[situacao]}>{rotuloDoDestaque(situacao)}</Selo> : null}
      acoes={
        <>
          <PassarDia rotulo="Dia anterior" icone={ChevronLeft} destino={agenda.dias[indice - 1]?.data} aoMudarDia={aoMudarDia} />
          <PassarDia rotulo="Próximo dia" icone={ChevronRight} destino={agenda.dias[indice + 1]?.data} aoMudarDia={aoMudarDia} />
        </>
      }
    >
      <p className="visually-hidden" role="status">
        {nomeDoDia(dia.data)}
      </p>

      <div key={dia.data} className={styles.content}>
        <LinhaDoTempo dia={dia} passou={dia.data < agenda.hoje} />
        <p className={styles.legend} aria-hidden="true">
          {LEGENDA.map(({ tom, rotulo }) => (
            <span key={tom} className={styles.legendItem} data-tom={tom}>
              {rotulo}
            </span>
          ))}
        </p>
      </div>
    </Modal>
  );
}
