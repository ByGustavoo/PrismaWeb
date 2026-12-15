import { useCallback, useState } from 'react';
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
import { juntarClasses } from '@/utils/juntarClasses';
import styles from './ConviteRetrospectiva.module.css';

const ano = anoDaRetrospectiva();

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

  if (fixo) return <Faixa saindo={false} />;
  if (!procurar) return null;

  return <Faixa saindo={saindo} aoDispensar={() => (movimentoReduzido ? dispensar() : setSaindo(true))} aoTerminarSaida={dispensar} />;
}

interface FaixaProps {
  saindo: boolean;
  aoDispensar?: () => void;
  aoTerminarSaida?: () => void;
}

function Faixa({ saindo, aoDispensar, aoTerminarSaida }: FaixaProps) {
  const navigate = useNavigate();
  const buscar = useCallback((signal: AbortSignal) => retrospectivaService.buscar(ano, signal), []);
  const { dados } = useDadosAssincronos(buscar, []);
  const cenas = dados ? cenasDaRetrospectiva(dados) : [];
  const aberta = cenas.length > 0 && !saindo;

  if (!dados || cenas.length === 0) return null;

  const periodo = dados.emAndamento ? 'de 1º de Janeiro até hoje' : 'de 1º de Janeiro a 31 de Dezembro';

  return (
    <div
      className={juntarClasses(styles.recolhe, aberta && styles.aberta)}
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
            <strong>{aoDispensar ? `Seu ${dados.ano} em dinheiro está pronto` : `Retrospectiva de ${dados.ano}`}</strong>
            <span>
              O ano em {cenas.length} partes, {periodo} — Leva cerca de um minuto
            </span>
          </div>
          <Botao tamanho="sm" icone={ArrowRight} posicaoIcone="right" onClick={() => navigate(caminhos.retrospectiva)}>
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