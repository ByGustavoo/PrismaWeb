import type { CSSProperties, ReactNode } from 'react';
import { Check, LineChart, RotateCcw } from 'lucide-react';
import { Botao } from '@/components/ui/Botao';
import { ValorMonetario } from '@/components/comum/ValorMonetario';
import { corDaPaleta } from '@/constants/cores';
import {
  categoriasEmDestaque,
  fracaoDoMes,
  indiceDoMes,
  marcosDoPatrimonio,
  mesesComMovimento,
  nomeCenaRetrospectiva,
  porMes,
  rotuloDoMarco,
} from '@/constants/retrospectiva/retrospectiva';
import type { IdCenaRetrospectiva } from '@/constants/retrospectiva/retrospectiva';
import type { MesRetrospectivaResponseDTO, RetrospectivaResponseDTO } from '@/types';
import { formatarDataCompleta, formatarDiaEMes, formatarInteiro, formatarNomeMes, formatarPercentual } from '@/utils/formatacao';
import { juntarClasses } from '@/utils/juntarClasses';
import {
  ConquistasDoAno,
  ContadoresDoAno,
  CrescimentoDoPatrimonio,
  DiaEmDiasComuns,
  GastoPorMes,
  GuardadoPorMes,
  MesesNoAzul,
  PodioDosMeses,
} from './ComplementosDaCena';
import { DesenhoDoResumo } from './DesenhoDoResumo';
import type { TipoDoDesenho } from './DesenhoDoResumo';
import type { ConfiguracaoDaLinha } from './LinhaDoAno';
import styles from './CenaRetrospectiva.module.css';

interface CenaRetrospectivaProps {
  cena: IdCenaRetrospectiva;
  dados: RetrospectivaResponseDTO;
  posicao: number;
  total: number;
  aoVerDeNovo: () => void;
  aoVerRelatorios: () => void;
  idTitulo?: string;
  avancaSozinha?: boolean;
}

export function CenaRetrospectiva({ cena, dados, posicao, total, aoVerDeNovo, aoVerRelatorios, idTitulo, avancaSozinha = true }: CenaRetrospectivaProps) {
  const conteudo = conteudoDaCena(cena, dados, { aoVerDeNovo, aoVerRelatorios }, avancaSozinha);
  const lugar = conteudo.lugarDoComplemento ?? 'texto';
  const aoLadoDosNumeros = Boolean(conteudo.complemento && conteudo.numeros && lugar !== 'texto');

  return (
    <div
      className={juntarClasses(
        styles.cena,
        Boolean(conteudo.lado) && styles.comLado,
        conteudo.alinharAoLado && styles.alinhadaAoLado,
        cena === 'abertura' && styles.abertura,
      )}
    >
      <div className={styles.texto}>
        <p className={styles.olho}>
          {cena === 'abertura' ? `Retrospectiva de ${dados.ano}` : `${posicao} de ${total} — ${nomeCenaRetrospectiva[cena]}`}
        </p>
        <h1 id={idTitulo} className={styles.titulo}>
          {conteudo.titulo}
        </h1>
        <p className={styles.sub}>{conteudo.sub}</p>
        {conteudo.numeros && aoLadoDosNumeros ? (
          <div className={styles.linhaDosNumeros}>
            <Numeros itens={conteudo.numeros} />
            <div className={juntarClasses(styles.complementoAoLado, lugar === 'alto' && styles.complementoAlto)}>{conteudo.complemento}</div>
          </div>
        ) : conteudo.numeros ? (
          <Numeros itens={conteudo.numeros} />
        ) : null}
        {conteudo.acoes ?? null}
        {conteudo.complemento && !aoLadoDosNumeros ? (
          <div className={juntarClasses(styles.complemento, conteudo.someEmTelaBaixa && styles.someEmTelaBaixa)}>{conteudo.complemento}</div>
        ) : null}
      </div>
      {conteudo.lado ? <div className={styles.lado}>{conteudo.lado}</div> : null}
    </div>
  );
}

interface ItemNumero {
  rotulo: ReactNode;
  valor: ReactNode;
  nota?: ReactNode;
  destaque?: 'positive' | 'negative';
}

