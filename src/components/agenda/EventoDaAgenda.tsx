import { ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ValorMonetario } from '@/components/comum';
import { useTelas } from '@/providers/ProvedorTelas';
import type { EventoAgendaResponseDTO } from '@/types';
import { juntarClasses } from '@/utils/juntarClasses';
import { iconeDoEvento } from './aparencia';
import { detalheDoEvento } from './leitura';
import styles from './EventoDaAgenda.module.css';

interface EventoDaAgendaProps {
  evento: EventoAgendaResponseDTO;
  detalhe?: string;
  comLink?: boolean;
}

function ConteudoDoEvento({ evento, detalhe }: { evento: EventoAgendaResponseDTO; detalhe: string }) {
  const Icone = iconeDoEvento(evento);
  const atrasado = evento.situacao === 'ATRASADO';

  return (
    <>
      <span
        className={juntarClasses(styles.icon, evento.valor > 0 && styles.income, atrasado && styles.late)}
        aria-hidden="true"
      >
        <Icone size={16} strokeWidth={1.75} />
      </span>
      <span className={styles.text}>
        <span className={styles.name}>{evento.descricao}</span>
        <span className={juntarClasses(styles.detail, atrasado && styles.lateText)}>{detalhe}</span>
      </span>
      <ValorMonetario className={styles.value} valor={evento.valor} sinal="auto" tom={evento.valor > 0 ? 'positive' : 'default'} />
    </>
  );
}

export function EventoDaAgenda({ evento, detalhe = detalheDoEvento(evento), comLink = false }: EventoDaAgendaProps) {
  const { estaOculto } = useTelas();

  if (!comLink || estaOculto(evento.rota)) {
    return (
      <li className={styles.item}>
        <ConteudoDoEvento evento={evento} detalhe={detalhe} />
      </li>
    );
  }

  return (
    <li>
      <Link className={juntarClasses(styles.item, styles.link)} to={evento.rota}>
        <ConteudoDoEvento evento={evento} detalhe={detalhe} />
        <ChevronRight className={styles.chevron} size={16} strokeWidth={1.75} aria-hidden="true" />
      </Link>
    </li>
  );
}
