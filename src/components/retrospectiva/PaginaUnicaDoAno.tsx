import { useEffect } from 'react';
import type { IdCenaRetrospectiva } from '@/constants/retrospectiva/retrospectiva';
import type { RetrospectivaResponseDTO } from '@/types';
import { CenaRetrospectiva, linhaDaCena } from './CenaRetrospectiva';
import { LinhaDoAno } from './LinhaDoAno';
import { MolduraRetrospectiva } from './MolduraRetrospectiva';
import styles from './PaginaUnicaDoAno.module.css';

interface PaginaUnicaDoAnoProps {
  dados: RetrospectivaResponseDTO;
  cenas: IdCenaRetrospectiva[];
  aoSair: () => void;
  aoVerRelatorios: () => void;
}

const CENAS_COM_LINHA: IdCenaRetrospectiva[] = ['abertura', 'melhorMes', 'diaMaisCaro', 'patrimonio'];

export function PaginaUnicaDoAno({ dados, cenas, aoSair, aoVerRelatorios }: PaginaUnicaDoAnoProps) {
  useEscapeParaSair(aoSair);

  return (
    <MolduraRetrospectiva ano={dados.ano} aoSair={aoSair} rolavel>
      <main id="conteudo" tabIndex={-1} className={styles.pagina}>
        {cenas.map((cena, indice) => (
          <section key={cena} className={styles.secao} aria-labelledby={`cena-${cena}`}>
            <CenaRetrospectiva
              cena={cena}
              dados={dados}
              posicao={indice + 1}
              total={cenas.length}
              idTitulo={`cena-${cena}`}
              avancaSozinha={false}
              aoVerDeNovo={() => window.scrollTo({ top: 0 })}
              aoVerRelatorios={aoVerRelatorios}
            />
            {CENAS_COM_LINHA.includes(cena) ? (
              <div className={styles.linha}>
                <LinhaDoAno meses={dados.meses ?? []} {...linhaDaCena(cena, dados)} esmaecida={false} />
              </div>
            ) : null}
          </section>
        ))}
      </main>
    </MolduraRetrospectiva>
  );
}

function useEscapeParaSair(aoSair: () => void) {
  useEffect(() => {
    const aoTeclar = (evento: KeyboardEvent) => {
      if (evento.key === 'Escape') aoSair();
    };

    window.addEventListener('keydown', aoTeclar);
    return () => window.removeEventListener('keydown', aoTeclar);
  }, [aoSair]);
}