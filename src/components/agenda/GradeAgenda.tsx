import { useRef, useState } from 'react';
import type { CSSProperties, KeyboardEvent } from 'react';
import { ValorMonetario } from '@/components/comum';
import { DIAS_DA_SEMANA } from '@/constants/agenda/agenda';
import type { AgendaResponseDTO, DiaAgendaResponseDTO } from '@/types';
import { deDataISO, paraDataISO, somarDias } from '@/utils/data';
import { juntarClasses } from '@/utils/juntarClasses';
import { contagemDeMovimentos, descricaoDoDia, nomeCurto, numeroDoDia, rotuloDoDestaque, semanasDoMes } from './leitura';
import styles from './GradeAgenda.module.css';

interface GradeAgendaProps {
  agenda: AgendaResponseDTO;
  destaque: string;
  aoAbrirDia: (data: string) => void;
}

interface CelulaProps {
  dia: DiaAgendaResponseDTO;
  hoje: string;
  destaque: string | null;
  situacao: AgendaResponseDTO['menorSaldo']['situacao'];
  focavel: boolean;
  aoFocar: () => void;
  aoAbrir: () => void;
}

const NOMES_NA_CELULA = 2;

const deslocamentos: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };

function nomesNaCelula(dia: DiaAgendaResponseDTO) {
  return dia.eventos.length > NOMES_NA_CELULA ? dia.eventos.slice(0, NOMES_NA_CELULA - 1) : dia.eventos;
}

function CelulaDoDia({ dia, hoje, destaque, situacao, focavel, aoFocar, aoAbrir }: CelulaProps) {
  const nomes = nomesNaCelula(dia);
  const restantes = dia.eventos.length - nomes.length;
  const ehHoje = dia.data === hoje;
  const unico = dia.eventos.length === 1 ? dia.eventos[0] : undefined;

  return (
    <button
      type="button"
      className={juntarClasses(
        styles.day,
        dia.data < hoje && styles.past,
        ehHoje && styles.today,
        dia.eventos.length === 0 && styles.quiet,
        dia.saldoFinal < 0 && styles.negative,
      )}
      data-dia={dia.data}
      data-destaque={destaque ? situacao : undefined}
      tabIndex={focavel ? 0 : -1}
      aria-label={descricaoDoDia(dia, destaque)}
      aria-current={ehHoje ? 'date' : undefined}
      onFocus={aoFocar}
      onClick={aoAbrir}
    >
      <span className={styles.top}>
        <span className={juntarClasses('tabular', styles.numeral)}>{numeroDoDia(dia.data)}</span>
        {ehHoje ? <span className={styles.todayTag}>Hoje</span> : null}
        <ValorMonetario className={styles.balance} valor={dia.saldoFinal} />
      </span>

      {dia.eventos.length > 0 ? (
        <span className={styles.events}>
          {nomes.map((evento, indice) => (
            <span key={indice} className={juntarClasses(styles.event, evento.valor > 0 && styles.income)}>
              {evento.valor > 0 ? '+ ' : ''}
              {nomeCurto(evento)}
            </span>
          ))}
          {restantes > 0 ? <span className={styles.event}>Mais {restantes}</span> : null}
        </span>
      ) : null}

      {dia.eventos.length > 0 ? (
        <span className={juntarClasses(styles.summary, unico && unico.valor > 0 && styles.income)}>
          {unico && unico.valor > 0 ? '+ ' : ''}
          {unico ? nomeCurto(unico) : contagemDeMovimentos(dia.eventos.length)}
        </span>
      ) : null}
    </button>
  );
}

function destinoDaTecla(tecla: string, data: string): string | null {
  const atual = deDataISO(data);
  const deslocamento = deslocamentos[tecla];
  if (deslocamento !== undefined) return paraDataISO(somarDias(atual, deslocamento));
  if (tecla === 'Home') return paraDataISO(somarDias(atual, -atual.getDay()));
  if (tecla === 'End') return paraDataISO(somarDias(atual, 6 - atual.getDay()));
  return null;
}

export function GradeAgenda({ agenda, destaque, aoAbrirDia }: GradeAgendaProps) {
  const gridRef = useRef<HTMLDivElement>(null);
  const [focado, setFocado] = useState<string | null>(null);
  const semanas = semanasDoMes(agenda.dias);
  const noMes = (data: string | null) => agenda.dias.some((dia) => dia.data === data);
  const focavel = focado && noMes(focado) ? focado : noMes(agenda.hoje) ? agenda.hoje : destaque;

  const handleKeyDown = (event: KeyboardEvent) => {
    const destino = destinoDaTecla(event.key, focavel);
    if (!destino) return;
    event.preventDefault();
    gridRef.current?.querySelector<HTMLElement>(`[data-dia="${destino}"]`)?.focus();
  };

  return (
    <div ref={gridRef} className={styles.calendar} role="grid" aria-label="Dias do mês" onKeyDown={handleKeyDown}>
      <div className={styles.weekdays} role="row">
        {DIAS_DA_SEMANA.map((nome) => (
          <span key={nome} role="columnheader">
            {nome}
          </span>
        ))}
      </div>

      <div key={agenda.mes} className={styles.weeks} role="rowgroup">
        {semanas.map((semana, indice) => (
          <div key={indice} className={styles.week} role="row">
            {semana.map(({ data, dia }) => (
              <div
                key={data}
                className={styles.cell}
                role="gridcell"
                style={{ '--ordem': dia ? numeroDoDia(data) - 1 : 0 } as CSSProperties}
              >
                {dia ? (
                  <CelulaDoDia
                    dia={dia}
                    hoje={agenda.hoje}
                    destaque={dia.data === destaque ? rotuloDoDestaque(agenda.menorSaldo.situacao) : null}
                    situacao={agenda.menorSaldo.situacao}
                    focavel={dia.data === focavel}
                    aoFocar={() => setFocado(dia.data)}
                    aoAbrir={() => aoAbrirDia(dia.data)}
                  />
                ) : null}
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
