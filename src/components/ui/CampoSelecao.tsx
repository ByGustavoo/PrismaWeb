import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { AnimationEvent, CSSProperties, KeyboardEvent, RefObject } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useCliqueFora } from '@/hooks/useCliqueFora';
import { useReposicionarPopover } from '@/hooks/useReposicionarPopover';
import { juntarClasses } from '@/utils/juntarClasses';
import type { Opcao } from '@/types';
import { MensagemCampo, RotuloCampo, idDescricaoCampo } from './PartesCampo';
import styles from './CampoSelecao.module.css';

interface CampoSelecaoProps {
  opcoes: Opcao[];
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  rotulo?: string;
  dica?: string;
  erro?: string;
  placeholder?: string;
  prefixo?: string;
  tamanho?: 'sm' | 'md';
  icone?: LucideIcon;
  larguraPelaMaiorOpcao?: boolean;
  abrirSempreAbaixo?: boolean;
  listaNaLarguraDoCampo?: boolean;
  disabled?: boolean;
  required?: boolean;
  id?: string;
  className?: string;
  'aria-label'?: string;
}

interface ValorDoGatilhoProps {
  opcoes: Opcao[];
  selected: Opcao | undefined;
  placeholder: string;
  prefixo?: string;
  larguraPelaMaiorOpcao: boolean;
}

interface ListaDeOpcoesProps {
  listRef: RefObject<HTMLUListElement>;
  baseId: string;
  listId: string;
  labelId: string | undefined;
  menuStyle: CSSProperties;
  justa: boolean;
  saindo: boolean;
  aoTerminarAnimacao: (event: AnimationEvent<HTMLUListElement>) => void;
  opcoes: Opcao[];
  currentValue: string;
  activeIndex: number;
  onApontar: (index: number) => void;
  onEscolher: (index: number) => void;
}

interface ArranjoDoMenu {
  sempreAbaixo: boolean;
  justa: boolean;
}

type AcaoDaTecla = (event: KeyboardEvent<HTMLButtonElement>) => void;

const ALTURA_MAXIMA_MENU = 288;
const ESPACO_MENU = 8;
const PAUSA_BUSCA_POR_LETRA_MS = 700;
const ESPERA_MAXIMA_SAIDA_LISTA_MS = 300;
const ENTRADAS_ESCALONADAS_OPCOES = 8;

function usePresencaDaLista(aberta: boolean) {
  const [montada, setMontada] = useState(aberta);

  useEffect(() => {
    if (aberta) {
      setMontada(true);
      return undefined;
    }
    const timer = window.setTimeout(() => setMontada(false), ESPERA_MAXIMA_SAIDA_LISTA_MS);
    return () => window.clearTimeout(timer);
  }, [aberta]);

  const aoTerminarAnimacao = (event: AnimationEvent<HTMLUListElement>) => {
    if (!aberta && event.target === event.currentTarget) setMontada(false);
  };

  return { visivel: aberta || montada, saindo: !aberta && montada, aoTerminarAnimacao };
}

function larguraDoMenu(trigger: HTMLElement, rect: DOMRect, justa: boolean): CSSProperties {
  if (!justa) return { width: rect.width };
  return { width: rect.width, minWidth: rect.width, fontSize: window.getComputedStyle(trigger).fontSize };
}

function posicaoDoMenu(trigger: HTMLElement, { sempreAbaixo, justa }: ArranjoDoMenu): CSSProperties {
  const rect = trigger.getBoundingClientRect();
  const below = window.innerHeight - rect.bottom - ESPACO_MENU;
  const above = rect.top - ESPACO_MENU;
  const flip = !sempreAbaixo && below < Math.min(ALTURA_MAXIMA_MENU, above) && above > below;

  return {
    left: rect.left,
    ...larguraDoMenu(trigger, rect, justa),
    maxHeight: Math.min(ALTURA_MAXIMA_MENU, Math.max(flip ? above : below, 120)),
    ...(flip ? { bottom: window.innerHeight - rect.top + ESPACO_MENU } : { top: rect.bottom + ESPACO_MENU }),
  };
}

function rolarParaCaberAbaixo(trigger: HTMLElement, lista: HTMLElement): void {
  const alturaDaLista = Math.min(lista.scrollHeight, ALTURA_MAXIMA_MENU);
  const falta = trigger.getBoundingClientRect().bottom + ESPACO_MENU * 2 + alturaDaLista - window.innerHeight;
  if (falta <= 0) return;

  const reduzido = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  window.scrollBy({ top: falta, behavior: reduzido ? 'auto' : 'smooth' });
}

function indiceDentroDaLista(atual: number, delta: number, quantidade: number): number {
  if (quantidade === 0) return atual;
  return Math.min(Math.max(atual + delta, 0), quantidade - 1);
}

