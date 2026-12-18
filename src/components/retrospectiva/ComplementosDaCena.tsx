import type { CSSProperties } from 'react';
import { NumeroEmContagem, ValorMonetario } from '@/components/comum/ValorMonetario';
import { corDaPaleta } from '@/constants/cores';
import {
  categoriasEmDestaque,
  conquistasDoAno,
  diasComunsNoDia,
  diasContados,
  mesesNoAzul,
  podioDosMeses,
  porMes,
} from '@/constants/retrospectiva/retrospectiva';
import type { RetrospectivaResponseDTO } from '@/types';
import { formatarDecimal, formatarInteiro, formatarNomeMes, formatarPercentual } from '@/utils/formatacao';
import { juntarClasses } from '@/utils/juntarClasses';
import styles from './ComplementosDaCena.module.css';

const MAXIMO_DE_DIAS_DESENHADOS = 21;
const LUGARES_DO_PODIO = ['2º', '1º', '3º'];
const ALTURAS_DO_PODIO = [0.72, 1, 0.53];

const formatarVezes = (valor: number) => formatarDecimal(valor);

function plural(quantidade: number, singular: string, plural: string): string {
  return quantidade === 1 ? singular : plural;
}

export function ContadoresDoAno({ dados }: { dados: RetrospectivaResponseDTO }) {
  const dias = diasContados(dados.dataInicial, dados.dataFinal);
  const lancamentos = dados.numeros?.quantidadeLancamentos ?? 0;
  const itens = [
    { valor: dias, rotulo: plural(dias, 'dia contado', 'dias contados') },
    { valor: lancamentos, rotulo: plural(lancamentos, 'lançamento', 'lançamentos') },
    { valor: dados.mesesComLancamentos, rotulo: plural(dados.mesesComLancamentos, 'mês com movimento', 'meses com movimento') },
  ];

  return (
    <dl className={styles.contadores}>
      {itens.map((item, indice) => (
        <div key={item.rotulo} className={styles.contador} style={{ '--i': indice } as CSSProperties}>
          <dt className={styles.rotulo}>{item.rotulo}</dt>
          <dd className={styles.numeroGrande}>
            <NumeroEmContagem valor={item.valor} formatar={formatarInteiro} />
          </dd>
        </div>
      ))}
    </dl>
  );
}

export function GuardadoPorMes({ dados }: { dados: RetrospectivaResponseDTO }) {
  const meses = dados.meses ?? [];
  const ficou = dados.numeros?.ficou ?? 0;
  if (ficou <= 0 || meses.length === 0) return null;

  return (
    <div className={styles.bloco}>
      <p className={juntarClasses(styles.rotulo, styles.surge)}>É como se você tivesse guardado</p>
      <p className={juntarClasses(styles.numeroGrande, styles.positivo, styles.sobe)}>
        <ValorMonetario valor={porMes(ficou, meses.length)} tom="positive" contarAoAparecer className={styles.reais} />{' '}
        <span className={styles.porMes}>por mês</span>
      </p>
      <span className={styles.moedas}>
        {meses.map((mes, indice) => (
          <span key={mes.mes} className={styles.moeda} style={{ '--i': indice } as CSSProperties} />
        ))}
      </span>
    </div>
  );
}

export function PodioDosMeses({ dados }: { dados: RetrospectivaResponseDTO }) {
  const [primeiro, segundo, terceiro] = podioDosMeses(dados.meses ?? []);
  if (!primeiro || !segundo) return null;
  const lugares = [segundo, primeiro, terceiro];

  return (
    <ol className={styles.podio} aria-label="Os meses em que mais sobrou">
      {lugares.map((mes, posicao) =>
        mes ? (
          <li key={mes.mes} className={juntarClasses(styles.degrau, posicao === 1 && styles.degrauPrimeiro)} style={{ '--i': posicao, '--altura': ALTURAS_DO_PODIO[posicao] } as CSSProperties}>
            <span className={styles.nomeDoDegrau}>
              <strong>{formatarNomeMes(mes.mes)}</strong>
              <ValorMonetario valor={mes.sobrou} sinal="auto" tom={posicao === 1 ? 'positive' : 'muted'} className={styles.reais} />
            </span>
            <span className={styles.coluna}>
              <span className={styles.lugar}>{LUGARES_DO_PODIO[posicao]}</span>
            </span>
          </li>
        ) : null,
      )}
    </ol>
  );
}

