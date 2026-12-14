import { Fragment, useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { KeyboardEvent } from 'react';
import { CornerDownLeft, CreditCard, Search, Tag, Wallet, X } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { ValorMonetario } from '@/components/comum';
import { iconePorTipo, sinalPorTipo, tomPorTipo } from '@/components/lancamento';
import { IndicadorGiratorio } from '@/components/ui';
import { ESPERA_ENTRE_TECLAS_MS } from '@/constants/aplicacao';
import { rotuloPluralTipoLancamento } from '@/constants/lancamento/lancamento';
import { useCatalogo } from '@/hooks/useCatalogo';
import { useCliqueFora } from '@/hooks/useCliqueFora';
import { lancamentoService } from '@/services';
import { PARAMETRO_CONTA, PARAMETRO_CATEGORIA, PARAMETRO_EDITAR_LANCAMENTO, PARAMETRO_BUSCA, caminhos } from '@/routes/caminhos';
import type { CategoriaResponseDTO, LancamentoResponseDTO, OrigemResponseDTO } from '@/types';
import { juntarClasses } from '@/utils/juntarClasses';
import { normalizarBusca, formatarDataCurta } from '@/utils/formatacao';
import styles from './BuscaGlobal.module.css';

const LIMITES = { transaction: 5, category: 3, account: 4 };

type GrupoResultado = 'transaction' | 'category' | 'account' | 'all';

interface ResultadoBusca {
  chave: string;
  grupo: GrupoResultado;
  rotulo: string;
  dica: string;
  destino: string;
  icone: LucideIcon;
  lancamento?: LancamentoResponseDTO;
}

interface Catalogo {
  lancamentos: LancamentoResponseDTO[];
  categorias: CategoriaResponseDTO[];
  origens: OrigemResponseDTO[];
}

interface BuscaGlobalProps {
  expandido?: boolean;
  aoRecolher?: () => void;
}

interface OpcaoBuscaProps {
  id: string;
  resultado: ResultadoBusca;
  ativo: boolean;
  aoApontar: () => void;
  aoEscolher: () => void;
}

type Corresponde = (...fields: Array<string | undefined | null>) => boolean;

const rotuloGrupo: Record<GrupoResultado, string> = {
  transaction: 'Lançamentos',
  category: 'Categorias',
  account: 'Contas e cartões',
  all: '',
};

function criarCorrespondencia(term: string): Corresponde {
  const needle = normalizarBusca(term);
  return (...fields) => fields.some((field) => (field ? normalizarBusca(field).includes(needle) : false));
}

function resultadosDeLancamentos(lancamentos: LancamentoResponseDTO[], corresponde: Corresponde): ResultadoBusca[] {
  return lancamentos
    .filter((item) => corresponde(item.descricao, item.observacoes, item.categoria?.nome, item.nomeOrigem, item.nomeContaDestino))
    .sort((a, b) => b.data.localeCompare(a.data))
    .slice(0, LIMITES.transaction)
    .map((item) => ({
      chave: `transaction-${item.id}`,
      grupo: 'transaction',
      rotulo: item.descricao,
      dica: `${formatarDataCurta(item.data)} — ${item.nomeOrigem}`,
      destino: `${caminhos.lancamentos}?${PARAMETRO_EDITAR_LANCAMENTO}=${item.id}`,
      icone: iconePorTipo[item.tipo],
      lancamento: item,
    }));
}

function resultadosDeCategorias(categorias: CategoriaResponseDTO[], corresponde: Corresponde): ResultadoBusca[] {
  return categorias
    .filter((item) => corresponde(item.nome))
    .slice(0, LIMITES.category)
    .map((item) => ({
      chave: `category-${item.id}`,
      grupo: 'category',
      rotulo: item.nome,
      dica: rotuloPluralTipoLancamento[item.tipo],
      destino: `${caminhos.lancamentos}?${PARAMETRO_CATEGORIA}=${item.id}`,
      icone: Tag,
    }));
}

function resultadosDeOrigens(origens: OrigemResponseDTO[], corresponde: Corresponde): ResultadoBusca[] {
  return origens
    .filter((item) => corresponde(item.nome))
    .slice(0, LIMITES.account)
    .map((item) => ({
      chave: `account-${item.id}`,
      grupo: 'account',
      rotulo: item.nome,
      dica: item.grupo === 'CARTAO' ? 'Cartão de crédito' : 'Conta',
      destino: `${caminhos.lancamentos}?${PARAMETRO_CONTA}=${item.id}`,
      icone: item.grupo === 'CARTAO' ? CreditCard : Wallet,
    }));
}

function montarResultados(catalog: Catalogo, term: string): ResultadoBusca[] {
  const corresponde = criarCorrespondencia(term);

  return [
    ...resultadosDeLancamentos(catalog.lancamentos, corresponde),
    ...resultadosDeCategorias(catalog.categorias, corresponde),
    ...resultadosDeOrigens(catalog.origens, corresponde),
  ];
}

function resultadoVerTodos(trimmed: string): ResultadoBusca {
  return {
    chave: 'all',
    grupo: 'all',
    rotulo: `Ver todos os lançamentos com "${trimmed}"`,
    dica: '',
    destino: `${caminhos.lancamentos}?${PARAMETRO_BUSCA}=${encodeURIComponent(trimmed)}`,
    icone: Search,
  };
}

function grupoQueAbre(items: ResultadoBusca[], index: number): GrupoResultado | null {
  const grupo = items[index]?.grupo;
  if (grupo === undefined || grupo === 'all') return null;
  return items[index - 1]?.grupo === grupo ? null : grupo;
}

function useLancamentosDaBusca(focused: boolean, trimmed: string) {
  const [transactions, setTransactions] = useState<LancamentoResponseDTO[]>([]);
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    if (!focused || !trimmed) {
      setTransactions([]);
      setSearching(false);
      return;
    }

    const controller = new AbortController();
    setSearching(true);

    const timer = setTimeout(() => {
      lancamentoService
        .listar({ busca: trimmed, tamanho: LIMITES.transaction }, controller.signal)
        .then((pagina) => {
          if (!controller.signal.aborted) setTransactions(pagina.itens);
        })
        .catch(() => undefined)
        .finally(() => {
          if (!controller.signal.aborted) setSearching(false);
        });
    }, ESPERA_ENTRE_TECLAS_MS);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [focused, trimmed]);

  return { transactions, searching };
}

