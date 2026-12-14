import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties, MutableRefObject, RefObject } from 'react';
import { Link } from 'react-router-dom';
import { Check, ExternalLink, Pencil, RotateCcw, ShoppingCart, Trash2, X } from 'lucide-react';
import { DURACAO_VOO_MOVIMENTACAO_MS, ValorMonetario, VooMovimentacao } from '@/components/comum';
import { Selo, Botao, SeletorData, CampoTexto, Modal, CampoValor } from '@/components/ui';
import { LEGENDA_VARIACAO_TOTAL_META, comparacaoComPrecoInicial, textoLeituraMeta, rotuloSituacaoMeta, tomSituacaoMeta } from '@/constants/meta/meta';
import { limitesTexto } from '@/constants/validacao';
import { useIndicadoresRolagem } from '@/hooks/useIndicadoresRolagem';
import { useValidacaoFormulario } from '@/hooks/useValidacaoFormulario';
import type { ErrosCampos } from '@/hooks/useValidacaoFormulario';
import { useTelas } from '@/providers/ProvedorTelas';
import { PARAMETRO_META, caminhos } from '@/routes/caminhos';
import type { AcompanhamentoMetaResponseDTO, AnaliseMetaResponseDTO, MetaPrecoRequestDTO, MetaPrecoResponseDTO, MetaResponseDTO, SituacaoMeta } from '@/types';
import { juntarClasses } from '@/utils/juntarClasses';
import { hojeISO } from '@/utils/data';
import { formatarDataNumerica, interpretarEntradaValor } from '@/utils/formatacao';
import { erroData, erroTexto, erroValor } from '@/utils/validacao';
import { revelarTopo } from '@/utils/rolagem';
import { VariacaoPreco } from './VariacaoPreco';
import { GraficoHistoricoPreco } from './GraficoHistoricoPreco';
import { classeTendenciaPreco, tomLeitura, tomPreco } from './aparencia';
import styles from './ModalDetalheMeta.module.css';

interface ModalDetalheMetaProps {
  acompanhamento: AcompanhamentoMetaResponseDTO | null;
  origem?: DOMRect | null;
  salvando: boolean;
  focarFormularioPreco: boolean;
  aoFechar: () => void;
  aoEditar: (tracking: AcompanhamentoMetaResponseDTO) => void;
  aoExcluir: (tracking: AcompanhamentoMetaResponseDTO) => void;
  aoMudarSituacao: (tracking: AcompanhamentoMetaResponseDTO, status: SituacaoMeta) => void;
  aoAdicionarPreco: (tracking: AcompanhamentoMetaResponseDTO, payload: MetaPrecoRequestDTO) => Promise<boolean>;
}

interface FormularioPreco {
  preco: string;
  data: string;
  observacao: string;
}

interface EntradaHistorico {
  entry: MetaPrecoResponseDTO;
  change: number;
  percentage: number;
  first: boolean;
}

interface ChegadaPreco {
  chave: number;
  ids: ReadonlySet<string>;
  origem: DOMRect | null;
}

interface ChegadaPendente {
  ids: Set<string>;
  acompanhamento: AcompanhamentoMetaResponseDTO;
}

interface VooDoPreco {
  entrada: EntradaHistorico;
  origem: DOMRect;
  chave: number;
}

interface OpcoesChegada {
  goalId: string | null;
  acompanhamento: AcompanhamentoMetaResponseDTO | null;
  historyRef: RefObject<HTMLDivElement>;
  origemDoVoo: () => HTMLElement | null;
  aoChegar: () => void;
}

type FormularioDoPreco = ReturnType<typeof useFormularioPreco>;
type IndicadoresHistorico = ReturnType<typeof useIndicadoresRolagem<HTMLDivElement>>;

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

function erroDaDataDaConsulta(data: string, goal: MetaResponseDTO): string | undefined {
  const erro = erroData(data, { sujeito: 'A data da consulta', ausente: 'Informe a data da consulta!', aceitaFuturo: false });

  if (erro) return erro;
  if (data < goal.dataCriacao) {
    return `A data da consulta não pode ser anterior ao primeiro preço, de ${formatarDataNumerica(goal.dataCriacao)}!`;
  }
  return undefined;
}