interface ConteudoDaCena {
  titulo: ReactNode;
  sub: ReactNode;
  numeros?: ItemNumero[];
  lado?: ReactNode;
  acoes?: ReactNode;
  complemento?: ReactNode;
  lugarDoComplemento?: 'numeros' | 'alto' | 'texto';
  someEmTelaBaixa?: boolean;
  alinharAoLado?: boolean;
}

interface AcoesDoFechamento {
  aoVerDeNovo: () => void;
  aoVerRelatorios: () => void;
}

function conteudoDaCena(cena: IdCenaRetrospectiva, dados: RetrospectivaResponseDTO, acoes: AcoesDoFechamento, avancaSozinha: boolean): ConteudoDaCena {
  if (cena === 'abertura') return abertura(dados, avancaSozinha);
  if (cena === 'numeros') return numeros(dados);
  if (cena === 'melhorMes') return melhorMes(dados);
  if (cena === 'paraOndeFoi') return paraOndeFoi(dados);
  if (cena === 'diaMaisCaro') return diaMaisCaro(dados);
  if (cena === 'concluido') return concluido(dados);
  if (cena === 'patrimonio') return patrimonio(dados);
  return fechamento(dados, acoes);
}

function Reais({ valor, tom = 'default', sinal = 'none' }: { valor: number; tom?: 'default' | 'positive' | 'negative'; sinal?: 'none' | 'auto' }) {
  return <ValorMonetario valor={valor} tom={tom} sinal={sinal} className={styles.reais} />;
}

function periodo(dados: RetrospectivaResponseDTO): string {
  const fim = formatarDataCompleta(dados.dataFinal).replace(/ de \d{4}$/, '');
  return dados.emAndamento ? `De 1º de Janeiro até hoje, ${fim}` : `De 1º de Janeiro a ${fim}`;
}

function abertura(dados: RetrospectivaResponseDTO, avancaSozinha = true): ConteudoDaCena {
  const comoVer = avancaSozinha ? ' A\u00a0retrospectiva avança sozinha — Segure a tela para pausar.' : '';

  return {
    titulo: `Seu ${dados.ano} em dinheiro`,
    sub: `${periodo(dados)}, contado pela linha do seu saldo.${comoVer}`,
    complemento: <ContadoresDoAno dados={dados} />,
  };
}

function numeros(dados: RetrospectivaResponseDTO): ConteudoDaCena {
  const numerosDoAno = dados.numeros;
  if (!numerosDoAno) return abertura(dados);
  const sobrou = numerosDoAno.ficou >= 0;

  return {
    titulo: sobrou ? `Em ${dados.ano}, entrou mais do que saiu` : `Em ${dados.ano}, saiu mais do que entrou`,
    sub: `${periodo(dados)}. Transferências entre as suas contas ficam de fora.`,
    numeros: [
      { rotulo: 'Entrou', valor: <Reais valor={numerosDoAno.entrou} /> },
      { rotulo: 'Saiu', valor: <Reais valor={numerosDoAno.saiu} /> },
      {
        rotulo: sobrou ? 'Ficou' : 'Faltou',
        valor: <Reais valor={numerosDoAno.ficou} tom={sobrou ? 'positive' : 'negative'} sinal="auto" />,
        nota: numerosDoAno.entrou > 0 ? `${formatarPercentual((Math.abs(numerosDoAno.ficou) / numerosDoAno.entrou) * 100)} do que entrou` : undefined,
        destaque: sobrou ? 'positive' : 'negative',
      },
    ],
    complemento: <GuardadoPorMes dados={dados} />,
    lugarDoComplemento: 'numeros',
  };
}