function ehTeclaDeLetra(event: KeyboardEvent<HTMLButtonElement>): boolean {
  return event.key.length === 1 && !event.metaKey && !event.ctrlKey && !event.altKey;
}

function ValorDoGatilho({ opcoes, selected, placeholder, prefixo, larguraPelaMaiorOpcao }: ValorDoGatilhoProps) {
  const valor = (
    <span className={juntarClasses(styles.value, !selected && styles.placeholder)}>{selected?.rotulo ?? placeholder}</span>
  );

  return (
    <span className={juntarClasses(styles.text, larguraPelaMaiorOpcao && styles.textFit)}>
      {prefixo ? <span className={styles.prefix}>{prefixo}</span> : null}
      {larguraPelaMaiorOpcao ? (
        <span className={styles.valueFit} data-valor-ajustavel>
          {[...(selected ? [] : [placeholder]), ...opcoes.map((option) => option.rotulo)].map((texto, index) => (
            <span key={index} className={styles.valueSizer} aria-hidden="true" data-medida>
              {texto}
            </span>
          ))}
          {valor}
        </span>
      ) : (
        valor
      )}
    </span>
  );
}

function ListaDeOpcoes({
  listRef,
  baseId,
  listId,
  labelId,
  menuStyle,
  justa,
  saindo,
  aoTerminarAnimacao,
  opcoes,
  currentValue,
  activeIndex,
  onApontar,
  onEscolher,
}: ListaDeOpcoesProps) {
  return (
    <ul
      ref={listRef}
      id={listId}
      role="listbox"
      aria-labelledby={labelId}
      aria-hidden={saindo || undefined}
      className={juntarClasses(styles.menu, justa && styles.menuJusto, saindo && styles.menuSaindo)}
      style={menuStyle}
      data-lado={menuStyle.bottom === undefined ? 'abaixo' : 'acima'}
      tabIndex={-1}
      onAnimationEnd={aoTerminarAnimacao}
    >
      {opcoes.map((option, index) => {
        const isSelected = option.valor === currentValue;
        const isActive = index === activeIndex;

        return (
          <li
            key={option.valor}
            id={`${baseId}-option-${index}`}
            role="option"
            aria-selected={isSelected}
            data-active={isActive}
            style={{ '--ordem-opcao': Math.min(index, ENTRADAS_ESCALONADAS_OPCOES) } as CSSProperties}
            className={juntarClasses(styles.option, isActive && styles.optionActive, isSelected && styles.optionSelected)}
            onPointerEnter={() => onApontar(index)}
            onClick={() => onEscolher(index)}
          >
            <span className={styles.optionLabel}>{option.rotulo}</span>
            {isSelected ? <Check className={styles.check} size={15} strokeWidth={2.5} aria-hidden="true" /> : null}
          </li>
        );
      })}

      {opcoes.length === 0 ? <li className={styles.emptyOption}>Nenhuma opção disponível</li> : null}
    </ul>
  );
}

