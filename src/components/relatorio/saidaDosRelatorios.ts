const SAIDA_DO_ROTULO_MS = 140;
const PASSO_DOS_ROTULOS_MS = 14;
const RECOLHER_FAIXAS_MS = 260;
const ATRASO_DAS_FAIXAS_MS = 40;
const SAIDA_DO_BLOCO_MS = 220;
const ATRASO_DOS_BLOCOS_MS = 120;
const PASSO_DOS_BLOCOS_MS = 30;
const SAIDA_DO_CABECALHO_MS = 160;
const CURVA_DE_SAIDA = 'cubic-bezier(0.4, 0, 1, 1)';

function apagarRotulosDoMapa(copia: HTMLElement): number {
  const rotulos = [...copia.querySelectorAll<HTMLElement>('[data-saida-mapa="rotulo"]')].reverse();
  rotulos.forEach((rotulo, indice) => {
    rotulo.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: SAIDA_DO_ROTULO_MS,
      delay: indice * PASSO_DOS_ROTULOS_MS,
      easing: CURVA_DE_SAIDA,
      fill: 'forwards',
    });
  });
  return rotulos.length > 0 ? (rotulos.length - 1) * PASSO_DOS_ROTULOS_MS + SAIDA_DO_ROTULO_MS : 0;
}

function recolherFaixasDoMapa(copia: HTMLElement): number {
  const faixas = copia.querySelectorAll<SVGElement>('[data-saida-mapa="faixas"], [data-saida-mapa="nos"]');
  faixas.forEach((grupo) => {
    grupo.animate([{ clipPath: 'inset(0 0 0 0)' }, { clipPath: 'inset(0 0 0 100%)' }], {
      duration: RECOLHER_FAIXAS_MS,
      delay: ATRASO_DAS_FAIXAS_MS,
      easing: CURVA_DE_SAIDA,
      fill: 'forwards',
    });
  });
  return faixas.length > 0 ? ATRASO_DAS_FAIXAS_MS + RECOLHER_FAIXAS_MS : 0;
}

function descerBlocos(copia: HTMLElement): number {
  const convite = copia.querySelector('[data-saida="convite"]');
  const blocos = [...(convite ? [convite] : []), ...(copia.querySelector('[data-saida="blocos"]')?.children ?? [])];
  blocos.forEach((bloco, indice) => {
    bloco.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(10px)' }], {
      duration: SAIDA_DO_BLOCO_MS,
      delay: ATRASO_DOS_BLOCOS_MS + indice * PASSO_DOS_BLOCOS_MS,
      easing: CURVA_DE_SAIDA,
      fill: 'forwards',
    });
  });
  return blocos.length > 0 ? ATRASO_DOS_BLOCOS_MS + (blocos.length - 1) * PASSO_DOS_BLOCOS_MS + SAIDA_DO_BLOCO_MS : 0;
}

export function saidaDosRelatorios(copia: HTMLElement): number {
  copia.firstElementChild?.animate([{ opacity: 1 }, { opacity: 0 }], { duration: SAIDA_DO_CABECALHO_MS, fill: 'forwards' });
  return Math.max(apagarRotulosDoMapa(copia), recolherFaixasDoMapa(copia), descerBlocos(copia), SAIDA_DO_CABECALHO_MS);
}
