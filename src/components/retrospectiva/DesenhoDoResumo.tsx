import type { CSSProperties } from 'react';
import { corDaPaleta } from '@/constants/cores';
import type { MesRetrospectivaResponseDTO, RetrospectivaResponseDTO, TokenCor } from '@/types';
import { juntarClasses } from '@/utils/juntarClasses';
import { alturasDasBarras, caminhoDaSerie, pontosDaSerie } from './geometriaDosDesenhos';
import styles from './DesenhoDoResumo.module.css';

export type TipoDoDesenho = 'entrou' | 'saiu' | 'ficou' | 'melhor' | 'categoria' | 'patrimonio';

const LARGURA = 76;
const ALTURA = 26;
const ALTURA_MINIMA_DA_BARRA = 2;
const RAIO_DA_ROSCA = 11;
const LARGURA_DA_RETA = 40;

interface DesenhoDoResumoProps {
  tipo: TipoDoDesenho;
  dados: RetrospectivaResponseDTO;
  ordem: number;
}

export function DesenhoDoResumo({ tipo, dados, ordem }: DesenhoDoResumoProps) {
  const meses = dados.meses ?? [];
  if (meses.length < 2) return null;

  return (
    <span className={styles.desenho} style={{ '--ordem': ordem } as CSSProperties} aria-hidden="true">
      {tipo === 'entrou' ? <Serie valores={meses.map((mes) => mes.entrou)} tom="entrou" /> : null}
      {tipo === 'saiu' ? <Serie valores={meses.map((mes) => mes.saiu)} tom="saiu" /> : null}
      {tipo === 'patrimonio' ? <Reta inicio={meses[0]?.patrimonio ?? 0} fim={meses.at(-1)?.patrimonio ?? 0} /> : null}
      {tipo === 'ficou' ? <BarrasDoQueSobrou meses={meses} /> : null}
      {tipo === 'melhor' ? <BarrasDoMelhorMes meses={meses} melhor={dados.melhorMes?.mes} /> : null}
      {tipo === 'categoria' ? <Rosca participacao={dados.paraOndeFoi?.[0]?.participacao ?? 0} tokenCor={dados.paraOndeFoi?.[0]?.categoria.tokenCor} /> : null}
    </span>
  );
}

function Serie({ valores, tom }: { valores: number[]; tom: 'entrou' | 'saiu' }) {
  const caminho = caminhoDaSerie(valores, LARGURA, ALTURA);

  return (
    <svg className={juntarClasses(styles.serie, styles[tom])} width={LARGURA} height={ALTURA} viewBox={`-3 -3 ${LARGURA + 6} ${ALTURA + 6}`}>
      <path className={styles.trilha} d={caminho} pathLength={1} />
      <path className={styles.brilho} d={caminho} pathLength={1} />
    </svg>
  );
}

function Reta({ inicio, fim }: { inicio: number; fim: number }) {
  const [primeiro, ultimo] = pontosDaSerie([inicio, fim], LARGURA_DA_RETA, ALTURA);
  if (!primeiro || !ultimo) return null;
  const caminho = `M${primeiro.x},${primeiro.y} L${ultimo.x},${ultimo.y}`;

  return (
    <svg className={juntarClasses(styles.serie, styles.patrimonio)} width={LARGURA_DA_RETA} height={ALTURA} viewBox={`-3 -3 ${LARGURA_DA_RETA + 6} ${ALTURA + 6}`}>
      <path className={styles.trilha} d={caminho} pathLength={1} />
      <path className={styles.brilho} d={caminho} pathLength={1} />
      <circle className={styles.fim} cx={ultimo.x} cy={ultimo.y} r={3} />
    </svg>
  );
}

function BarrasDoQueSobrou({ meses }: { meses: MesRetrospectivaResponseDTO[] }) {
  const alturas = alturasDasBarras(
    meses.map((mes) => mes.sobrou),
    ALTURA,
    ALTURA_MINIMA_DA_BARRA,
  );

  return (
    <span className={styles.barras}>
      {meses.map((mes, indice) => (
        <span
          key={mes.mes}
          className={juntarClasses(styles.barra, styles.ondula, mes.sobrou < 0 && styles.barraNegativa)}
          style={{ height: alturas[indice], '--i': indice } as CSSProperties}
        />
      ))}
    </span>
  );
}

function BarrasDoMelhorMes({ meses, melhor }: { meses: MesRetrospectivaResponseDTO[]; melhor?: string }) {
  const alturas = alturasDasBarras(
    meses.map((mes) => Math.max(0, mes.sobrou)),
    ALTURA,
    ALTURA_MINIMA_DA_BARRA,
  );

  return (
    <span className={styles.barras}>
      {meses.map((mes, indice) => (
        <span
          key={mes.mes}
          className={juntarClasses(styles.barra, mes.mes === melhor ? styles.barraMelhor : styles.barraApagada)}
          style={{ height: alturas[indice], '--i': indice } as CSSProperties}
        />
      ))}
    </span>
  );
}

function Rosca({ participacao, tokenCor }: { participacao: number; tokenCor?: TokenCor }) {
  const centro = RAIO_DA_ROSCA + 3;

  return (
    <svg className={styles.rosca} width={centro * 2} height={centro * 2} viewBox={`0 0 ${centro * 2} ${centro * 2}`}>
      <circle className={styles.trilhaDaRosca} cx={centro} cy={centro} r={RAIO_DA_ROSCA} />
      <g className={styles.giro} style={{ transformOrigin: `${centro}px ${centro}px` }}>
        <circle
          className={styles.parteDaRosca}
          cx={centro}
          cy={centro}
          r={RAIO_DA_ROSCA}
          pathLength={100}
          strokeDasharray={`${Math.round(participacao * 100)} 100`}
          style={{ stroke: tokenCor ? corDaPaleta(tokenCor) : undefined }}
        />
      </g>
    </svg>
  );
}
