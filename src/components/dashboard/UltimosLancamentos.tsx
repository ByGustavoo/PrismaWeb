import type { CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { Receipt } from 'lucide-react';
import { ValorMonetario } from '@/components/comum';
import { classePorTipo, iconePorForma, iconePorTipo, sinalPorTipo, tomPorTipo, tomPorSituacao } from '@/components/lancamento/aparencia';
import { Selo, Painel, CorpoPainel, CabecalhoPainel, CorpoTabela, CabecaTabela, Tabela, ContainerTabela, Celula, CelulaCabecalho, LinhaTabela, EstadoVazio } from '@/components/ui';
import { corDaPaleta } from '@/constants/cores';
import { rotuloFormaLancamento, rotuloSituacaoLancamento, seloDoLancamento } from '@/constants/lancamento/lancamento';
import { useEhCompacto } from '@/hooks/useConsultaMidia';
import { useTabelaCabe } from '@/hooks/useTabelaCabe';
import { useTelas } from '@/providers/ProvedorTelas';
import { caminhos } from '@/routes/caminhos';
import type { LancamentoResponseDTO } from '@/types';
import { formatarDataCurta } from '@/utils/formatacao';
import styles from './UltimosLancamentos.module.css';

interface UltimosLancamentosProps {
  lancamentos: LancamentoResponseDTO[];
  descricao: string;
}

export function UltimosLancamentos({ lancamentos, descricao }: UltimosLancamentosProps) {
  const { estaOculto } = useTelas();
  const compacto = useEhCompacto();
  const { areaRef, tabelaRef, cabe } = useTabelaCabe(lancamentos);

  return (
    <Painel espacamento="sm" className="card-hover-accent">
      <div className={styles.header}>
        <CabecalhoPainel titulo="Últimos lançamentos" descricao={descricao} />
        {estaOculto(caminhos.lancamentos) ? null : (
          <Link className={styles.link} to={caminhos.lancamentos}>
            Ver todos
          </Link>
        )}
      </div>

      <CorpoPainel>
        <div ref={areaRef}>
          {lancamentos.length === 0 ? (
            <EstadoVazio
              icone={Receipt}
              titulo="Nenhum lançamento neste período"
              descricao="Receitas, despesas e transferências registradas aparecem aqui, das mais recentes para as mais antigas."
            />
          ) : compacto || !cabe ? (
            <ul className={styles.list}>
              {lancamentos.map((transaction, index) => (
                <ItemLancamentoCompacto key={transaction.id} lancamento={transaction} indice={index} />
              ))}
            </ul>
          ) : (
            <div ref={tabelaRef}>
              <ContainerTabela>
                <Tabela>
                  <CabecaTabela>
                    <LinhaTabela>
                      <CelulaCabecalho>Descrição</CelulaCabecalho>
                      <CelulaCabecalho>Categoria</CelulaCabecalho>
                      <CelulaCabecalho>Conta</CelulaCabecalho>
                      <CelulaCabecalho>Forma de pagamento</CelulaCabecalho>
                      <CelulaCabecalho>Data</CelulaCabecalho>
                      <CelulaCabecalho>Situação</CelulaCabecalho>
                      <CelulaCabecalho numerico>Valor</CelulaCabecalho>
                    </LinhaTabela>
                  </CabecaTabela>
                  <CorpoTabela>
                    {lancamentos.map((transaction, index) => (
                      <LinhaLancamento key={transaction.id} lancamento={transaction} indice={index} />
                    ))}
                  </CorpoTabela>
                </Tabela>
              </ContainerTabela>
            </div>
          )}
        </div>
      </CorpoPainel>
    </Painel>
  );
}

function rotaDoLancamento(lancamento: LancamentoResponseDTO): string {
  return lancamento.nomeContaDestino ? `${lancamento.nomeOrigem} → ${lancamento.nomeContaDestino}` : lancamento.nomeOrigem;
}

function ItemLancamentoCompacto({ lancamento, indice = 0 }: LinhaLancamentoProps) {
  const Icon = iconePorTipo[lancamento.tipo];
  const selo = seloDoLancamento(lancamento);

  return (
    <li data-onda="peca" className={`${styles.item} list-item-in`} style={{ '--i': indice } as CSSProperties}>
      <span className={`${styles.kindIcon} ${styles[classePorTipo[lancamento.tipo]]}`} aria-hidden="true">
        <Icon size={15} strokeWidth={2} />
      </span>
      <div className={styles.itemMain}>
        <span className={styles.itemTitle}>{lancamento.descricao}</span>
        <span className={styles.itemMeta}>
          <span className="tabular">{formatarDataCurta(lancamento.data)}</span>
          <span className={styles.separator} aria-hidden="true">
            —
          </span>
          {rotaDoLancamento(lancamento)}
          <span className={styles.separator} aria-hidden="true">
            —
          </span>
          {rotuloFormaLancamento[lancamento.forma]}
        </span>
        <span className={styles.itemTags}>
          {lancamento.categoria ? (
            <span className={styles.category}>
              <span
                className={styles.categoryDot}
                style={{ backgroundColor: corDaPaleta(lancamento.categoria.tokenCor) }}
                aria-hidden="true"
              />
              {lancamento.categoria.nome}
            </span>
          ) : null}
          {selo ? <Selo>{selo}</Selo> : null}
          <Selo tom={tomPorSituacao[lancamento.situacao]} ponto>
            {rotuloSituacaoLancamento[lancamento.situacao]}
          </Selo>
        </span>
      </div>
      <ValorMonetario
        className={styles.itemValue}
        valor={lancamento.valor}
        tom={tomPorTipo[lancamento.tipo]}
        tamanho="sm"
        sinal={sinalPorTipo[lancamento.tipo]}
      />
    </li>
  );
}

interface LinhaLancamentoProps {
  lancamento: LancamentoResponseDTO;
  indice?: number;
}

function LinhaLancamento({ lancamento, indice = 0 }: LinhaLancamentoProps) {
  const Icon = iconePorTipo[lancamento.tipo];
  const IconeForma = iconePorForma[lancamento.forma];
  const selo = seloDoLancamento(lancamento);

  return (
    <LinhaTabela interativo className="list-item-in" style={{ '--i': indice } as CSSProperties}>
      <Celula>
        <div className={styles.description}>
          <span className={`${styles.kindIcon} ${styles[classePorTipo[lancamento.tipo]]}`} aria-hidden="true">
            <Icon size={15} strokeWidth={2} />
          </span>
          <span className={styles.title}>
            {lancamento.descricao}
            {selo ? <Selo>{selo}</Selo> : null}
          </span>
        </div>
      </Celula>
      <Celula>
        {lancamento.categoria ? (
          <span className={styles.category}>
            <span
              className={styles.categoryDot}
              style={{ backgroundColor: corDaPaleta(lancamento.categoria.tokenCor) }}
              aria-hidden="true"
            />
            {lancamento.categoria.nome}
          </span>
        ) : (
          <span className={styles.muted}>—</span>
        )}
      </Celula>
      <Celula className={styles.muted}>{rotaDoLancamento(lancamento)}</Celula>
      <Celula className={styles.muted}>
        <span className={styles.method}>
          <IconeForma className={styles.methodIcon} size={15} strokeWidth={2} aria-hidden="true" />
          {rotuloFormaLancamento[lancamento.forma]}
        </span>
      </Celula>
      <Celula className={`${styles.muted} tabular`}>{formatarDataCurta(lancamento.data)}</Celula>
      <Celula>
        <Selo tom={tomPorSituacao[lancamento.situacao]} ponto>
          {rotuloSituacaoLancamento[lancamento.situacao]}
        </Selo>
      </Celula>
      <Celula numerico>
        <ValorMonetario
          valor={lancamento.valor}
          tom={tomPorTipo[lancamento.tipo]}
          tamanho="sm"
          sinal={sinalPorTipo[lancamento.tipo]}
        />
      </Celula>
    </LinhaTabela>
  );
}