function melhorMes(dados: RetrospectivaResponseDTO): ConteudoDaCena {
  const mes = dados.melhorMes;
  if (!mes) return abertura(dados);
  const nome = formatarNomeMes(mes.mes);
  const sobrou = mes.sobrou >= 0;

  return {
    titulo: sobrou ? `${nome} foi o mês em que mais sobrou` : `${nome} foi o mês em que menos faltou`,
    sub: (
      <>
        Entraram <Reais valor={mes.entrou} /> e saíram <Reais valor={mes.saiu} />.
        {dados.emAndamento ? ` ${formatarNomeMes(dados.dataFinal.slice(0, 7))} ainda está em andamento e não entra na disputa.` : null}
      </>
    ),
    numeros: [
      { rotulo: `${sobrou ? 'Sobrou' : 'Faltou'} em ${nome}`, valor: <Reais valor={mes.sobrou} tom={sobrou ? 'positive' : 'negative'} sinal="auto" /> },
      { rotulo: `Saldo no fim de ${nome}`, valor: <Reais valor={mes.saldo} /> },
      { rotulo: `Entrou em ${nome}`, valor: <Reais valor={mes.entrou} /> },
    ],
    complemento: <PodioDosMeses dados={dados} />,
    lugarDoComplemento: 'alto',
  };
}

function paraOndeFoi(dados: RetrospectivaResponseDTO): ConteudoDaCena {
  const categorias = dados.paraOndeFoi ?? [];
  const destaque = categoriasEmDestaque(categorias);
  const maior = destaque.principais[0];
  if (!maior) return abertura(dados);
  const quantidadeDeMeses = mesesComMovimento(dados.meses ?? []).length;

  return {
    titulo: `${maior.categoria.nome} levou a maior parte do que saiu`,
    sub: (
      <>
        {formatarPercentual(maior.participacao * 100)} de tudo o que saiu em {dados.ano} foi para {maior.categoria.nome}:{' '}
        <Reais valor={maior.valor} />.
      </>
    ),
    lado: (
      <ol className={styles.categorias}>
        {destaque.principais.map((item, indice) => (
          <li key={item.categoria.id} className={styles.categoria} style={{ '--i': indice } as CSSProperties}>
            <span className={styles.nomeCategoria}>
              {item.categoria.nome}
              <PorMes valor={item.valor} meses={quantidadeDeMeses} />
            </span>
            <span className={styles.trilho}>
              <span
                className={styles.preenchido}
                style={{ width: `${(item.participacao / maior.participacao) * 100}%`, background: corDaPaleta(item.categoria.tokenCor) }}
              />
            </span>
            <span className={styles.valorCategoria}>
              <Reais valor={item.valor} />
            </span>
            <span className={styles.parte}>{formatarPercentual(item.participacao * 100)}</span>
          </li>
        ))}
        {destaque.outras ? (
          <li className={styles.categoria} style={{ '--i': destaque.principais.length } as CSSProperties}>
            <span className={styles.nomeCategoria}>
              Outras {destaque.outras.quantidade} {destaque.outras.quantidade === 1 ? 'categoria' : 'categorias'}
              <PorMes valor={destaque.outras.valor} meses={quantidadeDeMeses} />
            </span>
            <span className={styles.trilho}>
              <span
                className={styles.preenchido}
                style={{ width: `${Math.min(destaque.outras.participacao / maior.participacao, 1) * 100}%`, background: 'var(--palette-13)' }}
              />
            </span>
            <span className={styles.valorCategoria}>
              <Reais valor={destaque.outras.valor} />
            </span>
            <span className={styles.parte}>{formatarPercentual(destaque.outras.participacao * 100)}</span>
          </li>
        ) : null}
      </ol>
    ),
    complemento: <GastoPorMes dados={dados} />,
    someEmTelaBaixa: true,
    alinharAoLado: true,
  };
}

function PorMes({ valor, meses }: { valor: number; meses: number }) {
  if (meses === 0) return null;

  return (
    <span className={styles.porMes}>
      <Reais valor={porMes(valor, meses)} /> por mês
    </span>
  );
}

function diaMaisCaro(dados: RetrospectivaResponseDTO): ConteudoDaCena {
  const dia = dados.diaMaisCaro;
  if (!dia) return abertura(dados);
  const gastos = dia.gastos.slice(0, 3);

  return {
    titulo: `${formatarDiaEMes(dia.data)} foi o dia mais caro do ano`,
    sub: (
      <>
        Saíram <Reais valor={dia.valor} /> nesse dia
        {dia.gastos.length > 3 ? `, em ${dia.gastos.length} despesas` : ''}.
      </>
    ),
    numeros: gastos.map((gasto) => ({
      rotulo: gasto.categoria ? `${gasto.descricao} — ${gasto.categoria.nome}` : gasto.descricao,
      valor: <Reais valor={gasto.valor} />,
    })),
    complemento: <DiaEmDiasComuns dados={dados} />,
    lugarDoComplemento: 'numeros',
  };
}

