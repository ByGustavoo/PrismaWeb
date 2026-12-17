const ATRIBUTO_DE_ESPERA = 'animacoesEmEspera';
const esperas = new WeakMap<HTMLElement, number>();

export function segurarAnimacoes(palco: HTMLElement, espera: number): void {
  window.clearTimeout(esperas.get(palco));
  palco.dataset[ATRIBUTO_DE_ESPERA] = '';
  const soltar = () => {
    delete palco.dataset[ATRIBUTO_DE_ESPERA];
    esperas.delete(palco);
  };
  esperas.set(palco, window.setTimeout(soltar, espera));
}
