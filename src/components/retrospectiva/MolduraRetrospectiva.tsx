import type { ReactNode } from 'react';
import { X } from 'lucide-react';
import { MarcaPrisma } from '@/components/comum/MarcaPrisma';
import { NOME_APLICACAO } from '@/constants/aplicacao';
import { juntarClasses } from '@/utils/juntarClasses';
import styles from './MolduraRetrospectiva.module.css';

interface MolduraRetrospectivaProps {
  ano: number;
  aoSair: () => void;
  acoes?: ReactNode;
  rolavel?: boolean;
  children: ReactNode;
}

export function MolduraRetrospectiva({ ano, aoSair, acoes, rolavel = false, children }: MolduraRetrospectivaProps) {
  return (
    <div className={juntarClasses(styles.tela, rolavel && styles.rolavel)}>
      <div className={styles.grade} aria-hidden="true" />
      <div className={styles.brilho} aria-hidden="true" />
      <header className={styles.topo}>
        <div className={styles.marca}>
          <span className={styles.logo}>
            <MarcaPrisma tamanho={22} />
          </span>
          <strong>{NOME_APLICACAO}</strong>
          <span className={styles.titulo}>— Retrospectiva de {ano}</span>
        </div>
        <div className={styles.acoes}>
          {acoes}
          <span className={styles.dicaSair} aria-hidden="true">
            Sair <kbd className={styles.tecla}>Esc</kbd>
          </span>
          <button type="button" className={juntarClasses(styles.fechar, 'botao-fechar')} onClick={aoSair} aria-label="Sair da retrospectiva">
            <X size={18} aria-hidden="true" />
          </button>
        </div>
      </header>
      {children}
    </div>
  );
}