function OpcaoBusca({ id, resultado, ativo, aoApontar, aoEscolher }: OpcaoBuscaProps) {
  const Icon = resultado.icone;

  return (
    <li
      id={id}
      role="option"
      aria-selected={ativo}
      data-active={ativo}
      className={juntarClasses(styles.option, resultado.grupo === 'all' && styles.optionAll, ativo && styles.optionActive)}
      onPointerEnter={aoApontar}
      onPointerDown={(event) => {
        event.preventDefault();
        aoEscolher();
      }}
    >
      <Icon className={styles.optionIcon} size={15} strokeWidth={2} aria-hidden="true" />

      <span className={styles.optionText}>
        <span className={styles.optionLabel}>{resultado.rotulo}</span>
        {resultado.dica ? <span className={styles.optionHint}>{resultado.dica}</span> : null}
      </span>

      {resultado.lancamento ? (
        <ValorMonetario
          valor={resultado.lancamento.valor}
          tamanho="sm"
          tom={tomPorTipo[resultado.lancamento.tipo]}
          sinal={sinalPorTipo[resultado.lancamento.tipo]}
        />
      ) : null}

      {resultado.grupo === 'all' ? (
        <CornerDownLeft className={styles.optionIcon} size={14} strokeWidth={2} aria-hidden="true" />
      ) : null}
    </li>
  );
}

