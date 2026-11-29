import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { Check, ExternalLink, Pencil, RotateCcw, Trash2, X } from 'lucide-react';
import { DURACAO_VOO_MOVIMENTACAO_MS, ValorMonetario, VooMovimentacao } from '@/components/comum';
import { Selo, Botao, SeletorData, CampoTexto, Modal, CampoValor } from '@/components/ui';
import { LEGENDA_VARIACAO_TOTAL_META, comparacaoComPrecoInicial, textoLeituraMeta, rotuloSituacaoMeta, tomSituacaoMeta } from '@/constants/meta/meta';
import { limitesTexto } from '@/constants/validacao';
import { useIndicadoresRolagem } from '@/hooks/useIndicadoresRolagem';
import { useValidacaoFormulario } from '@/hooks/useValidacaoFormulario';
import type { ErrosCampos } from '@/hooks/useValidacaoFormulario';
import type { AcompanhamentoMetaDTO, MetaDTO, MetaPrecoDTO, SalvarMetaPrecoDTO, SituacaoMeta } from '@/types';
import { juntarClasses } from '@/utils/juntarClasses';
import { hojeISO } from '@/utils/data';
import { formatarDataNumerica, interpretarEntradaValor } from '@/utils/formatacao';
import { erroValor, erroTexto } from '@/utils/validacao';
import { revelarTopo } from '@/utils/rolagem';
import { VariacaoPreco } from './VariacaoPreco';
import { GraficoHistoricoPreco } from './GraficoHistoricoPreco';
import { classeTendenciaPreco, tomLeitura, tomPreco } from './aparencia';
import styles from './ModalDetalheMeta.module.css';

interface ModalDetalheMetaProps {
  acompanhamento: AcompanhamentoMetaDTO | null;
  origem?: DOMRect | null;
  salvando: boolean;
  focarFormularioPreco: boolean;
  aoFechar: () => void;
  aoEditar: (tracking: AcompanhamentoMetaDTO) => void;
  aoExcluir: (tracking: AcompanhamentoMetaDTO) => void;
  aoMudarSituacao: (tracking: AcompanhamentoMetaDTO, status: SituacaoMeta) => void;
  aoAdicionarPreco: (tracking: AcompanhamentoMetaDTO, payload: SalvarMetaPrecoDTO) => Promise<boolean>;
}

interface FormularioPreco {
  preco: string;
  data: string;
  observacao: string;
}

interface EntradaHistorico {
  entry: MetaPrecoDTO;
  change: number;
  percentage: number;
  first: boolean;
}

interface ChegadaPreco {
  chave: number;
  ids: ReadonlySet<string>;
  origem: DOMRect | null;
}

const ESPACO_CHEGADA_HISTORICO_PX = 160;