function precoJaRegistrado(goal: MetaResponseDTO, form: FormularioPreco): boolean {
  const price = interpretarEntradaValor(form.preco);
  return goal.historico.some((entry) => entry.data === form.data && entry.preco === price);
}

function validarPreco(form: FormularioPreco, goal: MetaResponseDTO): ErrosCampos<FormularioPreco> {
  const errors: ErrosCampos<FormularioPreco> = {
    preco: erroValor(form.preco, {
      sujeito: 'O preço',
      ausente: 'Informe o preço que você consultou!',
      sinal: 'positive',
    }),
    observacao: erroTexto(form.observacao, { sujeito: 'A observação', maximo: limitesTexto.observacoes }),
  };

  const errorDate = erroDaDataDaConsulta(form.data, goal);
  if (errorDate) errors.data = errorDate;

  if (!errors.preco && !errors.data && precoJaRegistrado(goal, form)) {
    errors.preco = 'Esse preço já está registrado nessa data!';
  }

  return errors;
}

function entradasDoHistorico(historico: MetaPrecoResponseDTO[]): EntradaHistorico[] {
  return historico
    .map((entry, index) => {
      const previous = index > 0 ? historico[index - 1] : undefined;
      const change = previous ? Math.round((entry.preco - previous.preco) * 100) / 100 : 0;
      const percentage = previous && previous.preco > 0 ? (change / previous.preco) * 100 : 0;

      return { entry, change, percentage, first: index === 0 };
    })
    .reverse();
}

function revelarHistorico(history: HTMLElement | null, source: HTMLElement | null): DOMRect | null {
  const behavior: ScrollBehavior = movimentoReduzido() ? 'auto' : 'smooth';
  const origin = history && source ? source.getBoundingClientRect() : null;
  if (history) {
    if (history.scrollTop > 0) history.scrollTo({ top: 0, behavior });
    revelarTopo(history, ESPACO_CHEGADA_HISTORICO_PX, behavior);
  }
  return origin;
}

function vooPlanejado(arrival: ChegadaPreco | null, arrivingEntry: EntradaHistorico | undefined): VooDoPreco | null {
  if (!arrival?.origem || !arrivingEntry || movimentoReduzido()) return null;
  return { entrada: arrivingEntry, origem: arrival.origem, chave: arrival.chave };
}

function descricaoDaMeta(analysis: AnaliseMetaResponseDTO): string {
  const registros = analysis.quantidadeRegistros === 1 ? 'registro' : 'registros';
  return `${analysis.quantidadeRegistros} ${registros} — Atualizado em ${formatarDataNumerica(analysis.ultimaAtualizacao)}`;
}

function useFormularioPreco(acompanhamento: AcompanhamentoMetaResponseDTO | null) {
  const [form, setForm] = useState<FormularioPreco>(formularioPrecoVazio);
  const validacao = useValidacaoFormulario(
    form,
    (values) => (acompanhamento ? validarPreco(values, acompanhamento.meta) : {}),
    { limites: { observacao: limitesTexto.observacoes } },
  );
  const { reiniciar } = validacao;

  const goalId = acompanhamento?.meta.id ?? null;
  const goalStatus = acompanhamento?.meta.situacao ?? null;

  const limpar = useCallback(() => {
    setForm(formularioPrecoVazio());
    reiniciar();
  }, [reiniciar]);

  useEffect(() => {
    if (goalId) limpar();
  }, [goalId, goalStatus, limpar]);

  const mudarCampo = <K extends keyof FormularioPreco>(campo: K, valor: FormularioPreco[K]) => {
    setForm((current) => ({ ...current, [campo]: valor }));
  };

  return { ...validacao, form, mudarCampo, limpar };
}