export function GastoPorMes({ dados }: { dados: RetrospectivaResponseDTO }) {
  const meses = dados.meses ?? [];
  const destaque = categoriasEmDestaque(dados.paraOndeFoi ?? []);
  const blocos = [
    ...destaque.principais.map((item) => ({ chave: item.categoria.id, nome: item.categoria.nome, parte: item.participacao, cor: corDaPaleta(item.categoria.tokenCor) })),
    ...(destaque.outras ? [{ chave: 'outras', nome: `Outras ${destaque.outras.quantidade}`, parte: destaque.outras.participacao, cor: 'var(--palette-13)' }] : []),
  ];
  if (blocos.length === 0 || !dados.numeros) return null;

  return (
    <div className={juntarClasses(styles.blocoLargo, styles.preencher)}>
      <p className={juntarClasses(styles.rotulo, styles.surge)}>
        Em média, saíram <ValorMonetario valor={porMes(dados.numeros.saiu, meses.length)} contarAoAparecer className={juntarClasses(styles.reais, styles.forte)} /> por mês
      </p>
      <span className={styles.tamanhos}>
        {blocos.map((bloco, indice) => (
          <span
            key={bloco.chave}
            className={styles.tamanho}
            style={{ '--i': indice, '--cor': bloco.cor, flexGrow: bloco.parte } as CSSProperties}
          >
            <span className={juntarClasses(styles.parteDoTamanho, bloco.parte >= 0.2 && styles.parteGrande)}>{formatarPercentual(bloco.parte * 100, 0)}</span>
            <span className={styles.nomeDoTamanho}>{bloco.nome}</span>
          </span>
        ))}
      </span>
    </div>
  );
}

