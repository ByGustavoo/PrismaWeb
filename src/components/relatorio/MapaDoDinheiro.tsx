import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties, RefObject } from 'react';
import { Link } from 'react-router-dom';
import { ValorMonetario } from '@/components/comum';
import { CabecalhoPainel, CorpoPainel, Painel } from '@/components/ui';
import { useEhCompacto } from '@/hooks/useConsultaMidia';
import { useTelas } from '@/providers/ProvedorTelas';
import { caminhos, PARAMETRO_CATEGORIA, PARAMETRO_DATA_FINAL, PARAMETRO_DATA_INICIAL } from '@/routes/caminhos';
import type { RelatorioResponseDTO } from '@/types';
import { formatarMoeda, formatarPercentual } from '@/utils/formatacao';
import { juntarClasses } from '@/utils/juntarClasses';
import { caminhoDaFaixa, geometriaDoMapa, montarMapaDoDinheiro } from './montagemDoMapa';
import type { GeometriaDoMapa, MapaDoDinheiro as Mapa, MedidasDoMapa, NoMapa, NoPosicionado } from './montagemDoMapa';
import styles from './MapaDoDinheiro.module.css';

const LARGURA_NO = 14;
const LARGURA_ROTULOS_ENTRADAS = 176;
const LARGURA_ROTULOS_SAIDAS = 330;
const AFASTAMENTO_ROTULO = 12;
const PARTE_VISIVEL_PARA_CHEGAR = 0.25;
const MEDIDAS: MedidasDoMapa = {
  alturaAlvo: 440,
  vaoEntradas: 24,
  folgaSaidas: 12,
  linhaMinimaSaidas: 58,
  vaoAntesDoQueFicou: 20,
  alturaMinimaNo: 3,
  distanciaRotulosEntradas: 46,
};

type Lado = 'entradas' | 'saidas';
type Chegada = 'esperando' | 'chegando';

interface MapaDoDinheiroProps {
  dados: RelatorioResponseDTO;
}

interface RotuloProps {
  no: NoMapa;
  lado: Lado;
  destino: string | null;
  ativo: string | null;
  aoAtivar: (id: string | null) => void;
  style?: CSSProperties;
}

interface Colunas {
  entradas: number;
  centro: number;
  saidas: number;
}

function parteDoTotal(participacao: number): string {
  const percentual = participacao * 100;
  if (percentual > 0 && percentual < 0.1) return '< 0,1%';
  return formatarPercentual(percentual, percentual >= 10 ? 0 : 1);
}

function corDaParte(no: NoMapa): string {
  if (no.tipo === 'sobrou') return 'var(--positive)';
  if (no.tipo === 'saiuDoSaldo') return 'var(--negative)';
  if (no.tipo === 'outras' || no.tipo === 'semCategoria') return 'var(--text-muted)';
  return no.cor;
}

function descricaoDoNo(no: NoMapa, destino: string | null): string {
  const outras = no.itens?.map((item) => `${item.nome} ${formatarMoeda(item.valor)}`).join(', ');
  const resumo = `${no.nome}: ${parteDoTotal(no.participacao)} do total, ${formatarMoeda(no.valor)}${outras ? `, com ${outras}` : ''}.`;
  if (!destino) return resumo;
  return `${resumo} ${no.categoria ? 'Ver os lançamentos.' : 'Ver os investimentos.'}`;
}

function destinoSemFiltro(no: NoMapa, dados: RelatorioResponseDTO): string | null {
  if (no.tipo === 'investido' || no.tipo === 'resgatado') return caminhos.investimentos;
  if (!no.categoria) return null;
  const tela = no.categoria.tipo === 'RECEITA' ? caminhos.receitas : caminhos.despesas;
  const parametros = new URLSearchParams({
    [PARAMETRO_CATEGORIA]: no.categoria.id,
    [PARAMETRO_DATA_INICIAL]: dados.dataInicial,
    [PARAMETRO_DATA_FINAL]: dados.dataFinal,
  });
  return `${tela}?${parametros.toString()}`;
}

function useDestinoDoNo(dados: RelatorioResponseDTO) {
  const { estaOculto } = useTelas();
  return (no: NoMapa): string | null => {
    const destino = destinoSemFiltro(no, dados);
    return destino && !estaOculto(destino) ? destino : null;
  };
}

function ConteudoDaEntrada({ no }: { no: NoMapa }) {
  return (
    <>
      <span className={styles.nome}>{no.nome}</span>
      <span className={styles.numeros}>
        <ValorMonetario valor={no.valor} tamanho="sm" className={styles.valor} />
        <span className={styles.travessao} aria-hidden="true">
          —
        </span>
        <span className={styles.parteDaEntrada}>{parteDoTotal(no.participacao)}</span>
      </span>
    </>
  );
}

