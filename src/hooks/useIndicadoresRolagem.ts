import { useCallback, useEffect, useRef, useState } from 'react';
import type { DependencyList } from 'react';

interface IndicadoresRolagem {
  rolavel: boolean;
  acima: boolean;
  abaixo: boolean;
}

function medirIndicadores(element: HTMLElement): IndicadoresRolagem {
  return {
    rolavel: element.scrollHeight > element.clientHeight + 1,
    acima: element.scrollTop > 1,
    abaixo: element.scrollTop + element.clientHeight < element.scrollHeight - 1,
  };
}

function mesmosIndicadores(a: IndicadoresRolagem, b: IndicadoresRolagem): boolean {
  return a.rolavel === b.rolavel && a.acima === b.acima && a.abaixo === b.abaixo;
}

export function useIndicadoresRolagem<T extends HTMLElement>(
  dependencias: DependencyList,
  aoMedir?: (elemento: T) => void,
) {
  const ref = useRef<T>(null);
  const aoMedirRef = useRef(aoMedir);
  aoMedirRef.current = aoMedir;
  const [indicadores, setIndicadores] = useState<IndicadoresRolagem>({ rolavel: false, acima: false, abaixo: false });

  const medir = useCallback(() => {
    const element = ref.current;
    if (!element) return;

    aoMedirRef.current?.(element);

    const next = medirIndicadores(element);
    setIndicadores((current) => (mesmosIndicadores(current, next) ? current : next));
  }, []);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    const observer = new ResizeObserver(medir);
    observer.observe(element);
    Array.from(element.children).forEach((child) => observer.observe(child));
    medir();
    return () => observer.disconnect();
  }, [medir, ...dependencias]);

  return { ref, medir, ...indicadores };
}