function movimentoReduzido(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function conteudoEntrada({ entry, change, percentage, first }: EntradaHistorico) {
  return (
    <>
      <span className={`${styles.entryDate} tabular`}>{formatarDataNumerica(entry.data)}</span>

      <span className={styles.entryText}>
        <ValorMonetario valor={entry.preco} tamanho="sm" />
        {entry.observacao ? <span className={styles.entryNote}>{entry.observacao}</span> : null}
      </span>

      {first ? (
        <span className={styles.entryFirst}>Primeiro registro</span>
      ) : (
        <VariacaoPreco
          tamanho="sm"
          separarPercentual
          variacao={change}
          percentual={percentage}
          tendencia={change > 0 ? 'ALTA' : change < 0 ? 'BAIXA' : 'ESTAVEL'}
        />
      )}
    </>
  );
}

function formularioPrecoVazio(): FormularioPreco {
  return { preco: '', data: hojeISO(), observacao: '' };
}

function validarPreco(form: FormularioPreco, goal: MetaDTO): ErrosCampos<FormularioPreco> {
  const errors: ErrosCampos<FormularioPreco> = {
    preco: erroValor(form.preco, {
      sujeito: 'O preço',
      ausente: 'Informe o preço que você consultou!',
      sinal: 'positive',
    }),
    observacao: erroTexto(form.observacao, { sujeito: 'A observação', maximo: limitesTexto.observacoes }),
  };

  if (!form.data) {
    errors.data = 'Informe a data da consulta!';
  } else if (form.data > hojeISO()) {
    errors.data = 'A data da consulta não pode estar no futuro!';
  } else if (form.data < goal.dataCriacao) {
    errors.data = `A data da consulta não pode ser anterior ao primeiro preço, de ${formatarDataNumerica(goal.dataCriacao)}!`;
  }

  const price = interpretarEntradaValor(form.preco);
  if (!errors.preco && !errors.data && goal.historico.some((entry) => entry.data === form.data && entry.preco === price)) {
    errors.preco = 'Esse preço já está registrado nessa data!';
  }

  return errors;
}

export function ModalDetalheMeta({
  acompanhamento,
  origem = null,
  salvando,
  focarFormularioPreco,
  aoFechar,
  aoEditar,
  aoExcluir,
  aoMudarSituacao,
  aoAdicionarPreco,
}: ModalDetalheMetaProps) {
  const [form, setForm] = useState<FormularioPreco>(formularioPrecoVazio);
  const priceRef = useRef<HTMLInputElement>(null);
  const registerButtonRef = useRef<HTMLButtonElement>(null);
  const arrivingRowRef = useRef<HTMLDivElement | null>(null);
  const arrivedIdsRef = useRef(new Set<string>());
  const pendingArrivalRef = useRef<{ ids: Set<string>; acompanhamento: AcompanhamentoMetaDTO } | null>(null);
  const [waitingArrival, setWaitingArrival] = useState(false);
  const [arrival, setArrival] = useState<ChegadaPreco | null>(null);
  const [landedKey, setLandedKey] = useState<number | null>(null);
  const { erros, refFormulario, tocar, enviar, reiniciar } = useValidacaoFormulario(
    form,
    (values) => (acompanhamento ? validarPreco(values, acompanhamento.meta) : {}),
    { limites: { observacao: limitesTexto.observacoes } },
  );

  const goalId = acompanhamento?.meta.id ?? null;
  const goalStatus = acompanhamento?.meta.situacao ?? null;
  const historyScroll = useIndicadoresRolagem<HTMLDivElement>([goalId]);

  useEffect(() => {
    if (!goalId) return;
    setForm(formularioPrecoVazio());
    reiniciar();
  }, [goalId, goalStatus, reiniciar]);

  useEffect(() => {
    pendingArrivalRef.current = null;
    arrivedIdsRef.current = new Set();
    setWaitingArrival(false);
    setArrival(null);
  }, [goalId]);

  useLayoutEffect(() => {
    const pending = pendingArrivalRef.current;
    if (!pending || acompanhamento === pending.acompanhamento) return;

    pendingArrivalRef.current = null;
    setWaitingArrival(false);
    if (!acompanhamento) return;

    setForm(formularioPrecoVazio());
    reiniciar();

    const ids = new Set(acompanhamento.meta.historico.map((entry) => entry.id).filter((id) => !pending.ids.has(id)));
    if (ids.size === 0) return;
    ids.forEach((id) => arrivedIdsRef.current.add(id));

    const history = historyScroll.ref.current;
    const source = priceRef.current ?? registerButtonRef.current;
    const behavior: ScrollBehavior = movimentoReduzido() ? 'auto' : 'smooth';
    const origin = history && source ? source.getBoundingClientRect() : null;
    if (history) {
      if (history.scrollTop > 0) history.scrollTo({ top: 0, behavior });
      revelarTopo(history, ESPACO_CHEGADA_HISTORICO_PX, behavior);
    }
    setArrival((current) => ({ chave: (current?.chave ?? 0) + 1, ids, origem: origin }));
  }, [acompanhamento, historyScroll.ref, reiniciar]);

  const findArrivingRow = useCallback(() => arrivingRowRef.current, []);

  useEffect(() => {
    if (!goalId || !focarFormularioPreco) return;
    priceRef.current?.focus();
  }, [goalId, focarFormularioPreco]);

  const entries = useMemo((): EntradaHistorico[] => {
    if (!acompanhamento) return [];

    return acompanhamento.meta.historico
      .map((entry, index) => {
        const previous = index > 0 ? acompanhamento.meta.historico[index - 1] : undefined;
        const change = previous ? Math.round((entry.preco - previous.preco) * 100) / 100 : 0;
        const percentage = previous && previous.preco > 0 ? (change / previous.preco) * 100 : 0;

        return { entry, change, percentage, first: index === 0 };
      })
      .reverse();
  }, [acompanhamento]);

  if (!acompanhamento) return null;

  const { meta: goal, analise: analysis } = acompanhamento;
  const archived = goal.situacao !== 'ACOMPANHANDO';
  const busy = salvando || waitingArrival;

  const arrivingEntry = arrival ? entries.find(({ entry }) => arrival.ids.has(entry.id)) : undefined;
  const plannedFlight =
    arrival?.origem && arrivingEntry && !movimentoReduzido()
      ? { entrada: arrivingEntry, origem: arrival.origem, chave: arrival.chave }
      : null;
  const flight = plannedFlight && landedKey !== plannedFlight.chave ? plannedFlight : null;
  const arrivalDelay = plannedFlight ? DURACAO_VOO_MOVIMENTACAO_MS : 0;

  const handleRegister = async () => {
    if (busy || !enviar()) return;

    pendingArrivalRef.current = { ids: new Set(goal.historico.map((entry) => entry.id)), acompanhamento };
    setWaitingArrival(true);

    const ok = await aoAdicionarPreco(acompanhamento, {
      preco: interpretarEntradaValor(form.preco) ?? 0,
      data: form.data,
      ...(form.observacao.trim() ? { observacao: form.observacao.trim() } : {}),
    });

    if (!ok) {
      pendingArrivalRef.current = null;
      setWaitingArrival(false);
    }
  };

  return (
    <Modal
      aberto
      origem={origem}
      aoFechar={aoFechar}
      titulo={goal.nome}
      seloTitulo={
        <Selo tom={tomSituacaoMeta[goal.situacao]} ponto={goal.situacao === 'ACOMPANHANDO'}>
          {rotuloSituacaoMeta[goal.situacao]}
        </Selo>
      }
      descricao={`${analysis.quantidadeRegistros} ${analysis.quantidadeRegistros === 1 ? 'registro' : 'registros'} — Atualizado em ${formatarDataNumerica(analysis.ultimaAtualizacao)}`}
      tamanho="xl"
      rodape={
        <>
          <Botao
            className={styles.footerStart}
            variante="ghost"
            icone={Trash2}
            disabled={salvando}
            onClick={() => aoExcluir(acompanhamento)}
          >
            Excluir
          </Botao>
          <Botao variante="secondary" icone={Pencil} disabled={salvando} onClick={() => aoEditar(acompanhamento)}>
            Editar
          </Botao>
          <Botao onClick={aoFechar}>Fechar</Botao>
        </>
      }
    >
      <div className={styles.body}>
        <header className={styles.head}>
          <div className={styles.headMain}>
            <span className={styles.headLabel}>Preço atual</span>
            <ValorMonetario valor={analysis.precoAtual} tamanho="lg" animar />
            {analysis.quantidadeRegistros > 1 ? (
              <VariacaoPreco
                variacao={analysis.variacao}
                percentual={analysis.variacaoPercentual}
                tendencia={analysis.tendencia}
                legenda={LEGENDA_VARIACAO_TOTAL_META}
              />
            ) : (
              <span className={styles.headHint}>Primeiro registro</span>
            )}
          </div>
        </header>

        <p className={juntarClasses(styles.insight, styles[tomLeitura[analysis.leitura]])}>
          <span className={styles.insightDot} aria-hidden="true" />
          {textoLeituraMeta[analysis.leitura]}
        </p>

        <dl className={styles.analysis}>
          <div>
            <dt>Preço inicial</dt>
            <dd>
              <ValorMonetario valor={analysis.precoInicial} tamanho="sm" animar />
            </dd>
          </div>
          <div>
            <dt>Menor preço</dt>
            <dd>
              <ValorMonetario valor={analysis.menorPreco} tamanho="sm" tom="positive" animar />
            </dd>
          </div>
          <div>
            <dt>Maior preço</dt>
            <dd>
              <ValorMonetario valor={analysis.maiorPreco} tamanho="sm" tom="negative" animar />
            </dd>
          </div>
          <div>
            <dt>Preço médio</dt>
            <dd>
              <ValorMonetario valor={analysis.precoMedio} tamanho="sm" tom="muted" animar />
            </dd>
          </div>
          <div>
            <dt>Variação total</dt>
            <dd className={juntarClasses(styles.change, styles[classeTendenciaPreco[analysis.tendencia]])}>
              <ValorMonetario
                valor={analysis.variacao}
                tamanho="sm"
                sinal="auto"
                sinalJuntoAosAlgarismos
                tom={tomPreco(analysis.tendencia)}
                animar
              />
              <span className={styles.changeCaption}>
                {comparacaoComPrecoInicial(analysis.variacaoPercentual)}
              </span>
            </dd>
          </div>
          <div>
            <dt>Abaixo do maior preço</dt>
            <dd>
              <ValorMonetario valor={analysis.economia} tamanho="sm" tom={analysis.economia > 0 ? 'positive' : 'muted'} animar />
            </dd>
          </div>
        </dl>

        <div className={styles.chart}>
          {analysis.quantidadeRegistros > 1 ? (
            <GraficoHistoricoPreco
              historico={goal.historico}
              precoMedio={analysis.precoMedio}
              tendencia={analysis.tendencia}
              {...(arrival ? { pulsoNoUltimo: arrival.chave } : {})}
            />
          ) : (
            <p className={styles.chartHint}>
              A curva de evolução aparece a partir do segundo preço registrado. Consulte o produto de novo em alguns
              dias e anote o valor aqui embaixo.
            </p>
          )}
        </div>

        <section className={styles.register} aria-labelledby="goal-register-title">
          <div className={styles.registerHead}>
            <h3 className={styles.sectionTitle} id="goal-register-title">
              Registrar preço
            </h3>
            <p className={styles.sectionHint}>Consultou de novo? Anote o valor — o anterior continua no histórico.</p>
          </div>

          <form
            ref={refFormulario}
            className={styles.registerFields}
            noValidate
            onSubmit={(event) => {
              event.preventDefault();
              void handleRegister();
            }}
          >
            <CampoValor
              ref={priceRef}
              className={styles.price}
              required
              rotulo="Preço"
              valor={form.preco}
              aoMudar={(value) => setForm((current) => ({ ...current, preco: value }))}
              onBlur={() => tocar('preco')}
              erro={erros.preco}
            />

            <SeletorData
              className={styles.date}
              required
              rotulo="Data"
              min={goal.dataCriacao}
              max={hojeISO()}
              value={form.data}
              onChange={(data) => setForm((current) => ({ ...current, data }))}
              erro={erros.data}
            />

            <CampoTexto
              className={styles.note}
              rotulo="Observação"
              placeholder="Cupom, frete grátis, loja..."
              value={form.observacao}
              onChange={(event) => setForm((current) => ({ ...current, observacao: event.target.value }))}
              onBlur={() => tocar('observacao')}
              limiteCaracteres={limitesTexto.observacoes}
              erro={erros.observacao}
            />

            <Botao ref={registerButtonRef} type="submit" className={styles.registerButton} carregando={busy}>
              Registrar
            </Botao>
          </form>
        </section>

        <div className={styles.aside}>
          <section className={styles.historySection} aria-labelledby="goal-history-title">
            <h3 className={styles.sectionTitle} id="goal-history-title">
              Histórico de preços
            </h3>

            <div
              className={styles.historyFrame}
              {...(historyScroll.acima ? { 'data-acima': '' } : {})}
              {...(historyScroll.abaixo ? { 'data-abaixo': '' } : {})}
            >
              <div
                ref={historyScroll.ref}
                className={styles.historyScroll}
                role="region"
                aria-labelledby="goal-history-title"
                onScroll={historyScroll.medir}
                {...(historyScroll.rolavel ? { tabIndex: 0 } : {})}
              >
                <ul className={styles.history}>
                  {entries.map((entrada, index) => {
                    const arriving = arrivedIdsRef.current.has(entrada.entry.id);
                    return (
                      <li
                        key={entrada.entry.id}
                        className={juntarClasses(styles.item, arriving ? styles.arriving : 'list-item-in')}
                        style={
                          arriving
                            ? ({ '--atraso-chegada': `${arrivalDelay}ms` } as CSSProperties)
                            : ({ '--i': index } as CSSProperties)
                        }
                      >
                        <div ref={entrada === arrivingEntry ? arrivingRowRef : undefined} className={styles.entry}>
                          {conteudoEntrada(entrada)}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </div>
          </section>

          <div className={styles.side}>
            <div className={styles.quickActions}>
              {goal.url ? (
                <a className={styles.link} href={goal.url} target="_blank" rel="noreferrer noopener">
                  <ExternalLink size={16} strokeWidth={2} aria-hidden="true" />
                  Abrir a página do produto
                </a>
              ) : null}

              <span className={styles.statusActions}>
                {archived ? (
                  <Botao variante="secondary" tamanho="sm" icone={RotateCcw} disabled={salvando} onClick={() => aoMudarSituacao(acompanhamento, 'ACOMPANHANDO')}>
                    Voltar a acompanhar
                  </Botao>
                ) : (
                  <>
                    <Botao variante="secondary" tamanho="sm" icone={Check} disabled={salvando} onClick={() => aoMudarSituacao(acompanhamento, 'COMPRADA')}>
                      Marcar como comprado
                    </Botao>
                    <Botao variante="ghost" tamanho="sm" icone={X} disabled={salvando} onClick={() => aoMudarSituacao(acompanhamento, 'CANCELADA')}>
                      Cancelar meta
                    </Botao>
                  </>
                )}
              </span>
            </div>

            {goal.observacoes ? (
              <div className={styles.notes}>
                <span className={styles.notesLabel}>Sua observação</span>
                <p className={styles.notesText}>{goal.observacoes}</p>
              </div>
            ) : null}
          </div>
        </div>
      </div>

      {flight ? (
        <VooMovimentacao
          key={flight.chave}
          origem={flight.origem}
          destino={findArrivingRow}
          aoPousar={() => setLandedKey(flight.chave)}
        >
          <div className={styles.entry}>{conteudoEntrada(flight.entrada)}</div>
        </VooMovimentacao>
      ) : null}
    </Modal>
  );
}