function useChegadaDoPreco({ goalId, acompanhamento, historyRef, origemDoVoo, aoChegar }: OpcoesChegada) {
  const arrivedIdsRef = useRef(new Set<string>());
  const pendingArrivalRef = useRef<ChegadaPendente | null>(null);
  const [aguardando, setAguardando] = useState(false);
  const [chegada, setChegada] = useState<ChegadaPreco | null>(null);
  const origemDoVooRef = useRef(origemDoVoo);
  origemDoVooRef.current = origemDoVoo;

  useEffect(() => {
    pendingArrivalRef.current = null;
    arrivedIdsRef.current = new Set();
    setAguardando(false);
    setChegada(null);
  }, [goalId]);

  useLayoutEffect(() => {
    const pending = pendingArrivalRef.current;
    if (!pending || acompanhamento === pending.acompanhamento) return;

    pendingArrivalRef.current = null;
    setAguardando(false);
    if (!acompanhamento) return;

    aoChegar();

    const ids = new Set(acompanhamento.meta.historico.map((entry) => entry.id).filter((id) => !pending.ids.has(id)));
    if (ids.size === 0) return;
    ids.forEach((id) => arrivedIdsRef.current.add(id));

    const origem = revelarHistorico(historyRef.current, origemDoVooRef.current());
    setChegada((current) => ({ chave: (current?.chave ?? 0) + 1, ids, origem }));
  }, [acompanhamento, historyRef, aoChegar]);

  const aguardar = (atual: AcompanhamentoMetaResponseDTO) => {
    pendingArrivalRef.current = { ids: new Set(atual.meta.historico.map((entry) => entry.id)), acompanhamento: atual };
    setAguardando(true);
  };

  const desistir = () => {
    pendingArrivalRef.current = null;
    setAguardando(false);
  };

  return { aguardando, chegada, idsQueChegaram: arrivedIdsRef, aguardar, desistir };
}

function CabecalhoDoPreco({ analysis }: { analysis: AnaliseMetaResponseDTO }) {
  return (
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
  );
}

function AnaliseDaMeta({ analysis }: { analysis: AnaliseMetaResponseDTO }) {
  return (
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
            tom={tomPreco(analysis.tendencia)}
            animar
          />
          <span className={styles.changeCaption}>{comparacaoComPrecoInicial(analysis.variacaoPercentual)}</span>
        </dd>
      </div>
      <div>
        <dt>Abaixo do maior preço</dt>
        <dd>
          <ValorMonetario valor={analysis.economia} tamanho="sm" tom={analysis.economia > 0 ? 'positive' : 'muted'} animar />
        </dd>
      </div>
    </dl>
  );
}

function GraficoDaMeta({ goal, analysis, pulso }: { goal: MetaResponseDTO; analysis: AnaliseMetaResponseDTO; pulso: number | undefined }) {
  return (
    <div className={styles.chart}>
      {analysis.quantidadeRegistros > 1 ? (
        <GraficoHistoricoPreco
          historico={goal.historico}
          precoMedio={analysis.precoMedio}
          tendencia={analysis.tendencia}
          {...(pulso !== undefined ? { pulsoNoUltimo: pulso } : {})}
        />
      ) : (
        <p className={styles.chartHint}>
          A curva de evolução aparece a partir do segundo preço registrado. Consulte o produto de novo em alguns dias e anote
          o valor aqui embaixo.
        </p>
      )}
    </div>
  );
}

function RegistroDePreco({
  goal,
  formulario,
  busy,
  priceRef,
  registerButtonRef,
  aoEnviar,
}: {
  goal: MetaResponseDTO;
  formulario: FormularioDoPreco;
  busy: boolean;
  priceRef: RefObject<HTMLInputElement>;
  registerButtonRef: RefObject<HTMLButtonElement>;
  aoEnviar: () => void;
}) {
  const { form, erros, tocar, mudarCampo, refFormulario } = formulario;

  return (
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
          aoEnviar();
        }}
      >
        <CampoValor
          ref={priceRef}
          className={styles.price}
          required
          rotulo="Preço"
          valor={form.preco}
          aoMudar={(value) => mudarCampo('preco', value)}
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
          onChange={(data) => mudarCampo('data', data)}
          erro={erros.data}
        />

        <CampoTexto
          className={styles.note}
          rotulo="Observação"
          placeholder="Cupom, frete grátis, loja..."
          value={form.observacao}
          onChange={(event) => mudarCampo('observacao', event.target.value)}
          onBlur={() => tocar('observacao')}
          limiteCaracteres={limitesTexto.observacoes}
          erro={erros.observacao}
        />

        <Botao ref={registerButtonRef} type="submit" className={styles.registerButton} carregando={busy}>
          Registrar
        </Botao>
      </form>
    </section>
  );
}