function concluido(dados: RetrospectivaResponseDTO): ConteudoDaCena {
  const compras = dados.concluido?.comprasQuitadas ?? [];
  const metas = dados.concluido?.metasCompradas ?? [];

  return {
    titulo: fraseDoConcluido(compras.length, metas.length),
    sub: `Parcelas que acabaram e desejos que saíram da lista em ${dados.ano}.`,
    lado: (
      <ul className={styles.conquistas}>
        {compras.map((compra, indice) => (
          <li key={compra.id} className={styles.conquista} style={{ '--i': indice } as CSSProperties}>
            <span className={styles.check}>
              <Check size={18} strokeWidth={2.4} aria-hidden="true" />
            </span>
            <span className={styles.textoConquista}>
              <strong>{compra.descricao}</strong>
              <span>
                {compra.parcelas} de {compra.parcelas} {compra.parcelas === 1 ? 'parcela' : 'parcelas'} — Quitada em{' '}
                {formatarNomeMes(compra.quitadaEm.slice(0, 7))}
              </span>
            </span>
            <span className={styles.carimbo} aria-hidden="true">
              Quitado
            </span>
            <Reais valor={compra.valorTotal} />
          </li>
        ))}
        {metas.map((meta, indice) => (
          <li key={meta.id} className={styles.conquista} style={{ '--i': compras.length + indice } as CSSProperties}>
            <span className={styles.check}>
              <Check size={18} strokeWidth={2.4} aria-hidden="true" />
            </span>
            <span className={styles.textoConquista}>
              <strong>{meta.nome}</strong>
              <span>{notaDaMeta(meta.precoInicial, meta.precoFinal)}</span>
            </span>
            <span className={styles.carimbo} aria-hidden="true">
              Comprado
            </span>
            <Reais valor={meta.precoFinal} />
          </li>
        ))}
      </ul>
    ),
    complemento: <ConquistasDoAno dados={dados} />,
    someEmTelaBaixa: true,
  };
}

function fraseDoConcluido(compras: number, metas: number): string {
  const textoCompras = compras === 1 ? '1 compra parcelada' : `${compras} compras parceladas`;
  const textoMetas = metas === 1 ? '1 meta' : `${metas} metas`;

  if (compras > 0 && metas > 0) return `Você quitou ${textoCompras} e realizou ${textoMetas}`;
  if (compras > 0) return `Você quitou ${textoCompras}`;
  return `Você realizou ${textoMetas}`;
}

function notaDaMeta(inicial: number, final: number): ReactNode {
  const diferenca = inicial - final;
  if (diferenca > 0) {
    return (
      <>
        Comprada por menos — <Reais valor={diferenca} /> abaixo do primeiro preço
      </>
    );
  }
  if (diferenca < 0) {
    return (
      <>
        Comprada — <Reais valor={Math.abs(diferenca)} /> acima do primeiro preço
      </>
    );
  }
  return 'Comprada pelo primeiro preço registrado';
}

function patrimonio(dados: RetrospectivaResponseDTO): ConteudoDaCena {
  const valores = dados.patrimonio;
  if (!valores) return abertura(dados);
  const cresceu = valores.diferenca >= 0;

  return {
    titulo: (
      <>
        Seu patrimônio {cresceu ? 'cresceu' : 'diminuiu'} <Reais valor={Math.abs(valores.diferenca)} />
      </>
    ),
    sub: (
      <>
        Somando contas e investimentos: <Reais valor={valores.inicio} /> no fim de {dados.ano - 1} e <Reais valor={valores.fim} />{' '}
        {dados.emAndamento ? 'hoje' : `no fim de ${dados.ano}`}.
      </>
    ),
    numeros: [
      { rotulo: 'Nas contas', valor: <Reais valor={valores.contas} /> },
      { rotulo: 'Investido', valor: <Reais valor={valores.investimentos} /> },
      { rotulo: 'Patrimônio', valor: <Reais valor={valores.fim} /> },
    ],
    complemento: <CrescimentoDoPatrimonio dados={dados} />,
    lugarDoComplemento: 'alto',
  };
}

