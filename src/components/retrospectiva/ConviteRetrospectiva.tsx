import { useCallback, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, LineChart, X } from 'lucide-react';
import { Botao } from '@/components/ui/Botao';
import { CHAVE_RETROSPECTIVA_DISPENSADA } from '@/constants/aplicacao';
import {
  anoDaRetrospectiva,
  cenasDaRetrospectiva,
  conviteNoPeriodo,
} from '@/constants/retrospectiva/retrospectiva';
import { useArmazenamentoLocal } from '@/hooks/useArmazenamentoLocal';
import { useConsultaMidia } from '@/hooks/useConsultaMidia';
import { useDadosAssincronos } from '@/hooks/useDadosAssincronos';
import { caminhos } from '@/routes/caminhos';
import { retrospectivaService } from '@/services';
import type { RetrospectivaResponseDTO } from '@/types';
import { juntarClasses } from '@/utils/juntarClasses';
import { partirDoConvite } from './chegadaPeloConvite';
import styles from './ConviteRetrospectiva.module.css';

const ano = anoDaRetrospectiva();

let retrospectivaGuardada: RetrospectivaResponseDTO | null = null;

function useRetrospectivaDoAno() {
  const [chegouGuardada] = useState(() => retrospectivaGuardada !== null);
  const buscar = useCallback(
    (signal: AbortSignal) =>
      retrospectivaService.buscar(ano, signal).then((dados) => {
        retrospectivaGuardada = dados;
        return dados;
      }),
    [],
  );
  const { dados, carregando } = useDadosAssincronos(buscar, []);
  const atual = dados ?? retrospectivaGuardada;

  return { dados: atual, esperando: carregando && !atual, chegouGuardada };
}

interface ConviteRetrospectivaProps {
  fixo?: boolean;
}

export function ConviteRetrospectiva({ fixo = false }: ConviteRetrospectivaProps) {
  const [dispensados, setDispensados] = useArmazenamentoLocal<number[]>(CHAVE_RETROSPECTIVA_DISPENSADA, []);
  const [saindo, setSaindo] = useState(false);
  const movimentoReduzido = useConsultaMidia('(prefers-reduced-motion: reduce)');
  const procurar = conviteNoPeriodo() && !dispensados.includes(ano);

  const dispensar = () => {
    setDispensados([...dispensados, ano]);
    document.getElementById('conteudo')?.focus({ preventScroll: true });
  };

  if (fixo) return <Faixa fixo saindo={false} />;
  if (!procurar) return null;

  return <Faixa fixo={false} saindo={saindo} aoDispensar={() => (movimentoReduzido ? dispensar() : setSaindo(true))} aoTerminarSaida={dispensar} />;
}

interface FaixaProps {
  fixo: boolean;
  saindo: boolean;
  aoDispensar?: () => void;
  aoTerminarSaida?: () => void;
}

function Faixa({ fixo, saindo, aoDispensar, aoTerminarSaida }: FaixaProps) {
  const navigate = useNavigate();
  const anoRef = useRef<HTMLSpanElement>(null);
  const { dados, esperando, chegouGuardada } = useRetrospectivaDoAno();
  const cenas = dados ? cenasDaRetrospectiva(dados) : [];
  const aberta = cenas.length > 0 && !saindo;

  if (esperando) return <div hidden aria-busy="true" />;
  if (!dados || cenas.length === 0) return null;

  const periodo = dados.emAndamento ? 'de 1º de Janeiro até hoje' : 'de 1º de Janeiro a 31 de Dezembro';

  return (
    <div
      className={juntarClasses(styles.recolhe, aberta && styles.aberta, fixo && (chegouGuardada ? styles.subindo : styles.abrindo))}
      data-onda={fixo ? undefined : 'peca'}
      data-saida="convite"
      onTransitionEnd={(evento) => {
        if (saindo && evento.target === evento.currentTarget) aoTerminarSaida?.();
      }}
    >
      <div className={styles.dentro}>
        <section className={juntarClasses(styles.convite, !aoDispensar && styles.semDispensa)} aria-label={`Retrospectiva de ${dados.ano}`}>
          <span className={styles.icone} aria-hidden="true">
            <LineChart size={20} />
          </span>
          <div className={styles.texto}>
            <strong>
              {aoDispensar ? 'Seu ' : 'Retrospectiva de '}
              <span ref={anoRef}>{dados.ano}</span>
              {aoDispensar ? ' em dinheiro está pronto' : null}
            </strong>
            <span>
              O ano em {cenas.length} partes, {periodo} — Leva cerca de um minuto
            </span>
          </div>
          <Botao tamanho="sm" icone={ArrowRight} posicaoIcone="right" onClick={() => {
              partirDoConvite(anoRef.current);
              navigate(caminhos.retrospectiva);
            }}
          >
            Ver a retrospectiva
          </Botao>
          {aoDispensar ? (
            <button
              type="button"
              className={juntarClasses(styles.dispensar, 'botao-fechar')}
              onClick={aoDispensar}
              aria-label={`Dispensar a retrospectiva de ${dados.ano}`}
            >
              <X size={16} aria-hidden="true" />
            </button>
          ) : null}
        </section>
      </div>
    </div>
  );
}