export function DiaEmDiasComuns({ dados }: { dados: RetrospectivaResponseDTO }) {
  const dia = dados.diaMaisCaro;
  if (!dia || !dados.numeros) return null;
  const dias = diasContados(dados.dataInicial, dados.dataFinal);
  const comuns = diasComunsNoDia(dia.valor, dados.numeros.saiu, dias);
  const desenhados = Math.min(comuns, MAXIMO_DE_DIAS_DESENHADOS);

  return (
    <div className={styles.duasColunas}>
      <div className={styles.coluna1}>
        <p className={juntarClasses(styles.rotulo, styles.surge)}>Esse dia custou o mesmo que</p>
        <p className={juntarClasses(styles.numeroGrande, styles.sobe)}>
          <NumeroEmContagem valor={comuns} formatar={formatarInteiro} /> {plural(comuns, 'dia comum', 'dias comuns')}
        </p>
        <p className={juntarClasses(styles.nota, styles.surge)}>
          Num dia comum de {dados.ano} saíram <ValorMonetario valor={dados.numeros.saiu / Math.max(dias, 1)} className={styles.reais} />
        </p>
        <span className={styles.dias}>
          {Array.from({ length: desenhados }, (_, indice) => (
            <span key={indice} className={styles.dia} style={{ '--i': indice } as CSSProperties}>
              {indice + 1}
            </span>
          ))}
        </span>
      </div>
      <div className={styles.coluna2}>
        <p className={juntarClasses(styles.rotulo, styles.surgeDepois)}>
          Como <ValorMonetario valor={dia.valor} className={juntarClasses(styles.reais, styles.forte)} /> se dividiram
        </p>
        <span className={styles.divisao}>
          {dia.gastos.map((gasto, indice) => (
            <span
              key={gasto.id}
              className={styles.pedaco}
              style={{ '--i': indice, '--cor': gasto.categoria ? corDaPaleta(gasto.categoria.tokenCor) : 'var(--palette-13)', flexGrow: gasto.valor } as CSSProperties}
            >
              {formatarPercentual((gasto.valor / dia.valor) * 100, 0)}
            </span>
          ))}
        </span>
        <ul className={styles.legenda}>
          {dia.gastos.map((gasto, indice) => (
            <li key={gasto.id} style={{ '--i': indice, '--cor': gasto.categoria ? corDaPaleta(gasto.categoria.tokenCor) : 'var(--palette-13)' } as CSSProperties}>
              <span className={styles.bolinha} />
              <strong>{gasto.descricao}</strong>
              <span>
                {gasto.categoria ? `${gasto.categoria.nome} — ` : ''}
                <ValorMonetario valor={gasto.valor} className={styles.reais} />
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export function ConquistasDoAno({ dados }: { dados: RetrospectivaResponseDTO }) {
  const { total, economia } = conquistasDoAno(dados.concluido);
  if (total <= 0) return null;

  return (
    <div className={styles.blocoLargo}>
      <p className={juntarClasses(styles.numeroGrande, styles.sobe)}>
        <ValorMonetario valor={total} contarAoAparecer className={styles.reais} />
      </p>
      <p className={juntarClasses(styles.rotulo, styles.surge)}>em coisas que agora são suas, sem nenhuma parcela pela frente</p>
      {economia > 0 ? (
        <p className={styles.selo}>
          <ValorMonetario valor={economia} tom="positive" className={styles.reais} /> economizados esperando o preço baixar
        </p>
      ) : null}
    </div>
  );
}

export function CrescimentoDoPatrimonio({ dados }: { dados: RetrospectivaResponseDTO }) {
  const patrimonio = dados.patrimonio;
  if (!patrimonio || patrimonio.inicio <= 0 || patrimonio.fim <= patrimonio.inicio) return null;
  const vezes = patrimonio.fim / patrimonio.inicio;

  return (
    <div className={juntarClasses(styles.bloco, styles.blocoRecuado)}>
      <p className={styles.vezes}>
        <span className={juntarClasses(styles.numeroDasVezes, styles.sobe)}>
          <NumeroEmContagem valor={vezes} formatar={formatarVezes} />×
        </span>
        <span className={juntarClasses(styles.rotulo, styles.surge)}>o patrimônio de quando {dados.ano} começou</span>
      </p>
      <span className={styles.comparacao}>
        <span className={styles.nota}>Fim de {dados.ano - 1}</span>
        <span className={styles.trilho}>
          <span className={juntarClasses(styles.enchimento, styles.enchimentoAntes)} style={{ '--i': 0, '--parte': patrimonio.inicio / patrimonio.fim } as CSSProperties} />
        </span>
        <span className={styles.forte}>{dados.emAndamento ? 'Hoje' : `Fim de ${dados.ano}`}</span>
        <span className={styles.trilho}>
          <span className={styles.enchimento} style={{ '--i': 1, '--parte': 1 } as CSSProperties} />
        </span>
      </span>
    </div>
  );
}

export function MesesNoAzul({ dados }: { dados: RetrospectivaResponseDTO }) {
  const { azul, fechados } = mesesNoAzul(dados.meses ?? []);
  if (fechados === 0) return null;

  return (
    <div className={styles.azul}>
      <svg className={styles.anel} width="104" height="104" viewBox="0 0 104 104" aria-hidden="true">
        <circle className={styles.trilhaDoAnel} cx="52" cy="52" r="46" />
        <circle className={styles.parteDoAnel} cx="52" cy="52" r="46" pathLength={100} style={{ '--parte': (azul / fechados) * 100 } as CSSProperties} />
        <text x="52" y="47" className={styles.numeroDoAnel} textAnchor="middle" dominantBaseline="central">
          {azul}
        </text>
        <text x="52" y="76" className={styles.deDoAnel} textAnchor="middle">
          de {fechados}
        </text>
      </svg>
      <span className={styles.textoAzul}>
        <strong>{azul} {plural(azul, 'mês no azul', 'meses no azul')}</strong>
        <span>
          Em {azul} dos {fechados} meses fechados de {dados.ano}, entrou mais do que saiu
        </span>
      </span>
    </div>
  );
}