function fechamento(dados: RetrospectivaResponseDTO, { aoVerDeNovo, aoVerRelatorios }: AcoesDoFechamento): ConteudoDaCena {
  const fim = formatarDataCompleta(dados.dataFinal).replace(/ de \d{4}$/, '');

  return {
    titulo: `Esse foi o seu ${dados.ano}`,
    sub: dados.emAndamento
      ? `Os números vão até ${fim} e continuam mudando até o fim do ano.`
      : `De 1º de Janeiro a ${fim}. Os detalhes de cada mês continuam em Relatórios.`,
    acoes: (
      <div className={styles.acoes}>
        <Botao icone={LineChart} onClick={aoVerRelatorios}>
          Ver os relatórios
        </Botao>
        <Botao variante="secondary" icone={RotateCcw} onClick={aoVerDeNovo}>
          Ver de novo
        </Botao>
      </div>
    ),
    lado: <Resumo dados={dados} />,
    complemento: <MesesNoAzul dados={dados} />,
  };
}

function Resumo({ dados }: { dados: RetrospectivaResponseDTO }) {
  const itens = itensDoResumo(dados);

  return (
    <dl className={styles.resumo}>
      {itens.map((item, ordem) => (
        <div key={item.chave} className={styles.itemResumo}>
          <dt>{item.rotulo}</dt>
          <dd className={styles.valorResumo}>{item.valor}</dd>
          <dd className={styles.notaResumo}>{item.nota}</dd>
          <DesenhoDoResumo tipo={item.chave} dados={dados} ordem={ordem} />
        </div>
      ))}
    </dl>
  );
}

interface ItemDoResumo {
  chave: TipoDoDesenho;
  rotulo: string;
  valor: ReactNode;
  nota: ReactNode;
}

function itensDoResumo(dados: RetrospectivaResponseDTO): ItemDoResumo[] {
  const itens: ItemDoResumo[] = [];
  const numerosDoAno = dados.numeros;

  if (numerosDoAno) {
    itens.push(
      { chave: 'entrou', rotulo: 'Entrou', valor: <Reais valor={numerosDoAno.entrou} />, nota: `Em ${formatarInteiro(numerosDoAno.quantidadeLancamentos)} lançamentos no ano` },
      { chave: 'saiu', rotulo: 'Saiu', valor: <Reais valor={numerosDoAno.saiu} />, nota: 'Sem as transferências entre contas' },
      {
        chave: 'ficou',
        rotulo: numerosDoAno.ficou >= 0 ? 'Ficou' : 'Faltou',
        valor: <Reais valor={numerosDoAno.ficou} tom={numerosDoAno.ficou >= 0 ? 'positive' : 'negative'} sinal="auto" />,
        nota: numerosDoAno.entrou > 0 ? `${formatarPercentual((Math.abs(numerosDoAno.ficou) / numerosDoAno.entrou) * 100)} do que entrou` : 'Sem receitas no ano',
      },
    );
  }

  if (dados.melhorMes) {
    itens.push({
      chave: 'melhor',
      rotulo: 'Melhor mês',
      valor: formatarNomeMes(dados.melhorMes.mes),
      nota: (
        <>
          {dados.melhorMes.sobrou >= 0 ? 'Sobrou' : 'Faltou'} <Reais valor={Math.abs(dados.melhorMes.sobrou)} />
        </>
      ),
    });
  }

  const maior = dados.paraOndeFoi?.[0];
  if (maior) {
    itens.push({
      chave: 'categoria',
      rotulo: 'Para onde mais foi',
      valor: maior.categoria.nome,
      nota: `${formatarPercentual(maior.participacao * 100)} do que saiu`,
    });
  }

  if (dados.patrimonio) {
    itens.push({
      chave: 'patrimonio',
      rotulo: 'Patrimônio',
      valor: <Reais valor={dados.patrimonio.fim} />,
      nota: (
        <>
          <Reais valor={dados.patrimonio.diferenca} sinal="auto" /> no ano
        </>
      ),
    });
  }

  return itens;
}

