import { forwardRef, useId } from 'react';
import type { TextareaHTMLAttributes } from 'react';
import { juntarClasses } from '@/utils/juntarClasses';
import { RodapeCampo, RotuloCampo, idDescricaoCampo } from './PartesCampo';
import styles from './Campo.module.css';

interface AreaTextoProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  rotulo?: string;
  dica?: string;
  erro?: string;
  limiteCaracteres?: number;
}

export const AreaTexto = forwardRef<HTMLTextAreaElement, AreaTextoProps>(function Textarea(
  { rotulo, dica, erro, limiteCaracteres, className, id, rows = 3, required, ...rest },
  ref,
) {
  const generatedId = useId();
  const fieldId = id ?? generatedId;

  return (
    <div className={juntarClasses(styles.field, className)}>
      {rotulo ? <RotuloCampo rotulo={rotulo} required={required} htmlFor={fieldId} /> : null}

      <div className={juntarClasses(styles.control, styles.controlMultiline, erro && styles.controlError)}>
        <textarea
          ref={ref}
          id={fieldId}
          rows={rows}
          required={required}
          className={juntarClasses(styles.input, styles.textarea)}
          aria-invalid={erro ? true : undefined}
          aria-describedby={idDescricaoCampo(fieldId, erro, dica)}
          {...rest}
        />
      </div>

      <RodapeCampo campoId={fieldId} erro={erro} dica={dica} valor={rest.value} limiteCaracteres={limiteCaracteres} />
    </div>
  );
});
