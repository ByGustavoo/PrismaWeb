import { useMemo, useState } from 'react';
import { CircleAlert, CircleCheck, CircleX, Wallet } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ValorMonetario } from '@/components/comum';
import { useTelas } from '@/providers/ProvedorTelas';
import { caminhos } from '@/routes/caminhos';
import type { SimulacaoResponseDTO } from '@/types';
import { juntarClasses } from '@/utils/juntarClasses';
import { respostaDaCompra } from './resposta';
import type { RespostaCompra, TomResposta } from './resposta';
import styles from './RespostaDaSimulacao.module.css';

interface TrocaDeResposta {
  atual: RespostaCompra;
  saindo: RespostaCompra | null;
}

const iconeDoTom: Record<TomResposta, LucideIcon> = {
  positive: CircleCheck,
  warning: CircleAlert,
  negative: CircleX,
  neutral: Wallet,
};

function ConteudoDaResposta({ resposta, saindo = false }: { resposta: RespostaCompra; saindo?: boolean }) {
  const { titulo, tom, texto, verPrevisao } = resposta;
  const { estaOculto } = useTelas();
  const Icone = iconeDoTom[tom];
  const Titulo = saindo ? 'p' : 'h2';

  return (
    <>
      <span key={tom} className={styles.seal} aria-hidden="true">
        <Icone size={26} strokeWidth={1.9} />
      </span>
      <div key={titulo} className={styles.text}>
        <Titulo className={styles.title}>{titulo}</Titulo>
        <p className={styles.description}>
          {texto.map((trecho, indice) =>
            typeof trecho === 'number' ? (
              <ValorMonetario key={indice} className={styles.amount} valor={trecho} />
            ) : (
              <span key={indice}>{trecho}</span>
            ),
          )}
          {verPrevisao && !saindo && !estaOculto(caminhos.previsao) ? (
            <>
              {' '}
              <Link className={styles.link} to={caminhos.previsao}>
                Ver na previsão
              </Link>
            </>
          ) : null}
        </p>
      </div>
    </>
  );
}

export function RespostaDaSimulacao({ simulacao }: { simulacao: SimulacaoResponseDTO }) {
  const resposta = useMemo(() => respostaDaCompra(simulacao), [simulacao]);
  const [troca, setTroca] = useState<TrocaDeResposta>({ atual: resposta, saindo: null });

  if (troca.atual !== resposta) {
    setTroca({ atual: resposta, saindo: troca.atual.titulo === resposta.titulo ? troca.saindo : troca.atual });
  }

  return (
    <div className={styles.frame}>
      <div className={styles.answer} data-tom={resposta.tom} role="status">
        <ConteudoDaResposta resposta={resposta} />
      </div>
      {troca.saindo ? (
        <div
          key={troca.saindo.titulo}
          className={juntarClasses(styles.answer, styles.leaving)}
          data-tom={troca.saindo.tom}
          aria-hidden="true"
          onAnimationEnd={(event) => {
            if (event.target === event.currentTarget) setTroca((atual) => ({ ...atual, saindo: null }));
          }}
        >
          <ConteudoDaResposta resposta={troca.saindo} saindo />
        </div>
      ) : null}
    </div>
  );
}
