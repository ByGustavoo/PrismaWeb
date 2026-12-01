import { LIMIAR_CONTADOR_CARACTERES } from '@/constants/validacao';
import { juntarClasses } from '@/utils/juntarClasses';
import { tamanhoTexto } from '@/utils/validacao';
import styles from './Campo.module.css';

interface RotuloCampoProps {
  rotulo: string;
  required?: boolean;
  htmlFor?: string;
  id?: string;
}

interface MensagemCampoProps {
  campoId: string;
  erro?: string;
  dica?: string;
}

interface RodapeCampoProps extends MensagemCampoProps {
  valor: unknown;
  limiteCaracteres?: number;
}

interface ContadorCaracteres {
  length: number;
  limit: number;
  over: boolean;
}

function contadorDeCaracteres(valor: unknown, limiteCaracteres?: number): ContadorCaracteres | null {
  const length = typeof valor === 'string' ? tamanhoTexto(valor) : 0;
  if (limiteCaracteres === undefined || length < limiteCaracteres * LIMIAR_CONTADOR_CARACTERES) return null;
  return { length, limit: limiteCaracteres, over: length > limiteCaracteres };
}

export function idDescricaoCampo(campoId: string, erro?: string, dica?: string): string | undefined {
  if (erro) return `${campoId}-error`;
  return dica ? `${campoId}-hint` : undefined;
}

export function RotuloCampo({ rotulo, required = false, htmlFor, id }: RotuloCampoProps) {
  const obrigatorio = required ? (
    <span className={styles.required} aria-hidden="true">
      *
    </span>
  ) : null;

  if (htmlFor !== undefined) {
    return (
      <label className={styles.label} htmlFor={htmlFor}>
        {rotulo}
        {obrigatorio}
      </label>
    );
  }

  return (
    <span className={styles.label} id={id}>
      {rotulo}
      {obrigatorio}
    </span>
  );
}

export function MensagemCampo({ campoId, erro, dica }: MensagemCampoProps) {
  if (erro) {
    return (
      <p className={styles.error} id={`${campoId}-error`}>
        {erro}
      </p>
    );
  }

  if (dica) {
    return (
      <p className={styles.hint} id={`${campoId}-hint`}>
        {dica}
      </p>
    );
  }

  return null;
}

export function RodapeCampo({ campoId, erro, dica, valor, limiteCaracteres }: RodapeCampoProps) {
  const counter = contadorDeCaracteres(valor, limiteCaracteres);
  const message = <MensagemCampo campoId={campoId} erro={erro} dica={dica} />;

  if (!counter) return message;

  return (
    <div className={styles.foot}>
      {message}
      <span className={juntarClasses(styles.counter, counter.over && styles.counterOver, 'tabular')} aria-hidden="true">
        {counter.length}/{counter.limit}
      </span>
    </div>
  );
}
