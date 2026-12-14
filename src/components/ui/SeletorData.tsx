import { useCallback, useId, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { CSSProperties, KeyboardEvent } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react';
import { DATA_MAXIMA } from '@/constants/validacao';
import { useCliqueFora } from '@/hooks/useCliqueFora';
import { useReposicionarPopover } from '@/hooks/useReposicionarPopover';
import { juntarClasses } from '@/utils/juntarClasses';
import { somarDias, somarMeses, deDataISO, deChaveMes, paraDataISO, hojeISO } from '@/utils/data';
import { capitalizar, formatarDataCompleta, formatarRotuloMes, formatarDataNumerica } from '@/utils/formatacao';
import { MensagemCampo, RotuloCampo, idDescricaoCampo } from './PartesCampo';
import styles from './SeletorData.module.css';

interface SeletorDataProps {
  value: string;
  onChange: (value: string) => void;
  rotulo?: string;
  dica?: string;
  erro?: string;
  min?: string;
  max?: string;
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
  tamanho?: 'sm' | 'md';
  id?: string;
  className?: string;
  'aria-label'?: string;
}

interface GradeDoMesProps {
  baseId: string;
  gridId: string;
  monthId: string;
  weeks: Array<Array<string | null>>;
  value: string;
  today: string;
  cursor: string;
  isBlocked: (date: string) => boolean;
  onEscolher: (date: string) => void;
  onApontar: (date: string) => void;
}

type MovimentoDoCursor = { dias: number } | { meses: number };

const LARGURA_PAINEL = 292;
const ALTURA_PAINEL = 348;
const ESPACO_PAINEL = 8;

const DIAS_DA_SEMANA = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

const SEMANAS = 6;

const TECLAS_QUE_ABREM = ['ArrowDown', 'Enter', ' '];

function matrizDoMes(monthKey: string): Array<Array<string | null>> {
  const first = deChaveMes(monthKey);
  const offset = first.getDay();
  const total = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();

  const cells: Array<string | null> = Array.from({ length: offset }, () => null);
  for (let day = 1; day <= total; day += 1) {
    cells.push(paraDataISO(new Date(first.getFullYear(), first.getMonth(), day)));
  }
  while (cells.length < SEMANAS * 7) cells.push(null);

  return Array.from({ length: SEMANAS }, (_, row) => cells.slice(row * 7, row * 7 + 7));
}

function mesmoDiaEmOutroMes(current: string, months: number): string {
  const date = deDataISO(current);
  const target = somarMeses(date, months);
  const last = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
  return paraDataISO(new Date(target.getFullYear(), target.getMonth(), Math.min(date.getDate(), last)));
}

function posicaoDoPainel(trigger: HTMLElement): CSSProperties {
  const rect = trigger.getBoundingClientRect();
  const below = window.innerHeight - rect.bottom - ESPACO_PAINEL;
  const above = rect.top - ESPACO_PAINEL;
  const flip = below < ALTURA_PAINEL && above > below;
  const left = Math.min(Math.max(ESPACO_PAINEL, rect.left), window.innerWidth - LARGURA_PAINEL - ESPACO_PAINEL);

  return {
    left,
    width: LARGURA_PAINEL,
    ...(flip ? { bottom: window.innerHeight - rect.top + ESPACO_PAINEL } : { top: rect.bottom + ESPACO_PAINEL }),
  };
}

function movimentoDaTecla(key: string, cursor: string): MovimentoDoCursor | null {
  switch (key) {
    case 'ArrowLeft':
      return { dias: -1 };
    case 'ArrowRight':
      return { dias: 1 };
    case 'ArrowUp':
      return { dias: -7 };
    case 'ArrowDown':
      return { dias: 7 };
    case 'Home':
      return { dias: -deDataISO(cursor).getDay() };
    case 'End':
      return { dias: 6 - deDataISO(cursor).getDay() };
    case 'PageUp':
      return { meses: -1 };
    case 'PageDown':
      return { meses: 1 };
    default:
      return null;
  }
}

function CabecalhoCalendario({
  monthId,
  viewMonth,
  onMudarMes,
}: {
  monthId: string;
  viewMonth: string;
  onMudarMes: (months: number) => void;
}) {
  return (
    <header className={styles.head}>
      <button type="button" className={styles.nav} aria-label="Mês anterior" onClick={() => onMudarMes(-1)}>
        <ChevronLeft size={16} strokeWidth={2} aria-hidden="true" />
      </button>

      <span className={styles.month} id={monthId} aria-live="polite">
        {capitalizar(formatarRotuloMes(viewMonth))}
      </span>

      <button type="button" className={styles.nav} aria-label="Próximo mês" onClick={() => onMudarMes(1)}>
        <ChevronRight size={16} strokeWidth={2} aria-hidden="true" />
      </button>
    </header>
  );
}

function GradeDoMes({ baseId, gridId, monthId, weeks, value, today, cursor, isBlocked, onEscolher, onApontar }: GradeDoMesProps) {
  return (
    <div className={styles.grid} role="grid" id={gridId} aria-labelledby={monthId}>
      <div className={styles.weekdays} role="row">
        {DIAS_DA_SEMANA.map((name, index) => (
          <span key={index} role="columnheader" className={styles.weekday}>
            {name}
          </span>
        ))}
      </div>

      {weeks.map((week, row) => (
        <div key={row} className={styles.week} role="row">
          {week.map((date, column) =>
            date === null ? (
              <span key={column} className={styles.blank} role="gridcell" aria-hidden="true" />
            ) : (
              <span
                key={date}
                id={`${baseId}-day-${date}`}
                role="gridcell"
                aria-selected={date === value}
                aria-disabled={isBlocked(date) || undefined}
                aria-current={date === today ? 'date' : undefined}
                className={juntarClasses(
                  styles.day,
                  'tabular',
                  date === value && styles.selected,
                  date === today && styles.today,
                  date === cursor && styles.cursor,
                  isBlocked(date) && styles.blocked,
                )}
                onClick={() => onEscolher(date)}
                onPointerEnter={() => onApontar(date)}
              >
                {deDataISO(date).getDate()}
              </span>
            ),
          )}
        </div>
      ))}
    </div>
  );
}

function RodapeCalendario({
  today,
  cursor,
  hojeBloqueado,
  onEscolher,
}: {
  today: string;
  cursor: string;
  hojeBloqueado: boolean;
  onEscolher: (date: string) => void;
}) {
  return (
    <footer className={styles.foot}>
      <button type="button" className={styles.action} disabled={hojeBloqueado} onClick={() => onEscolher(today)}>
        Hoje
      </button>
      <span className={juntarClasses(styles.cursorHint, 'tabular')}>{formatarDataNumerica(cursor)}</span>
    </footer>
  );
}

export function SeletorData({
  value,
  onChange,
  rotulo,
  dica,
  erro,
  min,
  max = DATA_MAXIMA,
  placeholder = 'dd/mm/aaaa',
  required = false,
  disabled = false,
  tamanho = 'md',
  id,
  className,
  'aria-label': ariaLabel,
}: SeletorDataProps) {
  const generatedId = useId();
  const baseId = id ?? generatedId;
  const gridId = `${baseId}-grid`;
  const monthId = `${baseId}-month`;
  const labelId = rotulo ? `${baseId}-label` : undefined;

  const today = hojeISO();
  const [open, setOpen] = useState(false);
  const [panelStyle, setPanelStyle] = useState<CSSProperties>({});
  const [cursor, setCursor] = useState(() => value || today);

  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  const viewMonth = cursor.slice(0, 7);
  const weeks = useMemo(() => matrizDoMes(viewMonth), [viewMonth]);

  const isBlocked = useCallback(
    (date: string) => (min !== undefined && min !== '' && date < min) || date > max,
    [max, min],
  );

  const close = useCallback(() => {
    setOpen(false);
    triggerRef.current?.focus();
  }, []);

  const openPanel = useCallback(() => {
    if (disabled) return;
    setCursor(value || today);
    setOpen(true);
  }, [disabled, today, value]);

  const commit = useCallback(
    (date: string) => {
      if (isBlocked(date)) return;
      onChange(date);
      close();
    },
    [close, isBlocked, onChange],
  );

  const moveCursor = useCallback((days: number) => {
    setCursor((current) => paraDataISO(somarDias(deDataISO(current), days)));
  }, []);

  const moveMonth = useCallback((months: number) => {
    setCursor((current) => mesmoDiaEmOutroMes(current, months));
  }, []);

  const position = useCallback(() => {
    const trigger = triggerRef.current;
    if (trigger) setPanelStyle(posicaoDoPainel(trigger));
  }, []);

  useReposicionarPopover(open, position);
  useCliqueFora(open, [rootRef, panelRef], () => setOpen(false));

  const abrirPeloTeclado = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (!TECLAS_QUE_ABREM.includes(event.key)) return;
    event.preventDefault();
    openPanel();
  };

  const navegarPeloTeclado = (event: KeyboardEvent<HTMLButtonElement>) => {
    const movimento = movimentoDaTecla(event.key, cursor);
    if (movimento) {
      event.preventDefault();
      if ('dias' in movimento) moveCursor(movimento.dias);
      else moveMonth(movimento.meses);
      return;
    }

    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      commit(cursor);
    } else if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      close();
    } else if (event.key === 'Tab') {
      setOpen(false);
    }
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (disabled) return;
    if (open) navegarPeloTeclado(event);
    else abrirPeloTeclado(event);
  };

  return (
    <div className={juntarClasses(styles.field, className)} ref={rootRef}>
      {rotulo ? <RotuloCampo id={labelId} rotulo={rotulo} required={required} /> : null}

      <button
        ref={triggerRef}
        type="button"
        id={baseId}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? gridId : undefined}
        aria-activedescendant={open ? `${baseId}-day-${cursor}` : undefined}
        aria-labelledby={labelId}
        aria-label={ariaLabel}
        aria-describedby={idDescricaoCampo(baseId, erro, dica)}
        aria-invalid={erro ? true : undefined}
        aria-required={required || undefined}
        disabled={disabled}
        className={juntarClasses(styles.trigger, styles[tamanho], open && styles.triggerOpen, erro && styles.triggerError)}
        onClick={() => (open ? setOpen(false) : openPanel())}
        onKeyDown={handleKeyDown}
      >
        <CalendarDays className={styles.icon} size={15} strokeWidth={2} aria-hidden="true" />

        <span className={juntarClasses(styles.value, !value && styles.placeholder, value && 'tabular')}>
          {value ? formatarDataNumerica(value) : placeholder}
        </span>
        {value ? <span className="visually-hidden">{formatarDataCompleta(value)}</span> : null}
      </button>

      {open
        ? createPortal(
            <div ref={panelRef} className={styles.panel} style={panelStyle} role="dialog" aria-label="Escolher data">
              <CabecalhoCalendario monthId={monthId} viewMonth={viewMonth} onMudarMes={moveMonth} />
              <GradeDoMes
                baseId={baseId}
                gridId={gridId}
                monthId={monthId}
                weeks={weeks}
                value={value}
                today={today}
                cursor={cursor}
                isBlocked={isBlocked}
                onEscolher={commit}
                onApontar={setCursor}
              />
              <RodapeCalendario today={today} cursor={cursor} hojeBloqueado={isBlocked(today)} onEscolher={commit} />
            </div>,
            document.body,
          )
        : null}

      <MensagemCampo campoId={baseId} erro={erro} dica={dica} />
    </div>
  );
}