export function CampoSelecao({
  opcoes,
  value,
  defaultValue,
  onChange,
  rotulo,
  dica,
  erro,
  placeholder = 'Selecione',
  prefixo,
  tamanho = 'md',
  icone: Icon,
  larguraPelaMaiorOpcao = false,
  abrirSempreAbaixo = false,
  listaNaLarguraDoCampo = false,
  disabled = false,
  required = false,
  id,
  className,
  'aria-label': ariaLabel,
}: CampoSelecaoProps) {
  const generatedId = useId();
  const baseId = id ?? generatedId;
  const listId = `${baseId}-list`;
  const labelId = rotulo ? `${baseId}-label` : undefined;

  const [internalValue, setInternalValue] = useState(defaultValue ?? '');
  const currentValue = value ?? internalValue;

  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [menuStyle, setMenuStyle] = useState<CSSProperties>({});

  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const typeahead = useRef({ term: '', at: 0 });

  const selectedIndex = useMemo(
    () => opcoes.findIndex((option) => option.valor === currentValue),
    [opcoes, currentValue],
  );
  const selected = selectedIndex >= 0 ? opcoes[selectedIndex] : undefined;

  const close = useCallback(() => {
    setOpen(false);
    triggerRef.current?.focus();
  }, []);

  const openMenu = useCallback(() => {
    if (disabled) return;
    setActiveIndex(selectedIndex >= 0 ? selectedIndex : 0);
    setOpen(true);
  }, [disabled, selectedIndex]);

  const commit = useCallback(
    (index: number) => {
      const option = opcoes[index];
      if (!option) return;
      if (value === undefined) setInternalValue(option.valor);
      onChange?.(option.valor);
      close();
    },
    [close, onChange, opcoes, value],
  );

  const position = useCallback(() => {
    const trigger = triggerRef.current;
    if (trigger) setMenuStyle(posicaoDoMenu(trigger, { sempreAbaixo: abrirSempreAbaixo, justa: listaNaLarguraDoCampo }));
  }, [abrirSempreAbaixo, listaNaLarguraDoCampo]);

  useReposicionarPopover(open, position);
  useCliqueFora(open, [rootRef, listRef], () => setOpen(false));
  const presenca = usePresencaDaLista(open);

  useEffect(() => {
    const trigger = triggerRef.current;
    const lista = listRef.current;
    if (open && abrirSempreAbaixo && trigger && lista) rolarParaCaberAbaixo(trigger, lista);
  }, [open, abrirSempreAbaixo]);

  useEffect(() => {
    if (!open) return;
    listRef.current?.querySelector<HTMLElement>('[data-active="true"]')?.scrollIntoView({ block: 'nearest' });
  }, [open, activeIndex]);

  const moveActive = useCallback(
    (delta: number) => {
      setActiveIndex((current) => indiceDentroDaLista(current, delta, opcoes.length));
    },
    [opcoes.length],
  );

  const handleTypeahead = useCallback(
    (char: string) => {
      const now = Date.now();
      const state = typeahead.current;
      state.term = now - state.at > PAUSA_BUSCA_POR_LETRA_MS ? char : state.term + char;
      state.at = now;

      const term = state.term.toLowerCase();
      const match = opcoes.findIndex((option) => option.rotulo.toLowerCase().startsWith(term));
      if (match < 0) return;

      setActiveIndex(match);
      if (!open) commit(match);
    },
    [commit, open, opcoes],
  );

  const moverOuAbrir = (delta: number): AcaoDaTecla => (event) => {
    event.preventDefault();
    if (open) moveActive(delta);
    else openMenu();
  };

  const irPara = (index: () => number): AcaoDaTecla => (event) => {
    if (!open) return;
    event.preventDefault();
    setActiveIndex(index());
  };

  const escolherOuAbrir: AcaoDaTecla = (event) => {
    event.preventDefault();
    if (open) commit(activeIndex);
    else openMenu();
  };

  const acoesPorTecla: Record<string, AcaoDaTecla> = {
    ArrowDown: moverOuAbrir(1),
    ArrowUp: moverOuAbrir(-1),
    Home: irPara(() => 0),
    End: irPara(() => opcoes.length - 1),
    Enter: escolherOuAbrir,
    ' ': escolherOuAbrir,
    Escape: (event) => {
      if (!open) return;
      event.preventDefault();
      event.stopPropagation();
      close();
    },
    Tab: () => {
      if (open) setOpen(false);
    },
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (disabled) return;

    const acao = acoesPorTecla[event.key];
    if (acao) {
      acao(event);
    } else if (ehTeclaDeLetra(event)) {
      event.preventDefault();
      handleTypeahead(event.key);
    }
  };

  return (
    <div className={juntarClasses(styles.field, className)} ref={rootRef}>
      {rotulo ? <RotuloCampo id={labelId} rotulo={rotulo} required={required} /> : null}

      <button
        ref={triggerRef}
        type="button"
        id={baseId}
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-activedescendant={open ? `${baseId}-option-${activeIndex}` : undefined}
        aria-labelledby={labelId}
        aria-label={ariaLabel}
        aria-describedby={idDescricaoCampo(baseId, erro, dica)}
        aria-invalid={erro ? true : undefined}
        aria-required={required || undefined}
        disabled={disabled}
        className={juntarClasses(
          styles.trigger,
          styles[tamanho],
          open && styles.triggerOpen,
          erro && styles.triggerError,
        )}
        onClick={() => (open ? setOpen(false) : openMenu())}
        onKeyDown={handleKeyDown}
      >
        {Icon ? <Icon className={styles.icon} size={15} strokeWidth={2} aria-hidden="true" data-icone /> : null}

        <ValorDoGatilho
          opcoes={opcoes}
          selected={selected}
          placeholder={placeholder}
          prefixo={prefixo}
          larguraPelaMaiorOpcao={larguraPelaMaiorOpcao}
        />

        <ChevronDown
          className={juntarClasses(styles.chevron, open && styles.chevronOpen)}
          size={16}
          strokeWidth={2}
          aria-hidden="true"
        />
      </button>

      {presenca.visivel
        ? createPortal(
            <ListaDeOpcoes
              listRef={listRef}
              baseId={baseId}
              listId={listId}
              labelId={labelId}
              menuStyle={menuStyle}
              justa={listaNaLarguraDoCampo}
              saindo={presenca.saindo}
              aoTerminarAnimacao={presenca.aoTerminarAnimacao}
              opcoes={opcoes}
              currentValue={currentValue}
              activeIndex={activeIndex}
              onApontar={setActiveIndex}
              onEscolher={commit}
            />,
            document.body,
          )
        : null}

      <MensagemCampo campoId={baseId} erro={erro} dica={dica} />
    </div>
  );
}