function ConteudoDaSaida({ no }: { no: NoMapa }) {
  return (
    <>
      <span className={styles.parte} style={{ color: corDaParte(no) }}>
        {parteDoTotal(no.participacao)}
      </span>
      <span className={styles.nome}>{no.nome}</span>
      <span className={styles.travessao} aria-hidden="true">
        —
      </span>
      <ValorMonetario valor={no.valor} tamanho="sm" tom="muted" className={styles.valorDaSaida} />
    </>
  );
}

function ConteudoDoRotulo({ no, lado }: { no: NoMapa; lado: Lado }) {
  return lado === 'entradas' ? <ConteudoDaEntrada no={no} /> : <ConteudoDaSaida no={no} />;
}

function RotuloDoNo({ no, lado, destino, ativo, aoAtivar, style }: RotuloProps) {
  const classe = juntarClasses(styles.rotulo, styles[`rotulo-${lado}`], ativo && ativo !== no.id ? styles.apagado : undefined);
  const eventos = {
    onPointerEnter: () => aoAtivar(no.id),
    onPointerLeave: () => aoAtivar(null),
    onFocus: () => aoAtivar(no.id),
    onBlur: () => aoAtivar(null),
    'data-saida-mapa': 'rotulo',
  };
  const conteudo = <ConteudoDoRotulo no={no} lado={lado} />;

  if (destino) {
    return (
      <Link to={destino} className={juntarClasses(classe, styles.link)} style={style} aria-label={descricaoDoNo(no, destino)} {...eventos}>
        {conteudo}
      </Link>
    );
  }

  if (no.itens) {
    return (
      <button type="button" className={juntarClasses(classe, styles.link)} style={style} aria-label={descricaoDoNo(no, null)} {...eventos}>
        {conteudo}
      </button>
    );
  }

  return (
    <div className={classe} style={style} {...eventos}>
      <span className="visually-hidden">{descricaoDoNo(no, null)}</span>
      <span aria-hidden="true" className={styles.conteudoVisual}>
        {conteudo}
      </span>
    </div>
  );
}

function ListaDeOutras({ no, topo, esquerda, acima }: { no: NoPosicionado; topo: number; esquerda: number; acima: boolean }) {
  return (
    <div className={juntarClasses(styles.outras, acima ? styles.outrasAcima : undefined)} style={{ top: topo, left: esquerda }} aria-hidden="true">
      <span className={styles.outrasTitulo}>Menos de 5% cada</span>
      <ul className={styles.outrasLista}>
        {no.itens?.map((item) => (
          <li key={item.id}>
            <span>{item.nome}</span>
            <ValorMonetario valor={item.valor} tamanho="sm" />
          </li>
        ))}
      </ul>
    </div>
  );
}

function useLargura(ref: RefObject<HTMLDivElement>) {
  const [largura, setLargura] = useState(0);

  useLayoutEffect(() => {
    const elemento = ref.current;
    if (!elemento) return;
    const medir = () => setLargura(elemento.clientWidth);
    medir();
    const observador = new ResizeObserver(medir);
    observador.observe(elemento);
    return () => observador.disconnect();
  }, [ref]);

  return largura;
}

function useChegadaNaTela(ref: RefObject<HTMLElement>): Chegada {
  const [chegada, setChegada] = useState<Chegada>('esperando');

  useEffect(() => {
    const elemento = ref.current;
    if (!elemento || chegada === 'chegando') return;
    const observador = new IntersectionObserver(
      (entradas) => {
        if (entradas.some((entrada) => entrada.isIntersecting)) setChegada('chegando');
      },
      { threshold: PARTE_VISIVEL_PARA_CHEGAR },
    );
    observador.observe(elemento);
    return () => observador.disconnect();
  }, [ref, chegada]);

  return chegada;
}

function colunasDoMapa(largura: number): Colunas {
  const entradas = LARGURA_ROTULOS_ENTRADAS;
  const saidas = Math.max(entradas + LARGURA_NO * 4, largura - LARGURA_ROTULOS_SAIDAS - LARGURA_NO);
  return { entradas, saidas, centro: (entradas + LARGURA_NO + saidas) / 2 - LARGURA_NO / 2 };
}