function Numeros({ itens }: { itens: ItemNumero[] }) {
  return (
    <dl className={styles.numeros}>
      {itens.map((item, indice) => (
        <div
          key={indice}
          className={juntarClasses(styles.numero, item.destaque && styles.numeroDestaque, item.destaque && styles[item.destaque])}
          style={{ '--i': indice } as CSSProperties}
        >
          <dt>{item.rotulo}</dt>
          <dd>{item.valor}</dd>
          {item.nota ? <dd className={styles.notaNumero}>{item.nota}</dd> : null}
        </div>
      ))}
    </dl>
  );
}

export function linhaDaCena(cena: IdCenaRetrospectiva, dados: RetrospectivaResponseDTO): ConfiguracaoDaLinha {
  const meses = dados.meses ?? [];

  if (cena === 'melhorMes' && dados.melhorMes) return linhaDoMelhorMes(meses, dados.melhorMes);
  if (cena === 'diaMaisCaro' && dados.diaMaisCaro) return linhaDoDiaMaisCaro(meses, dados.diaMaisCaro.data, dados.diaMaisCaro.valor);
  if (cena === 'paraOndeFoi' || cena === 'concluido') return { serie: 'saldo', esmaecida: true };
  if (cena === 'patrimonio') return { serie: 'patrimonio', legenda: legendaDoPatrimonio(dados), marcos: marcosDaLinha(dados) };
  if (cena === 'fechamento') return { serie: 'patrimonio', esmaecida: true };
  if (cena === 'abertura') return { serie: 'saldo', legenda: null, marcarMeses: true, acenderMeses: true, fim: fimDaAbertura(meses, dados.emAndamento, dados.ano) };

  return { serie: 'saldo' };
}

function linhaDoMelhorMes(meses: MesRetrospectivaResponseDTO[], melhor: MesRetrospectivaResponseDTO): ConfiguracaoDaLinha {
  const destaque = indiceDoMes(meses, melhor.mes);

  return {
    serie: 'saldo',
    destaque: destaque >= 0 ? destaque : undefined,
    rotulo: <ValorMonetario valor={melhor.sobrou} sinal="auto" />,
    tomDoRotulo: melhor.sobrou >= 0 ? 'positive' : 'negative',
  };
}

function linhaDoDiaMaisCaro(meses: MesRetrospectivaResponseDTO[], data: string, valor: number): ConfiguracaoDaLinha {
  const indice = indiceDoMes(meses, data);
  if (indice < 0) return { serie: 'saldo' };

  return {
    serie: 'saldo',
    destaque: indice,
    ponto: { indice, fracao: fracaoDoMes(data) },
    rotulo: <ValorMonetario valor={-valor} sinal="auto" />,
    tomDoRotulo: 'negative',
  };
}

function fimDaAbertura(meses: MesRetrospectivaResponseDTO[], emAndamento: boolean, ano: number): ReactNode {
  const ultimo = meses[meses.length - 1];
  if (!ultimo) return null;

  return (
    <span className={styles.fimDaAbertura}>
      <span>{emAndamento ? 'Saldo das contas hoje' : `Saldo das contas no fim de ${ano}`}</span>
      <ValorMonetario valor={ultimo.saldo} contarAoAparecer className={styles.valorDoFim} />
    </span>
  );
}

function marcosDaLinha(dados: RetrospectivaResponseDTO): ConfiguracaoDaLinha['marcos'] {
  const meses = dados.meses ?? [];
  if (!dados.patrimonio) return [];

  return marcosDoPatrimonio(meses, dados.patrimonio.inicio).flatMap((marco) => {
    const mes = meses[marco.indice];
    return mes ? [{ indice: marco.indice, titulo: rotuloDoMarco(marco.valor), nota: `passou disso em ${formatarNomeMes(mes.mes)}` }] : [];
  });
}

function legendaDoPatrimonio(dados: RetrospectivaResponseDTO): ReactNode {
  if (!dados.patrimonio) return null;

  return (
    <>
      Patrimônio em {dados.ano} — De <ValorMonetario valor={dados.patrimonio.inicio} /> para <ValorMonetario valor={dados.patrimonio.fim} />
    </>
  );
}