import { useEffect, useId, useRef, useState } from 'react';
import type { CSSProperties, KeyboardEvent as KeyboardEventReact, RefObject } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowDownLeft,
  CalendarClock,
  Check,
  CheckCheck,
  ChevronDown,
  Clock,
  CreditCard,
  PiggyBank,
  Receipt,
  Repeat,
  Tag,
  TrendingDown,
  TrendingUp,
  TriangleAlert,
  Undo2,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { ValorMonetario } from '@/components/comum';
import { EstadoVazio, IndicadorGiratorio } from '@/components/ui';
import { opcoesAdiamentoAviso } from '@/constants/aviso/aviso';
import { useCliqueFora } from '@/hooks/useCliqueFora';
import { avisoService } from '@/services';
import { useAvisos } from '@/providers/ProvedorAvisos';
import { useNotificacoes } from '@/providers/ProvedorNotificacoes';
import { useTelas } from '@/providers/ProvedorTelas';
import type { AvisoDTO, SeveridadeAviso, TipoAviso } from '@/types';
import { juntarClasses } from '@/utils/juntarClasses';
import { formatarDataCurta } from '@/utils/formatacao';
import styles from './PainelAvisos.module.css';

const iconePorTipo: Record<TipoAviso, LucideIcon> = {
  FATURA_VENCENDO: Receipt,
  CONTA_VENCENDO: TriangleAlert,
  RECORRENTE_VENCENDO: Repeat,
  LANCAMENTO_AGENDADO: CalendarClock,
  RECEITA_PREVISTA: ArrowDownLeft,
  LIMITE_CARTAO: CreditCard,
  INVESTIMENTO_DESATUALIZADO: TrendingUp,
  ORCAMENTO_NO_LIMITE: PiggyBank,
  SALDO_NEGATIVO_PREVISTO: TrendingDown,
  META_SEM_PRECO: Tag,
};

const classePorSeveridade: Record<SeveridadeAviso, string> = {
  CRITICO: 'critical',
  ATENCAO: 'attention',
  INFO: 'info',
};

interface PainelAvisosProps {
  aberto: boolean;
  aoFechar: () => void;
  aoMudarQuantidade: (count: number) => void;
}

interface LinhaAvisoProps {
  aviso: AvisoDTO;
  indice: number;
  ocupado: boolean;
  aoNavegar: () => void;
  aoMarcarComoLido?: () => void;
  aoAdiar?: (dias: number) => void;
  aoDevolver?: () => void;
}

interface AcoesDoAvisoProps {
  aviso: AvisoDTO;
  ocupado: boolean;
  escolhendoAdiamento: boolean;
  gatilhoAdiamentoRef: RefObject<HTMLButtonElement>;
  aoAlternarAdiamento: () => void;
  aoMarcarComoLido?: () => void;
  aoAdiar?: (dias: number) => void;
  aoDevolver?: () => void;
}

interface OpcoesFoco {
  fresh: AvisoDTO[];
  panelRef: RefObject<HTMLDivElement>;
  titleRef: RefObject<HTMLHeadingElement>;
}

function rotuloDosNovos(quantidade: number): string {
  if (quantidade === 0) return 'Nenhum novo';
  return quantidade === 1 ? '1 novo' : `${quantidade} novos`;
}

function rotuloDoEstado(aviso: AvisoDTO): string | null {
  if (aviso.estado === 'ADIADO' && aviso.adiadoAte) return `Adiado até ${formatarDataCurta(aviso.adiadoAte)}`;
  return aviso.estado === 'LIDO' ? 'Lido' : null;
}