function FaixasEFluxo({
  geometria,
  colunas,
  ativo,
  aoAtivar,
}: {
  geometria: GeometriaDoMapa;
  colunas: Colunas;
  ativo: string | null;
  aoAtivar: (id: string | null) => void;
}) {
  const estiloDaFaixa = (no: NoPosicionado, indice: number): CSSProperties =>
    ({ '--i': indice, ...(ativo === no.id ? { fill: no.cor } : {}) }) as CSSProperties;
  const classeDaFaixa = (no: NoPosicionado, lado: Lado) =>
    juntarClasses(
      styles.faixa,
      styles[`faixa-${lado}`],
      ativo === no.id ? styles.faixaAtiva : undefined,
      ativo && ativo !== no.id ? styles.faixaApagada : undefined,
    );
  const eventos = (no: NoPosicionado) => ({ onPointerEnter: () => aoAtivar(no.id), onPointerLeave: () => aoAtivar(null) });

  return (
    <svg className={styles.svg} width="100%" height={geometria.altura} aria-hidden="true" focusable="false">
      <g data-saida-mapa="faixas">
        {geometria.entradas.map((no, indice) => (
          <path
            key={no.id}
            d={caminhoDaFaixa(colunas.entradas + LARGURA_NO, no.faixa0, no.faixa1, colunas.centro, no.centro0, no.centro1)}
            className={classeDaFaixa(no, 'entradas')}
            style={estiloDaFaixa(no, indice)}
            {...eventos(no)}
          />
        ))}
        {geometria.saidas.map((no, indice) => (
          <path
            key={no.id}
            d={caminhoDaFaixa(colunas.centro + LARGURA_NO, no.centro0, no.centro1, colunas.saidas, no.faixa0, no.faixa1)}
            className={classeDaFaixa(no, 'saidas')}
            style={estiloDaFaixa(no, indice)}
            {...eventos(no)}
          />
        ))}
      </g>
      <g data-saida-mapa="nos">
        {geometria.entradas.map((no, indice) => (
          <rect
            key={no.id}
            x={colunas.entradas}
            y={no.y0}
            width={LARGURA_NO}
            height={no.y1 - no.y0}
            rx={3}
            className={juntarClasses(styles.no, styles['no-entradas'])}
            style={{ fill: no.cor, '--i': indice } as CSSProperties}
            {...eventos(no)}
          />
        ))}
        <rect
          x={colunas.centro}
          y={geometria.centro0}
          width={LARGURA_NO}
          height={geometria.centro1 - geometria.centro0}
          rx={3}
          className={juntarClasses(styles.no, styles.centro)}
        />
        {geometria.saidas.map((no, indice) => (
          <rect
            key={no.id}
            x={colunas.saidas}
            y={no.y0}
            width={LARGURA_NO}
            height={no.y1 - no.y0}
            rx={3}
            className={juntarClasses(styles.no, styles['no-saidas'])}
            style={{ fill: no.cor, '--i': indice } as CSSProperties}
            {...eventos(no)}
          />
        ))}
      </g>
    </svg>
  );
}

function ColunaDeRotulos({
  nos,
  lado,
  rotulo,
  estiloDe,
  destinoDoNo,
  ativo,
  aoAtivar,
}: {
  nos: NoPosicionado[];
  lado: Lado;
  rotulo: string;
  estiloDe: (no: NoPosicionado, indice: number) => CSSProperties;
  destinoDoNo: (no: NoMapa) => string | null;
  ativo: string | null;
  aoAtivar: (id: string | null) => void;
}) {
  return (
    <ul className={styles.coluna} aria-label={rotulo}>
      {nos.map((no, indice) => (
        <li key={no.id}>
          <RotuloDoNo no={no} lado={lado} destino={destinoDoNo(no)} ativo={ativo} aoAtivar={aoAtivar} style={estiloDe(no, indice)} />
        </li>
      ))}
    </ul>
  );
}