function HistoricoDePrecos({
  entries,
  historyScroll,
  idsQueChegaram,
  arrivingEntry,
  arrivingRowRef,
  arrivalDelay,
}: {
  entries: EntradaHistorico[];
  historyScroll: IndicadoresHistorico;
  idsQueChegaram: MutableRefObject<Set<string>>;
  arrivingEntry: EntradaHistorico | undefined;
  arrivingRowRef: MutableRefObject<HTMLDivElement | null>;
  arrivalDelay: number;
}) {
  return (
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
              const arriving = idsQueChegaram.current.has(entrada.entry.id);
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
  );
}

function AcoesDaSituacao({
  acompanhamento,
  salvando,
  aoMudarSituacao,
}: {
  acompanhamento: AcompanhamentoMetaResponseDTO;
  salvando: boolean;
  aoMudarSituacao: (tracking: AcompanhamentoMetaResponseDTO, status: SituacaoMeta) => void;
}) {
  if (acompanhamento.meta.situacao !== 'ACOMPANHANDO') {
    return (
      <Botao variante="secondary" tamanho="sm" icone={RotateCcw} disabled={salvando} onClick={() => aoMudarSituacao(acompanhamento, 'ACOMPANHANDO')}>
        Voltar a acompanhar
      </Botao>
    );
  }

  return (
    <>
      <Botao variante="secondary" tamanho="sm" icone={Check} disabled={salvando} onClick={() => aoMudarSituacao(acompanhamento, 'COMPRADA')}>
        Marcar como comprado
      </Botao>
      <Botao variante="ghost" tamanho="sm" icone={X} disabled={salvando} onClick={() => aoMudarSituacao(acompanhamento, 'CANCELADA')}>
        Cancelar meta
      </Botao>
    </>
  );
}

function LateralDaMeta({
  acompanhamento,
  salvando,
  aoMudarSituacao,
}: {
  acompanhamento: AcompanhamentoMetaResponseDTO;
  salvando: boolean;
  aoMudarSituacao: (tracking: AcompanhamentoMetaResponseDTO, status: SituacaoMeta) => void;
}) {
  const { estaOculto } = useTelas();
  const goal = acompanhamento.meta;
  const simulavel = goal.situacao === 'ACOMPANHANDO' && !estaOculto(caminhos.simulacaoCompra);

  return (
    <div className={styles.side}>
      <div className={styles.quickActions}>
        {goal.url ? (
          <a className={styles.link} href={goal.url} target="_blank" rel="noreferrer noopener">
            <ExternalLink size={16} strokeWidth={2} aria-hidden="true" />
            Abrir a página do produto
          </a>
        ) : null}

        {simulavel ? (
          <Link className={styles.link} to={`${caminhos.simulacaoCompra}?${PARAMETRO_META}=${goal.id}`}>
            <ShoppingCart size={16} strokeWidth={2} aria-hidden="true" />
            Simular compra
          </Link>
        ) : null}

        <span className={styles.statusActions}>
          <AcoesDaSituacao acompanhamento={acompanhamento} salvando={salvando} aoMudarSituacao={aoMudarSituacao} />
        </span>
      </div>

      {goal.observacoes ? (
        <div className={styles.notes}>
          <span className={styles.notesLabel}>Sua observação</span>
          <p className={styles.notesText}>{goal.observacoes}</p>
        </div>
      ) : null}
    </div>
  );
}