function useFecharComEscape(aberto: boolean, aoFechar: () => void) {
  useEffect(() => {
    if (!aberto) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') aoFechar();
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [aberto, aoFechar]);
}

function useAcoesDosAvisos({ fresh, panelRef, titleRef }: OpcoesFoco) {
  const pendingFocus = useRef<number | null>(null);
  const { substituirAviso, substituirAvisos } = useAvisos();
  const toast = useNotificacoes();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [markingAll, setMarkingAll] = useState(false);

  useEffect(() => {
    if (pendingFocus.current === null || !panelRef.current) return;
    const links = panelRef.current.querySelectorAll<HTMLAnchorElement>('[data-aviso-novo]');
    const target = links[Math.min(pendingFocus.current, links.length - 1)];
    pendingFocus.current = null;
    (target ?? titleRef.current)?.focus();
  }, [fresh.length, panelRef, titleRef]);

  const focarNoSeguinte = (alert: AvisoDTO) => {
    pendingFocus.current = fresh.findIndex((item) => item.id === alert.id);
  };

  const comAviso = async (alert: AvisoDTO, acao: () => Promise<void>, falha: string) => {
    setBusyId(alert.id);
    try {
      await acao();
    } catch (causa) {
      toast.erro(falha, causa);
    } finally {
      setBusyId(null);
    }
  };

  const markAsRead = (alert: AvisoDTO) =>
    comAviso(
      alert,
      async () => {
        const updated = await avisoService.marcarComoLido(alert.id);
        focarNoSeguinte(alert);
        substituirAviso(updated);
      },
      'Não foi possível marcar o aviso como lido.',
    );

  const snooze = (alert: AvisoDTO, dias: number) =>
    comAviso(
      alert,
      async () => {
        const updated = await avisoService.adiar(alert.id, { dias });
        focarNoSeguinte(alert);
        substituirAviso(updated);
        toast.sucesso(
          'Aviso adiado!',
          updated.adiadoAte ? `${alert.titulo} volta ao sino em ${formatarDataCurta(updated.adiadoAte)}.` : alert.titulo,
        );
      },
      'Não foi possível adiar o aviso.',
    );

  const restore = (alert: AvisoDTO) =>
    comAviso(
      alert,
      async () => {
        await avisoService.devolverAosNovos(alert.id);
        substituirAviso({ ...alert, estado: 'NOVO', adiadoAte: undefined });
      },
      'Não foi possível devolver o aviso aos novos.',
    );

  const markAllAsRead = async () => {
    setMarkingAll(true);
    try {
      const updated = await avisoService.marcarTodosComoLidos();
      pendingFocus.current = 0;
      substituirAvisos(updated);
    } catch (causa) {
      toast.erro('Não foi possível marcar os avisos como lidos.', causa);
    } finally {
      setMarkingAll(false);
    }
  };

  return { busyId, markingAll, markAsRead, snooze, restore, markAllAsRead };
}

function CabecalhoAvisos({
  titleRef,
  carregou,
  novos,
  marcandoTodos,
  aoMarcarTodos,
}: {
  titleRef: RefObject<HTMLHeadingElement>;
  carregou: boolean;
  novos: number;
  marcandoTodos: boolean;
  aoMarcarTodos: () => void;
}) {
  return (
    <header className={styles.header}>
      <div className={styles.heading}>
        <h2 ref={titleRef} className={styles.title} tabIndex={-1}>
          Avisos
        </h2>
        {carregou ? <span className={styles.count}>{rotuloDosNovos(novos)}</span> : null}
      </div>
      {novos > 0 ? (
        <button type="button" className={styles.markAll} onClick={aoMarcarTodos} disabled={marcandoTodos}>
          {marcandoTodos ? <IndicadorGiratorio tamanho={13} /> : <CheckCheck size={15} strokeWidth={2} aria-hidden="true" />}
          Marcar todos como lidos
        </button>
      ) : null}
    </header>
  );
}

function GrupoLidos({
  read,
  busyId,
  showRead,
  readListId,
  aoAlternar,
  aoNavegar,
  aoDevolver,
}: {
  read: AvisoDTO[];
  busyId: string | null;
  showRead: boolean;
  readListId: string;
  aoAlternar: () => void;
  aoNavegar: () => void;
  aoDevolver: (alert: AvisoDTO) => void;
}) {
  return (
    <section className={styles.readSection}>
      <button
        type="button"
        className={styles.readToggle}
        aria-expanded={showRead}
        aria-controls={readListId}
        onClick={aoAlternar}
      >
        <span>
          Lidos e adiados <span className={juntarClasses(styles.readCount, 'tabular')}>{read.length}</span>
        </span>
        <ChevronDown className={juntarClasses(styles.chevron, showRead && styles.chevronOpen)} size={15} strokeWidth={2} aria-hidden="true" />
      </button>
      {showRead ? (
        <ul className={juntarClasses(styles.list, styles.readList)} id={readListId}>
          {read.map((alert, index) => (
            <LinhaAviso
              key={alert.id}
              aviso={alert}
              indice={index}
              ocupado={busyId === alert.id}
              aoNavegar={aoNavegar}
              aoDevolver={() => aoDevolver(alert)}
            />
          ))}
        </ul>
      ) : null}
    </section>
  );
}

export function PainelAvisos({ aberto, aoFechar, aoMudarQuantidade }: PainelAvisosProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const { avisos: dados, carregando, erro } = useAvisos();
  const { estaOculto } = useTelas();
  const [showRead, setShowRead] = useState(false);
  const readListId = useId();

  const alerts = (dados ?? []).filter((alert) => !alert.rota || !estaOculto(alert.rota));
  const fresh = alerts.filter((alert) => alert.estado === 'NOVO');
  const read = alerts.filter((alert) => alert.estado !== 'NOVO');

  useEffect(() => {
    aoMudarQuantidade(fresh.length);
  }, [fresh.length, aoMudarQuantidade]);

  const acoes = useAcoesDosAvisos({ fresh, panelRef, titleRef });

  useCliqueFora(aberto, [panelRef, '[data-notifications-trigger]'], aoFechar);
  useFecharComEscape(aberto, aoFechar);

  if (!aberto) return null;

  return (
    <div ref={panelRef} className={styles.panel} role="dialog" aria-label="Avisos">
      <CabecalhoAvisos
        titleRef={titleRef}
        carregou={dados !== null}
        novos={fresh.length}
        marcandoTodos={acoes.markingAll}
        aoMarcarTodos={acoes.markAllAsRead}
      />

      {carregando && !dados ? (
        <div className={styles.state}>
          <IndicadorGiratorio />
        </div>
      ) : erro && !dados ? (
        <div className={styles.state}>
          <EstadoVazio titulo="Não foi possível carregar os avisos" descricao={erro.message} />
        </div>
      ) : alerts.length === 0 ? (
        <div className={styles.state}>
          <EstadoVazio titulo="Nenhum aviso" descricao="Nada exige sua atenção no momento." />
        </div>
      ) : (
        <div className={styles.scroll}>
          {fresh.length === 0 ? (
            <div className={styles.allRead}>
              <EstadoVazio titulo="Tudo lido" descricao="Os avisos voltam aqui quando a situação deles mudar." />
            </div>
          ) : (
            <ul className={styles.list}>
              {fresh.map((alert, index) => (
                <LinhaAviso
                  key={alert.id}
                  aviso={alert}
                  indice={index}
                  ocupado={acoes.busyId === alert.id}
                  aoNavegar={aoFechar}
                  aoMarcarComoLido={() => acoes.markAsRead(alert)}
                  aoAdiar={(dias) => acoes.snooze(alert, dias)}
                />
              ))}
            </ul>
          )}

          {read.length > 0 ? (
            <GrupoLidos
              read={read}
              busyId={acoes.busyId}
              showRead={showRead}
              readListId={readListId}
              aoAlternar={() => setShowRead((value) => !value)}
              aoNavegar={aoFechar}
              aoDevolver={acoes.restore}
            />
          ) : null}
        </div>
      )}
    </div>
  );
}

function ConteudoDoAviso({ aviso }: { aviso: AvisoDTO }) {
  const Icon = iconePorTipo[aviso.tipo];
  const stateLabel = rotuloDoEstado(aviso);

  return (
    <>
      <span className={juntarClasses(styles.icon, styles[classePorSeveridade[aviso.severidade]])} aria-hidden="true">
        <Icon size={15} strokeWidth={2} />
      </span>

      <span className={styles.text}>
        <span className={styles.alertTitle}>{aviso.titulo}</span>
        <span className={styles.description}>{aviso.descricao}</span>
        {stateLabel ? <span className={styles.stateLabel}>{stateLabel}</span> : null}
      </span>

      <span className={styles.meta}>
        {aviso.valor === undefined ? null : <ValorMonetario valor={aviso.valor} tamanho="sm" tom="muted" />}
        <span className={juntarClasses(styles.date, 'tabular')}>{formatarDataCurta(aviso.data)}</span>
      </span>
    </>
  );
}

function AcoesDoAviso({
  aviso,
  ocupado,
  escolhendoAdiamento,
  gatilhoAdiamentoRef,
  aoAlternarAdiamento,
  aoMarcarComoLido,
  aoAdiar,
  aoDevolver,
}: AcoesDoAvisoProps) {
  return (
    <div className={styles.actions}>
      {aoMarcarComoLido ? (
        <button
          type="button"
          className={styles.action}
          onClick={aoMarcarComoLido}
          disabled={ocupado}
          aria-label={`Marcar como lido: ${aviso.titulo}`}
          title="Marcar como lido"
        >
          <Check size={15} strokeWidth={2.25} aria-hidden="true" />
          <span className={styles.actionLabel}>Lido</span>
        </button>
      ) : null}
      {aoAdiar ? (
        <button
          ref={gatilhoAdiamentoRef}
          type="button"
          className={styles.action}
          onClick={aoAlternarAdiamento}
          disabled={ocupado}
          aria-expanded={escolhendoAdiamento}
          aria-label={`Adiar: ${aviso.titulo}`}
          title="Adiar"
        >
          <Clock size={15} strokeWidth={2} aria-hidden="true" />
          <span className={styles.actionLabel}>Adiar</span>
        </button>
      ) : null}
      {aoDevolver ? (
        <button
          type="button"
          className={styles.action}
          onClick={aoDevolver}
          disabled={ocupado}
          aria-label={`Voltar aos novos: ${aviso.titulo}`}
          title="Voltar aos novos"
        >
          <Undo2 size={15} strokeWidth={2} aria-hidden="true" />
          <span className={styles.actionLabel}>Voltar aos novos</span>
        </button>
      ) : null}
    </div>
  );
}

function OpcoesDeAdiamento({
  aoEscolher,
  aoFechar,
}: {
  aoEscolher: (dias: number) => void;
  aoFechar: () => void;
}) {
  const snoozeRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    snoozeRef.current?.querySelector('button')?.focus();
  }, []);

  const closeSnooze = (event: KeyboardEventReact) => {
    if (event.key !== 'Escape') return;
    event.stopPropagation();
    event.nativeEvent.stopImmediatePropagation();
    aoFechar();
  };

  return (
    <div ref={snoozeRef} className={styles.snooze} role="group" aria-label="Lembrar de novo" onKeyDown={closeSnooze}>
      <span className={styles.snoozeLabel}>Lembrar de novo</span>
      {opcoesAdiamentoAviso.map((option) => (
        <button key={option.dias} type="button" className={styles.snoozeOption} onClick={() => aoEscolher(option.dias)}>
          {option.rotulo}
        </button>
      ))}
    </div>
  );
}