function PalcoDoMapa({ mapa, dados }: { mapa: Mapa; dados: RelatorioResponseDTO }) {
  const ref = useRef<HTMLDivElement>(null);
  const largura = useLargura(ref);
  const chegada = useChegadaNaTela(ref);
  const [ativo, setAtivo] = useState<string | null>(null);
  const destinoDoNo = useDestinoDoNo(dados);
  const geometria = useMemo(() => geometriaDoMapa(mapa, MEDIDAS), [mapa]);
  const colunas = colunasDoMapa(largura);
  const esquerdaDosRotulosDeSaida = colunas.saidas + LARGURA_NO + AFASTAMENTO_ROTULO;
  const outras = ativo ? geometria.saidas.find((no) => no.id === ativo && no.itens) : undefined;

  return (
    <div ref={ref} className={styles.palco} style={{ height: geometria.altura }} data-chegada={chegada}>
      {largura > 0 ? (
        <>
          <FaixasEFluxo geometria={geometria} colunas={colunas} ativo={ativo} aoAtivar={setAtivo} />
          <div className={styles.entrou} style={{ left: colunas.centro + LARGURA_NO / 2, top: geometria.centro0 - 10 }} data-saida-mapa="rotulo">
            <span className={styles.entrouRotulo}>Entrou</span>
            <ValorMonetario valor={mapa.total} className={styles.entrouValor} />
          </div>
          <ColunaDeRotulos
            nos={geometria.entradas}
            lado="entradas"
            rotulo="De onde veio o dinheiro"
            estiloDe={(no, indice) => ({ top: no.rotulo, width: colunas.entradas - AFASTAMENTO_ROTULO, '--i': indice }) as CSSProperties}
            destinoDoNo={destinoDoNo}
            ativo={ativo}
            aoAtivar={setAtivo}
          />
          <ColunaDeRotulos
            nos={geometria.saidas}
            lado="saidas"
            rotulo="Para onde foi o dinheiro"
            estiloDe={(no, indice) =>
              ({ top: no.rotulo, left: esquerdaDosRotulosDeSaida, maxWidth: largura - esquerdaDosRotulosDeSaida, '--i': indice }) as CSSProperties
            }
            destinoDoNo={destinoDoNo}
            ativo={ativo}
            aoAtivar={setAtivo}
          />
          {outras ? (
            <ListaDeOutras no={outras} topo={outras.rotulo} esquerda={esquerdaDosRotulosDeSaida} acima={outras.rotulo > geometria.altura / 2} />
          ) : null}
        </>
      ) : null}
    </div>
  );
}

function ItemDaLista({ no, destino, indice }: { no: NoMapa; destino: string | null; indice: number }) {
  const corpo = (
    <>
      <span className={styles.itemCabeca}>
        <ConteudoDaSaida no={no} />
      </span>
      <span className={styles.trilho} aria-hidden="true">
        <span className={styles.preenchido} style={{ width: `${Math.max(no.participacao * 100, 0.6)}%`, backgroundColor: no.cor }} />
      </span>
      {no.itens ? (
        <ul className={styles.itensDeOutras}>
          {no.itens.map((item) => (
            <li key={item.id}>
              <span>{item.nome}</span>
              <ValorMonetario valor={item.valor} tamanho="sm" />
            </li>
          ))}
        </ul>
      ) : null}
    </>
  );

  return (
    <li className="list-item-in" style={{ '--i': indice } as CSSProperties}>
      {destino ? (
        <Link to={destino} className={juntarClasses(styles.item, styles.link)} aria-label={descricaoDoNo(no, destino)}>
          {corpo}
        </Link>
      ) : (
        <div className={styles.item}>
          <span className="visually-hidden">{descricaoDoNo(no, null)}</span>
          <span aria-hidden="true" className={styles.conteudoVisual}>
            {corpo}
          </span>
        </div>
      )}
    </li>
  );
}

function GrupoDaLista({ titulo, nos, destinoDoNo, inicio }: { titulo: string; nos: NoMapa[]; destinoDoNo: (no: NoMapa) => string | null; inicio: number }) {
  return (
    <section className={styles.grupo}>
      <h3 className={styles.grupoTitulo}>{titulo}</h3>
      <ul className={styles.listaItens}>
        {nos.map((no, indice) => (
          <ItemDaLista key={no.id} no={no} destino={destinoDoNo(no)} indice={inicio + indice} />
        ))}
      </ul>
    </section>
  );
}

function ListaDoMapa({ mapa, dados }: { mapa: Mapa; dados: RelatorioResponseDTO }) {
  const destinoDoNo = useDestinoDoNo(dados);
  return (
    <div className={styles.lista}>
      <div className={styles.entrouLinha}>
        <span className={styles.entrouRotulo}>Entrou</span>
        <ValorMonetario valor={mapa.total} className={styles.entrouValor} />
      </div>
      <GrupoDaLista titulo="De onde veio" nos={mapa.entradas} destinoDoNo={destinoDoNo} inicio={0} />
      <GrupoDaLista titulo="Para onde foi" nos={mapa.saidas} destinoDoNo={destinoDoNo} inicio={mapa.entradas.length} />
    </div>
  );
}

export function MapaDoDinheiro({ dados }: MapaDoDinheiroProps) {
  const compacto = useEhCompacto();
  const mapa = useMemo(() => montarMapaDoDinheiro(dados), [dados]);

  if (!mapa) return null;

  return (
    <Painel className="card-hover-accent">
      <CabecalhoPainel titulo="Mapa do dinheiro" descricao="De cada real que entrou no período, para onde ele foi" />
      <CorpoPainel>{compacto ? <ListaDoMapa mapa={mapa} dados={dados} /> : <PalcoDoMapa mapa={mapa} dados={dados} />}</CorpoPainel>
    </Painel>
  );
}
