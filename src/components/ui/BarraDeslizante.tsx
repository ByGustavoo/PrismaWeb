import { useRef, useState } from 'react';
import type { CSSProperties, KeyboardEvent, PointerEvent } from 'react';
import { juntarClasses } from '@/utils/juntarClasses';
import { valorNaPosicao, valorPelaTecla } from './passosDaBarra';
import styles from './BarraDeslizante.module.css';

interface BarraDeslizanteProps {
  valor: number;
  minimo: number;
  maximo: number;
  passo: number;
  rotulo: string;
  textoDoValor: string;
  onChange: (valor: number) => void;
  aoSoltar: () => void;
  disabled?: boolean;
  progresso?: number;
  className?: string;
}

export function BarraDeslizante({
  valor,
  minimo,
  maximo,
  passo,
  rotulo,
  textoDoValor,
  onChange,
  aoSoltar,
  disabled = false,
  progresso = 1,
  className,
}: BarraDeslizanteProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = useState(false);
  const faixa = { minimo, maximo, passo };

  const irPara = (proximo: number) => {
    if (proximo !== valor) onChange(proximo);
  };

  const seguirPonteiro = (event: PointerEvent) => {
    const track = trackRef.current;
    if (!track) return;
    const rect = track.getBoundingClientRect();
    irPara(valorNaPosicao((event.clientX - rect.left) / rect.width, faixa));
  };

  const comecar = (event: PointerEvent<HTMLDivElement>) => {
    if (disabled || event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    setDragging(true);
    seguirPonteiro(event);
  };

  const terminar = () => {
    if (!dragging) return;
    setDragging(false);
    aoSoltar();
  };

  const usarTeclado = (event: KeyboardEvent) => {
    if (disabled) return;
    const proximo = valorPelaTecla(event.key, valor, faixa);
    if (proximo === null) return;
    event.preventDefault();
    irPara(proximo);
  };

  return (
    <div
      role="slider"
      tabIndex={disabled ? -1 : 0}
      aria-label={rotulo}
      aria-valuemin={minimo}
      aria-valuemax={maximo}
      aria-valuenow={valor}
      aria-valuetext={textoDoValor}
      aria-disabled={disabled}
      data-arrastando={dragging}
      data-chegando={progresso < 1}
      className={juntarClasses(styles.slider, className)}
      style={{ '--parte': ((valor - minimo) / (maximo - minimo)) * progresso } as CSSProperties}
      onPointerDown={comecar}
      onPointerMove={dragging ? seguirPonteiro : undefined}
      onPointerUp={terminar}
      onPointerCancel={terminar}
      onKeyDown={usarTeclado}
    >
      <div ref={trackRef} className={styles.track}>
        <span className={styles.fill} />
        <span className={styles.thumb}>
          <span className={styles.balloon} aria-hidden="true">
            {textoDoValor}
          </span>
        </span>
      </div>
    </div>
  );
}
