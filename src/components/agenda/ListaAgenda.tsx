import { useState } from 'react';
import type { CSSProperties } from 'react';
import { History } from 'lucide-react';
import { ValorMonetario } from '@/components/comum';
import { Botao } from '@/components/ui';
import type { AgendaResponseDTO, DiaAgendaResponseDTO } from '@/types';
import { formatarDiaDaSemana } from '@/utils/formatacao';
import { juntarClasses } from '@/utils/juntarClasses';
import { descricaoDoDia, momentoDoMes, nomeCurto, numeroDoDia, rotuloDoDestaque } from './leitura';
import styles from './ListaAgenda.module.css';

interface ListaAgendaProps {
  agenda: AgendaResponseDTO;
  destaque: string;
  aoAbrirDia: (data: string) => void;
}

const NOMES_NA_LINHA = 3;

function LinhaDoDia({ dia, agenda, destaque, indice, aoAbrir }: { dia: DiaAgendaResponseDTO; agenda: AgendaResponseDTO; destaque: boolean; indice: number; aoAbrir: () => void }) {
  const ehHoje = dia.data === agenda.hoje;
  const nomes = dia.eventos.length > NOMES_NA_LINHA ? dia.eventos.slice(0, NOMES_NA_LINHA - 1) : dia.eventos;
  const { situacao } = agenda.menorSaldo;

  return (
    <li className="list-item-in" style={{ '--i': Math.min(indice, 8) } as CSSProperties}>
      <button
        type="button"
        className={juntarClasses(styles.day, dia.data < agenda.hoje && styles.past)}
        data-destaque={destaque ? situacao : undefined}
        aria-label={descricaoDoDia(dia, destaque ? rotuloDoDestaque(situacao) : null)}
        onClick={aoAbrir}
      >
        <span className={styles.date}>
          <span className={juntarClasses('tabular', styles.numeral)}>{numeroDoDia(dia.data)}</span>
          <span className={styles.weekday}>{ehHoje ? 'Hoje' : formatarDiaDaSemana(dia.data).slice(0, 3)}</span>
        </span>

        <span className={styles.events}>
          {nomes.map((evento, posicao) => (
            <span key={posicao} className={styles.event}>
              <span className={styles.name}>{nomeCurto(evento)}</span>
              <ValorMonetario tamanho="sm" valor={evento.valor} sinal="auto" tom={evento.valor > 0 ? 'positive' : 'default'} />
            </span>
          ))}
          {dia.eventos.length > nomes.length ? <span className={styles.more}>Mais {dia.eventos.length - nomes.length}</span> : null}
          {dia.eventos.length === 0 ? <span className={styles.more}>Nada marcado</span> : null}
          <span className={styles.balance}>
            <span>{destaque ? rotuloDoDestaque(situacao) : 'Saldo do dia'}</span>
            <ValorMonetario className={styles.balanceValue} valor={dia.saldoFinal} tom={dia.saldoFinal < 0 ? 'negative' : 'default'} />
          </span>
        </span>
      </button>
    </li>
  );
}

export function ListaAgenda({ agenda, destaque, aoAbrirDia }: ListaAgendaProps) {
  const [mostrarPassados, setMostrarPassados] = useState(false);
  const comAlgo = agenda.dias.filter((dia) => dia.eventos.length > 0 || dia.data === destaque);
  const passados = momentoDoMes(agenda) === 'atual' ? comAlgo.filter((dia) => dia.data < agenda.hoje) : [];
  const dias = mostrarPassados ? comAlgo : comAlgo.filter((dia) => !passados.includes(dia));

  return (
    <>
      {passados.length > 0 ? (
        <Botao className={styles.toggle} variante="secondary" tamanho="sm" icone={History} aria-expanded={mostrarPassados} onClick={() => setMostrarPassados((atual) => !atual)}>
          {mostrarPassados ? 'Esconder os dias que já passaram' : 'Mostrar os dias que já passaram'}
        </Botao>
      ) : null}

      <ul className={styles.list}>
        {dias.map((dia, indice) => (
          <LinhaDoDia key={dia.data} dia={dia} agenda={agenda} destaque={dia.data === destaque} indice={indice} aoAbrir={() => aoAbrirDia(dia.data)} />
        ))}
      </ul>
    </>
  );
}