export function BuscaGlobal({ expandido = false, aoRecolher }: BuscaGlobalProps) {
  const navigate = useNavigate();
  const baseId = useId();
  const listId = `${baseId}-list`;

  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const [term, setTerm] = useState('');
  const [focused, setFocused] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const catalogo = useCatalogo(focused);

  const trimmed = term.trim();
  const { transactions, searching } = useLancamentosDaBusca(focused, trimmed);

  useEffect(() => {
    if (expandido) inputRef.current?.focus();
  }, [expandido]);

  const loading = (focused && !catalogo.carregado) || searching;

  const results = useMemo(
    () =>
      trimmed
        ? montarResultados({ categorias: catalogo.categorias, origens: catalogo.origens, lancamentos: transactions }, trimmed)
        : [],
    [catalogo, transactions, trimmed],
  );

  const items = useMemo(() => [...results, resultadoVerTodos(trimmed)], [results, trimmed]);
  const open = focused && trimmed !== '';

  useEffect(() => setActiveIndex(0), [trimmed]);

  const collapse = useCallback(() => {
    setTerm('');
    setFocused(false);
    aoRecolher?.();
  }, [aoRecolher]);

  const go = useCallback(
    (result: ResultadoBusca | undefined) => {
      if (!result) return;
      setTerm('');
      setFocused(false);
      inputRef.current?.blur();
      aoRecolher?.();
      navigate(result.destino);
    },
    [navigate, aoRecolher],
  );

  useCliqueFora(open || expandido, [rootRef], () => {
    setFocused(false);
    if (expandido) aoRecolher?.();
  });

  useEffect(() => {
    if (!open) return;
    rootRef.current?.querySelector<HTMLElement>('[data-active="true"]')?.scrollIntoView({ block: 'nearest' });
  }, [open, activeIndex]);

  const navegarNaLista = (event: KeyboardEvent<HTMLInputElement>) => {
    if (!open) return;
    event.preventDefault();
    if (event.key === 'ArrowDown') setActiveIndex((current) => Math.min(current + 1, items.length - 1));
    else if (event.key === 'ArrowUp') setActiveIndex((current) => Math.max(current - 1, 0));
    else go(items[activeIndex]);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp' || event.key === 'Enter') {
      navegarNaLista(event);
    } else if (event.key === 'Escape') {
      event.preventDefault();
      if (open) setFocused(false);
      else collapse();
    } else if (event.key === 'Tab') {
      setFocused(false);
    }
  };

  return (
    <div className={juntarClasses(styles.root, expandido && styles.rootExpanded)} ref={rootRef}>
      <div className={juntarClasses(styles.field, open && styles.fieldOpen)}>
        <Search size={16} strokeWidth={2} className={styles.fieldIcon} aria-hidden="true" />

        <input
          ref={inputRef}
          type="search"
          role="combobox"
          autoComplete="off"
          value={term}
          onChange={(event) => setTerm(event.target.value)}
          onFocus={() => setFocused(true)}
          onKeyDown={handleKeyDown}
          placeholder="Buscar lançamento, conta ou categoria"
          aria-label="Buscar"
          aria-autocomplete="list"
          aria-expanded={open}
          aria-controls={open ? listId : undefined}
          aria-activedescendant={open ? `${baseId}-option-${activeIndex}` : undefined}
        />

        {open && loading ? <IndicadorGiratorio tamanho={14} /> : null}

        {expandido ? (
          <button type="button" className={juntarClasses(styles.collapse, 'botao-fechar')} onClick={collapse} aria-label="Fechar busca">
            <X size={16} strokeWidth={2} />
          </button>
        ) : null}
      </div>

      {open ? (
        <ul className={styles.panel} id={listId} role="listbox" aria-label="Resultados da busca">
          {results.length === 0 && !loading ? (
            <li className={styles.empty} role="presentation">
              Nenhum resultado para "{trimmed}".
            </li>
          ) : null}

          {items.map((result, index) => {
            const header = grupoQueAbre(items, index);

            return (
              <Fragment key={result.chave}>
                {header ? (
                  <li className={styles.groupLabel} role="presentation">
                    {rotuloGrupo[header]}
                  </li>
                ) : null}

                <OpcaoBusca
                  id={`${baseId}-option-${index}`}
                  resultado={result}
                  ativo={index === activeIndex}
                  aoApontar={() => setActiveIndex(index)}
                  aoEscolher={() => go(result)}
                />
              </Fragment>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}