function LinhaAviso({ aviso, indice, ocupado, aoNavegar, aoMarcarComoLido, aoAdiar, aoDevolver }: LinhaAvisoProps) {
  const [choosingSnooze, setChoosingSnooze] = useState(false);
  const snoozeTriggerRef = useRef<HTMLButtonElement>(null);
  const fresh = aviso.estado === 'NOVO';
  const marcaNovo = fresh ? { 'data-aviso-novo': '' } : {};

  return (
    <li
      className={juntarClasses(styles.row, 'list-item-in', !fresh && styles.rowRead, ocupado && styles.rowBusy)}
      style={{ '--i': indice } as CSSProperties}
      aria-busy={ocupado}
    >
      {aviso.rota ? (
        <Link className={styles.item} to={aviso.rota} onClick={aoNavegar} {...marcaNovo}>
          <ConteudoDoAviso aviso={aviso} />
        </Link>
      ) : (
        <div className={styles.item} tabIndex={fresh ? 0 : undefined} {...marcaNovo}>
          <ConteudoDoAviso aviso={aviso} />
        </div>
      )}

      <AcoesDoAviso
        aviso={aviso}
        ocupado={ocupado}
        escolhendoAdiamento={choosingSnooze}
        gatilhoAdiamentoRef={snoozeTriggerRef}
        aoAlternarAdiamento={() => setChoosingSnooze((value) => !value)}
        aoMarcarComoLido={aoMarcarComoLido}
        aoAdiar={aoAdiar}
        aoDevolver={aoDevolver}
      />

      {choosingSnooze && aoAdiar ? (
        <OpcoesDeAdiamento
          aoEscolher={(dias) => {
            setChoosingSnooze(false);
            aoAdiar(dias);
          }}
          aoFechar={() => {
            setChoosingSnooze(false);
            snoozeTriggerRef.current?.focus();
          }}
        />
      ) : null}
    </li>
  );
}
