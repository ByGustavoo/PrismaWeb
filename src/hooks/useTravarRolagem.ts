import { useEffect } from 'react';

export function useTravarRolagem(locked: boolean): void {
  useEffect(() => {
    if (!locked) return;
    const raiz = document.documentElement;
    const temBarra = window.innerWidth > raiz.clientWidth;
    const previous = document.body.style.overflow;
    const previousGutter = raiz.style.scrollbarGutter;
    if (temBarra) raiz.style.scrollbarGutter = 'stable';
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
      raiz.style.scrollbarGutter = previousGutter;
    };
  }, [locked]);
}
