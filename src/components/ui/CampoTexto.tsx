import { forwardRef, useId } from 'react';
import type { InputHTMLAttributes } from 'react';
import type { LucideIcon } from 'lucide-react';
import { juntarClasses } from '@/utils/juntarClasses';
import { RodapeCampo, RotuloCampo, idDescricaoCampo } from './PartesCampo';
import styles from './Campo.module.css';

export interface CampoTextoProps extends InputHTMLAttributes<HTMLInputElement> {
  rotulo?: string;
  dica?: string;
  erro?: string;
  icone?: LucideIcon;
  prefixo?: string;
  limiteCaracteres?: number;
  tamanho?: 'sm' | 'md';
}

export const CampoTexto = forwardRef<HTMLInputElement, CampoTextoProps>(function Input(
  { rotulo, dica, erro, icone: Icon, prefixo, limiteCaracteres, tamanho = 'md', className, id, required, ...rest },
  ref,
) {
  const generatedId = useId();
  const inputId = id ?? generatedId;

  return (
    <div className={juntarClasses(styles.field, className)}>
      {rotulo ? <RotuloCampo rotulo={rotulo} required={required} htmlFor={inputId} /> : null}

      <div className={juntarClasses(styles.control, tamanho === 'sm' && styles.controlSm, erro && styles.controlError)}>
        {Icon ? <Icon className={styles.icon} size={16} strokeWidth={2} /> : null}
        {prefixo ? (
          <span className={styles.prefix} aria-hidden="true">
            {prefixo}
          </span>
        ) : null}
        <input
          ref={ref}
          id={inputId}
          className={styles.input}
          required={required}
          aria-invalid={erro ? true : undefined}
          aria-describedby={idDescricaoCampo(inputId, erro, dica)}
          {...rest}
        />
      </div>

      <RodapeCampo campoId={inputId} erro={erro} dica={dica} valor={rest.value} limiteCaracteres={limiteCaracteres} />
    </div>
  );
});
