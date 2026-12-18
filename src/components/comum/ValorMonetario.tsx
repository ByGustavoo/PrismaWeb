import { useMemo, useRef } from 'react';
import type { AnimationEvent, CSSProperties } from 'react';
import { usePartidaVisivel } from '@/hooks/usePartidaVisivel';
import { DURACAO_DA_CONTAGEM_MS, quadrosDaContagem } from '@/utils/contagem';
import { juntarClasses } from '@/utils/juntarClasses';
import { formatarPartesMoeda, formatarPartesPercentualComSinal } from '@/utils/formatacao';
import styles from './ValorMonetario.module.css';

export type TomValorMonetario = 'default' | 'positive' | 'negative' | 'muted';
type TamanhoValorMonetario = 'sm' | 'md' | 'lg' | 'display';

interface ValorMonetarioProps {
  valor: number;
  tom?: TomValorMonetario;
  tamanho?: TamanhoValorMonetario;
  sinal?: 'auto' | 'plus' | 'minus' | 'none';
  animar?: boolean;
  contarAoAparecer?: boolean;
  className?: string;
}

function resolverSinal(valor: number, sinal: ValorMonetarioProps['sinal']): string {
  if (valor === 0) return '';
  if (sinal === 'plus') return '+';
  if (sinal === 'minus') return '−';
  if (sinal === 'auto') return valor > 0 ? '+' : '−';
  return valor < 0 ? '−' : '';
}

export function ValorMonetario({
  valor,
  tom = 'default',
  tamanho = 'md',
  sinal = 'none',
  animar = false,
  contarAoAparecer = false,
  className,
}: ValorMonetarioProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const { fase, terminar } = usePartidaVisivel(ref, contarAoAparecer && CSS.supports('height', '1lh'));

  const { simbolo, algarismos } = formatarPartesMoeda(Math.abs(valor));

  return (
    <span ref={ref} className={juntarClasses(styles.amount, styles[tom], styles[tamanho], className)}>
      <span className={styles.symbol}>{simbolo}</span>
      <span className={styles.signed}>
        <Sinal sinal={resolverSinal(valor, sinal)} />
        {fase !== 'pronta' ? (
          <AlgarismosEmContagem
            valor={valor}
            algarismos={algarismos}
            contando={fase === 'andando'}
            comRodas={animar}
            aoChegar={terminar}
          />
        ) : animar ? (
          <AlgarismosRolantes digits={algarismos} />
        ) : (
          <span className={juntarClasses('tabular', styles.digits)}>{algarismos}</span>
        )}
      </span>
    </span>
  );
}

interface AlgarismosEmContagemProps {
  valor: number;
  algarismos: string;
  contando: boolean;
  comRodas: boolean;
  aoChegar: () => void;
  formatar?: (valor: number) => string;
}

const algarismosDaMoeda = (valor: number) => formatarPartesMoeda(valor).algarismos;

function AlgarismosEmContagem({ valor, algarismos, contando, comRodas, aoChegar, formatar = algarismosDaMoeda }: AlgarismosEmContagemProps) {
  const quadros = useMemo(() => quadrosDaContagem(Math.abs(valor)).map(formatar), [valor, formatar]);

  const chegar = (evento: AnimationEvent) => {
    evento.stopPropagation();
    aoChegar();
  };

  return (
    <>
      <span className="visually-hidden">{algarismos}</span>

      <span
        className={juntarClasses('tabular', styles.digits, styles.film, comRodas && styles.counting)}
        aria-hidden="true"
      >
        <span className={styles.ghost}>{algarismos}</span>
        <span
          className={juntarClasses(styles.frames, contando && styles.running)}
          style={{ '--last-frame': quadros.length - 1, animationDuration: `${DURACAO_DA_CONTAGEM_MS}ms` } as CSSProperties}
          onAnimationEnd={chegar}
        >
          {quadros.join('\n')}
        </span>
      </span>
    </>
  );
}

function Sinal({ sinal }: { sinal: string }) {
  if (!sinal) return null;
  return <span className={juntarClasses('tabular', styles.sign, sinal === '+' && styles.plus)}>{sinal}</span>;
}

interface PercentualComSinalProps {
  valor: number;
  className?: string;
}

export function PercentualComSinal({ valor, className }: PercentualComSinalProps) {
  const { sinal, numero } = formatarPartesPercentualComSinal(valor);

  return (
    <span className={juntarClasses(styles.signed, className)}>
      <Sinal sinal={sinal} />
      <span className="tabular">{numero}</span>
    </span>
  );
}

interface NumeroEmContagemProps {
  valor: number;
  formatar: (valor: number) => string;
  className?: string;
}

export function NumeroEmContagem({ valor, formatar, className }: NumeroEmContagemProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const { fase, terminar } = usePartidaVisivel(ref, CSS.supports('height', '1lh'));
  const texto = formatar(valor);

  return (
    <span ref={ref} className={juntarClasses(styles.number, className)}>
      {fase !== 'pronta' ? (
        <AlgarismosEmContagem valor={valor} algarismos={texto} contando={fase === 'andando'} comRodas={false} aoChegar={terminar} formatar={formatar} />
      ) : (
        <span className={juntarClasses('tabular', styles.digits)}>{texto}</span>
      )}
    </span>
  );
}

interface NumeroRolanteProps {
  texto: string;
}

export function NumeroRolante({ texto }: NumeroRolanteProps) {
  return (
    <span className={styles.number}>
      <AlgarismosRolantes digits={texto} />
    </span>
  );
}

const RODA = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];

const ATRASO_MAXIMO = 5;

function AlgarismosRolantes({ digits }: { digits: string }) {
  const chars = [...digits];

  return (
    <>
      <span className="visually-hidden">{digits}</span>

      <span className={juntarClasses('tabular', styles.digits, styles.roller)} aria-hidden="true">
        {chars.map((char, index) => {
          const key = chars.length - index;
          const digit = RODA.indexOf(char);

          if (digit < 0) {
            return (
              <span key={key} className={styles.separator}>
                {char}
              </span>
            );
          }

          return (
            <span key={key} className={styles.slot}>
              <span className={styles.ghost}>0</span>
              <span
                className={styles.wheel}
                style={{ '--digit': digit, '--order': Math.min(index, ATRASO_MAXIMO) } as CSSProperties}
              >
                {RODA.map((face) => (
                  <span key={face} className={styles.face}>
                    {face}
                  </span>
                ))}
              </span>
            </span>
          );
        })}
      </span>
    </>
  );
}
