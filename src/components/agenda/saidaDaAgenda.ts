const PASSO_DA_ONDA_MS = 5;
const SAIDA_DO_DIA_MS = 130;
const SAIDA_DO_PAINEL_MS = 180;
const SAIDA_DO_CABECALHO_MS = 160;
const FOLGA_DO_FIM_MS = 20;
const CURVA_DE_SAIDA = 'cubic-bezier(0.4, 0, 1, 1)';

function ordemDoDia(dia: HTMLElement): number {
  return Number(dia.style.getPropertyValue('--ordem')) || 0;
}

function recolherOsDias(copia: HTMLElement): number {
  const dias = [...copia.querySelectorAll<HTMLElement>('[role="gridcell"]')];
  const ultima = Math.max(0, ...dias.map(ordemDoDia));

  dias.forEach((dia) => {
    dia.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(6px) scale(0.96)' }], {
      duration: SAIDA_DO_DIA_MS,
      delay: (ultima - ordemDoDia(dia)) * PASSO_DA_ONDA_MS,
      easing: CURVA_DE_SAIDA,
      fill: 'forwards',
    });
  });

  return dias.length > 0 ? ultima * PASSO_DA_ONDA_MS + SAIDA_DO_DIA_MS : 0;
}

export function saidaDaAgenda(copia: HTMLElement): number {
  const duracaoDosDias = recolherOsDias(copia);

  copia.querySelector('[data-saida="painel"]')?.animate(
    [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateX(14px)' }],
    { duration: SAIDA_DO_PAINEL_MS, easing: CURVA_DE_SAIDA, fill: 'forwards' },
  );
  copia.firstElementChild?.animate([{ opacity: 1 }, { opacity: 0 }], { duration: SAIDA_DO_CABECALHO_MS, fill: 'forwards' });

  return Math.max(duracaoDosDias, SAIDA_DO_PAINEL_MS) + FOLGA_DO_FIM_MS;
}
