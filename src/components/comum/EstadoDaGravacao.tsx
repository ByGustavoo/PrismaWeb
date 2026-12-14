import { Check } from 'lucide-react';
import { IndicadorGiratorio } from '@/components/ui/Carregamento';
import styles from './EstadoDaGravacao.module.css';

export type EstadoGravacao = 'parado' | 'salvando' | 'salvo';

export function EstadoDaGravacao({ estado }: { estado: EstadoGravacao }) {
  return (
    <span className={styles.saveState} aria-live="polite">
      {estado === 'salvando' ? (
        <>
          <IndicadorGiratorio tamanho={13} />
          Salvando
        </>
      ) : estado === 'salvo' ? (
        <>
          <Check size={14} strokeWidth={2.5} aria-hidden="true" />
          Alterações salvas
        </>
      ) : null}
    </span>
  );
}
