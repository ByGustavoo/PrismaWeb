import { useId, useLayoutEffect, useRef, useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import type { MesRetrospectivaResponseDTO } from '@/types';
import { juntarClasses } from '@/utils/juntarClasses';
import styles from './LinhaDoAno.module.css';

type SerieDaLinha = 'saldo' | 'patrimonio';

interface MarcoDaLinha {
  indice: number;
  titulo: string;
  nota: string;
}

export interface ConfiguracaoDaLinha {
  serie: SerieDaLinha;
  destaque?: number;
  ponto?: { indice: number; fracao: number };
  rotulo?: ReactNode;
  tomDoRotulo?: 'positive' | 'negative';
  legenda?: ReactNode;
  esmaecida?: boolean;
  marcarMeses?: boolean;
  acenderMeses?: boolean;
  fim?: ReactNode;
  marcos?: MarcoDaLinha[];
}

interface LinhaDoAnoProps extends ConfiguracaoDaLinha {
  meses: MesRetrospectivaResponseDTO[];
  desenhar?: boolean;
  className?: string;
}

const ALTURA_DOS_MESES = 46;
const FOLGA_DE_CIMA = 56;

export function LinhaDoAno({
  meses,
  serie,
  destaque,
  ponto,
  rotulo,
  tomDoRotulo,
  legenda,
  esmaecida = false,
  marcarMeses = false,
  acenderMeses = false,
  fim,
  marcos,
  desenhar = false,
  className,
}: LinhaDoAnoProps) {
  const id = useId().replace(/:/g, '');
  const [raiz, tamanho] = useTamanho();
  const geometria = tamanho.largura > 0 ? geometriaDaLinha(meses, serie, tamanho) : null;
  const marcado = geometria ? pontoMarcado(geometria, destaque, ponto) : null;

  return (
    <div ref={raiz} className={juntarClasses(styles.linha, esmaecida && styles.esmaecida, className)} aria-hidden="true">
      {geometria ? (
        <svg width={tamanho.largura} height={tamanho.altura} className={juntarClasses(desenhar && styles.desenhar)}>
          <defs>
            <linearGradient id={`area-${id}`} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" stopColor="var(--chart-1)" stopOpacity="0.28" />
              <stop offset="1" stopColor="var(--chart-1)" stopOpacity="0" />
            </linearGradient>
            <filter id={`brilho-${id}`} x="-5%" y="-30%" width="110%" height="160%">
              <feGaussianBlur stdDeviation="6" />
            </filter>
          </defs>

          {meses.map((mes, indice) => (
            <line
              key={`grade-${mes.mes}`}
              className={styles.grade}
              x1={geometria.x(indice)}
              x2={geometria.x(indice)}
              y1={FOLGA_DE_CIMA / 2}
              y2={geometria.base}
            />
          ))}

          <path className={styles.area} d={geometria.area} fill={`url(#area-${id})`} />
          <path className={styles.halo} d={geometria.curva} filter={`url(#brilho-${id})`} />
          <path className={styles.curva} d={geometria.curva} pathLength={1} />
          <circle className={styles.fim} cx={geometria.ultimo.x} cy={geometria.ultimo.y} r={6} />

          {meses.map((mes, indice) => (
            <text
              key={`rotulo-${mes.mes}`}
              className={juntarClasses(styles.mes, indice === destaque && styles.mesAtivo, acenderMeses && styles.mesAcendendo)}
              x={geometria.x(indice)}
              y={tamanho.altura - 16}
              textAnchor="middle"
              style={{ '--i': indice } as CSSProperties}
            >
              {mes.rotulo}
            </text>
          ))}
        </svg>
      ) : null}

      {marcado ? (
        <div
          className={juntarClasses(styles.marca, !marcado.visivel && styles.marcaOculta)}
          style={{ '--x': `${marcado.x}px`, '--y': `${marcado.y}px` } as CSSProperties}
        >
          <span className={styles.anel} />
          {rotulo ? <span className={juntarClasses(styles.rotulo, tomDoRotulo && styles[tomDoRotulo])}>{rotulo}</span> : null}
        </div>
      ) : null}

      {geometria && marcarMeses ? <PontosDosMeses pontos={geometria.pontos.slice(0, -1)} /> : null}

      {geometria && fim ? (
        <div className={styles.fimDaLinha} style={{ '--x': `${geometria.ultimo.x}px`, '--y': `${geometria.ultimo.y}px` } as CSSProperties}>
          {fim}
        </div>
      ) : null}

      {geometria && marcos?.length ? <MarcosDaLinha marcos={marcos} pontos={geometria.pontos} /> : null}

      {legenda ? (
        <p className={styles.legenda} style={geometria ? ({ '--x-legenda': `${geometria.x(0)}px` } as CSSProperties) : undefined}>
          {legenda}
        </p>
      ) : null}
    </div>
  );
}

function PontosDosMeses({ pontos }: { pontos: { x: number; y: number }[] }) {
  return (
    <>
      {pontos.map((ponto, indice) => (
        <span
          key={indice}
          className={styles.pontoDoMes}
          style={{ '--x': `${ponto.x}px`, '--y': `${ponto.y}px`, '--i': indice } as CSSProperties}
        />
      ))}
    </>
  );
}

function MarcosDaLinha({ marcos, pontos }: { marcos: MarcoDaLinha[]; pontos: { x: number; y: number }[] }) {
  return (
    <>
      {marcos.map((marco, ordem) => {
        const ponto = pontos[marco.indice];
        if (!ponto) return null;
        return (
          <div key={marco.indice} className={styles.marco} style={{ '--x': `${ponto.x}px`, '--y': `${ponto.y}px`, '--i': ordem } as CSSProperties}>
            <span className={styles.haste} />
            <span className={styles.pontoDoMarco} />
            <span className={styles.rotuloDoMarco}>
              <strong>{marco.titulo}</strong>
              <span>{marco.nota}</span>
            </span>
          </div>
        );
      })}
    </>
  );
}

interface Tamanho {
  largura: number;
  altura: number;
}

function useTamanho() {
  const raiz = useRef<HTMLDivElement>(null);
  const [tamanho, setTamanho] = useState<Tamanho>({ largura: 0, altura: 0 });

  useLayoutEffect(() => {
    const elemento = raiz.current;
    if (!elemento) return;

    const medir = () => setTamanho({ largura: elemento.clientWidth, altura: elemento.clientHeight });
    medir();

    const observador = new ResizeObserver(medir);
    observador.observe(elemento);
    return () => observador.disconnect();
  }, []);

  return [raiz, tamanho] as const;
}

interface Geometria {
  x: (indice: number) => number;
  y: (valor: number) => number;
  pontos: { x: number; y: number }[];
  passo: number;
  base: number;
  curva: string;
  area: string;
  ultimo: { x: number; y: number };
}

function geometriaDaLinha(meses: MesRetrospectivaResponseDTO[], serie: SerieDaLinha, { largura, altura }: Tamanho): Geometria {
  const valores = meses.map((mes) => mes[serie]);
  const minimo = Math.min(0, ...valores);
  const maximo = Math.max(...valores, 1) * 1.08;
  const base = altura - ALTURA_DOS_MESES;
  const passo = largura / Math.max(meses.length, 1);
  const x = (indice: number) => passo * (indice + 0.5);
  const y = (valor: number) => base - ((valor - minimo) / (maximo - minimo)) * (base - FOLGA_DE_CIMA);
  const pontos = valores.map((valor, indice) => ({ x: x(indice), y: y(valor) }));
  const curva = caminhoSuave(pontos);
  const primeiro = pontos[0] ?? { x: 0, y: base };
  const ultimo = pontos[pontos.length - 1] ?? primeiro;

  return {
    x,
    y,
    pontos,
    passo,
    base,
    curva,
    area: `${curva} L${ultimo.x},${base} L${primeiro.x},${base} Z`,
    ultimo,
  };
}

function caminhoSuave(pontos: { x: number; y: number }[]): string {
  return pontos
    .map((ponto, indice) => {
      if (indice === 0) return `M${ponto.x},${ponto.y}`;
      const anterior = pontos[indice - 1] ?? ponto;
      const meio = (anterior.x + ponto.x) / 2;
      return `C${meio},${anterior.y} ${meio},${ponto.y} ${ponto.x},${ponto.y}`;
    })
    .join(' ');
}

function pontoMarcado(geometria: Geometria, destaque: number | undefined, ponto: ConfiguracaoDaLinha['ponto']) {
  if (ponto) return { ...pontoNoDia(geometria, ponto.indice, ponto.fracao), visivel: true };

  const alvo = geometria.pontos[destaque ?? 0];
  if (!alvo) return null;

  return { x: alvo.x, y: alvo.y, visivel: destaque !== undefined };
}

function pontoNoDia(geometria: Geometria, indice: number, fracao: number) {
  const x = geometria.passo * (indice + fracao);
  const antes = fracao < 0.5 ? geometria.pontos[indice - 1] : geometria.pontos[indice];
  const depois = fracao < 0.5 ? geometria.pontos[indice] : geometria.pontos[indice + 1];

  if (!antes || !depois) {
    const proprio = geometria.pontos[indice] ?? geometria.ultimo;
    return { x, y: proprio.y };
  }

  const peso = (x - antes.x) / (depois.x - antes.x);
  const suave = peso * peso * (3 - 2 * peso);
  return { x, y: antes.y + (depois.y - antes.y) * suave };
}