function RodapeDaMeta({
  acompanhamento,
  salvando,
  aoFechar,
  aoEditar,
  aoExcluir,
}: {
  acompanhamento: AcompanhamentoMetaResponseDTO;
  salvando: boolean;
  aoFechar: () => void;
  aoEditar: (tracking: AcompanhamentoMetaResponseDTO) => void;
  aoExcluir: (tracking: AcompanhamentoMetaResponseDTO) => void;
}) {
  return (
    <>
      <Botao className={styles.footerStart} variante="ghost" icone={Trash2} disabled={salvando} onClick={() => aoExcluir(acompanhamento)}>
        Excluir
      </Botao>
      <Botao variante="secondary" icone={Pencil} disabled={salvando} onClick={() => aoEditar(acompanhamento)}>
        Editar
      </Botao>
      <Botao onClick={aoFechar}>Fechar</Botao>
    </>
  );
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
  const priceRef = useRef<HTMLInputElement>(null);
  const registerButtonRef = useRef<HTMLButtonElement>(null);
  const arrivingRowRef = useRef<HTMLDivElement | null>(null);
  const [landedKey, setLandedKey] = useState<number | null>(null);
  const formulario = useFormularioPreco(acompanhamento);

  const goalId = acompanhamento?.meta.id ?? null;
  const historyScroll = useIndicadoresRolagem<HTMLDivElement>([goalId]);
  const chegada = useChegadaDoPreco({
    goalId,
    acompanhamento,
    historyRef: historyScroll.ref,
    origemDoVoo: () => priceRef.current ?? registerButtonRef.current,
    aoChegar: formulario.limpar,
  });

  const findArrivingRow = useCallback(() => arrivingRowRef.current, []);

  useEffect(() => {
    if (!goalId || !focarFormularioPreco) return;
    priceRef.current?.focus();
  }, [goalId, focarFormularioPreco]);

  const entries = useMemo(() => (acompanhamento ? entradasDoHistorico(acompanhamento.meta.historico) : []), [acompanhamento]);

  if (!acompanhamento) return null;

  const { meta: goal, analise: analysis } = acompanhamento;
  const busy = salvando || chegada.aguardando;
  const arrival = chegada.chegada;

  const arrivingEntry = arrival ? entries.find(({ entry }) => arrival.ids.has(entry.id)) : undefined;
  const plannedFlight = vooPlanejado(arrival, arrivingEntry);
  const flight = plannedFlight && landedKey !== plannedFlight.chave ? plannedFlight : null;
  const arrivalDelay = plannedFlight ? DURACAO_VOO_MOVIMENTACAO_MS : 0;

  const handleRegister = async () => {
    if (busy || !formulario.enviar()) return;

    chegada.aguardar(acompanhamento);
    const { form } = formulario;
    const ok = await aoAdicionarPreco(acompanhamento, {
      preco: interpretarEntradaValor(form.preco) ?? 0,
      data: form.data,
      ...(form.observacao.trim() ? { observacao: form.observacao.trim() } : {}),
    });

    if (!ok) chegada.desistir();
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
      descricao={descricaoDaMeta(analysis)}
      tamanho="xl"
      rodape={
        <RodapeDaMeta
          acompanhamento={acompanhamento}
          salvando={salvando}
          aoFechar={aoFechar}
          aoEditar={aoEditar}
          aoExcluir={aoExcluir}
        />
      }
    >
      <div className={styles.body}>
        <CabecalhoDoPreco analysis={analysis} />

        <p className={juntarClasses(styles.insight, styles[tomLeitura[analysis.leitura]])}>
          <span className={styles.insightDot} aria-hidden="true" />
          {textoLeituraMeta[analysis.leitura]}
        </p>

        <AnaliseDaMeta analysis={analysis} />
        <GraficoDaMeta goal={goal} analysis={analysis} pulso={arrival?.chave} />
        <RegistroDePreco
          goal={goal}
          formulario={formulario}
          busy={busy}
          priceRef={priceRef}
          registerButtonRef={registerButtonRef}
          aoEnviar={() => void handleRegister()}
        />

        <div className={styles.aside}>
          <HistoricoDePrecos
            entries={entries}
            historyScroll={historyScroll}
            idsQueChegaram={chegada.idsQueChegaram}
            arrivingEntry={arrivingEntry}
            arrivingRowRef={arrivingRowRef}
            arrivalDelay={arrivalDelay}
          />
          <LateralDaMeta acompanhamento={acompanhamento} salvando={salvando} aoMudarSituacao={aoMudarSituacao} />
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
