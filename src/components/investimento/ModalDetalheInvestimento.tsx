import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode, RefObject } from 'react';
import { ArrowDownToLine, ArrowUpFromLine, Hash, Pencil, Trash2, TrendingDown, TrendingUp } from 'lucide-react';
import { HistoricoMovimentacoes, NumeroRolante, PercentualComSinal, ValorMonetario } from '@/components/comum';
import type { ChegadaMovimentacao, ItemMovimentacao } from '@/components/comum';
import { GraficoEvolucao } from '@/components/graficos';
import { BlocoCarregando, Botao, CampoSelecao, CampoTexto, CampoValor, EstadoVazio, Modal, SeletorData } from '@/components/ui';
import {
  QUANTIDADE_INICIAL_MOVIMENTACOES,
  ehAcaoPorQuantidade,
  ehAcaoSemQuantidade,
  iconeClasseAtivo,
  nomeDoInvestimento,
  rotuloClasseAtivo,
  rotuloQuantidadeAcoes,
} from '@/constants/investimento/investimento';
import type { AcaoPorQuantidade } from '@/constants/investimento/investimento';
import { DIGITOS_MAXIMOS_QUANTIDADE_ACOES, limitesTexto } from '@/constants/validacao';
import { useDadosAssincronos } from '@/hooks/useDadosAssincronos';
import { useIndicadoresRolagem } from '@/hooks/useIndicadoresRolagem';
import { useValidacaoFormulario } from '@/hooks/useValidacaoFormulario';
import { investimentoService } from '@/services';
import type { ContaResponseDTO, ExtratoInvestimentoResponseDTO, InvestimentoResponseDTO, MovimentacaoInvestimentoResponseDTO } from '@/types';
import { hojeISO } from '@/utils/data';
import { formatarDataNumerica, formatarInteiro } from '@/utils/formatacao';
import { juntarClasses } from '@/utils/juntarClasses';
import { apenasDigitos } from '@/utils/mascaraValor';
import { revelarTopo } from '@/utils/rolagem';
import { corDaClasse, tomRendimento } from './aparencia';
import { opcoesContaMovimentacao } from './contaMovimentacao';
import {
  calcularPrevias,
  formularioVazio,
  gravarRegistro,
  ordemDasAcoes,
  placeholderDescricao,
  textosDoRegistro,
  validarRegistro,
} from './registroInvestimento';
import type { AcaoRegistroInvestimento, FormularioRegistro, GravadoresRegistro, PreviasRegistro } from './registroInvestimento';
import styles from './ModalDetalheInvestimento.module.css';

interface ModalDetalheInvestimentoProps extends GravadoresRegistro {
  investimentoId: string | null;
  acaoInicial: AcaoRegistroInvestimento;
  versao: number;
  contas: ContaResponseDTO[];
  salvando: boolean;
  aoFechar: () => void;
  aoEditar: (investment: InvestimentoResponseDTO) => void;
  aoExcluir: (statement: ExtratoInvestimentoResponseDTO) => void;
}

interface ChegadaPendente {
  ids: Set<string>;
  extrato: ExtratoInvestimentoResponseDTO;
}

interface OpcoesChegada {
  investimentoId: string | null;
  acaoInicial: AcaoRegistroInvestimento;
  statement: ExtratoInvestimentoResponseDTO | null;
  erro: Error | null;
  historyRef: RefObject<HTMLDivElement>;
  buttonRef: RefObject<HTMLButtonElement>;
  aoChegar: () => void;
}

type RegistroInvestimento = ReturnType<typeof useRegistroInvestimento>;
type IndicadoresHistorico = ReturnType<typeof useIndicadoresRolagem<HTMLDivElement>>;

interface SecaoRegistroProps {
  investment: InvestimentoResponseDTO;
  registro: RegistroInvestimento;
  contas: ContaResponseDTO[];
  busy: boolean;
  firstFieldRef: RefObject<HTMLInputElement>;
  registerButtonRef: RefObject<HTMLButtonElement>;
  aoEnviar: () => void;
  aoInformarQuantidade: () => void;
}

interface CamposRegistroProps {
  investment: InvestimentoResponseDTO;
  share: AcaoPorQuantidade | null;
  registro: RegistroInvestimento;
  contas: ContaResponseDTO[];
  busy: boolean;
  firstFieldRef: RefObject<HTMLInputElement>;
  registerButtonRef: RefObject<HTMLButtonElement>;
  aoEnviar: () => void;
}

interface PreviasProps {
  previas: PreviasRegistro;
  investment: InvestimentoResponseDTO;
  conta: ContaResponseDTO | undefined;
  temValor: boolean;
}

const ESPACO_CHEGADA_HISTORICO_PX = 176;

function juntarDetalhes(parts: ReactNode[]): ReactNode {
  const present = parts.filter((part) => part !== undefined && part !== null && part !== '');
  if (present.length === 0) return undefined;
  return present.map((part, index) => (
    <span key={index}>
      {index > 0 ? ' — ' : null}
      {part}
    </span>
  ));
}

function negociacao(movement: MovimentacaoInvestimentoResponseDTO): ReactNode {
  if (movement.quantidade === undefined || movement.precoUnitario === undefined) return undefined;
  return (
    <>
      {rotuloQuantidadeAcoes(movement.quantidade)} a{' '}
      <ValorMonetario className={styles.detailValue} valor={movement.precoUnitario} tamanho="sm" />
      {movement.taxas ? (
        <>
          {' '}mais <ValorMonetario className={styles.detailValue} valor={movement.taxas} tamanho="sm" /> de taxas
        </>
      ) : null}
    </>
  );
}

function comDetalhe(detail: ReactNode): Pick<ItemMovimentacao, 'detalhe'> {
  return detail ? { detalhe: detail } : {};
}

function itemDeAporteOuResgate(movement: MovimentacaoInvestimentoResponseDTO): ItemMovimentacao {
  const contribution = movement.tipo === 'APORTE';
  const byQuantity = movement.quantidade !== undefined;
  const account = movement.nomeConta ? `${contribution ? 'De' : 'Para'} ${movement.nomeConta}` : undefined;

  return {
    id: movement.id,
    data: movement.data,
    titulo: byQuantity ? (contribution ? 'Compra' : 'Venda') : contribution ? 'Aporte' : 'Resgate',
    ...comDetalhe(juntarDetalhes([negociacao(movement), account, movement.descricao])),
    valor: movement.valor,
    sinal: contribution ? 'plus' : 'auto',
    tom: contribution ? 'accent' : 'neutral',
    icone: contribution ? ArrowDownToLine : ArrowUpFromLine,
    saldoApos: movement.saldoApos,
  };
}

function itemDePosicaoInformada(movement: MovimentacaoInvestimentoResponseDTO): ItemMovimentacao {
  return {
    id: movement.id,
    data: movement.data,
    titulo: 'Posição informada',
    ...comDetalhe(juntarDetalhes([negociacao(movement), movement.descricao])),
    valor: movement.valor,
    sinal: 'auto',
    tom: 'neutral',
    icone: Hash,
    saldoApos: movement.saldoApos,
  };
}

function itemDeRendimento(movement: MovimentacaoInvestimentoResponseDTO): ItemMovimentacao {
  const gain = movement.valor >= 0;
  const quote =
    movement.precoUnitario !== undefined ? (
      <>
        Cotação de <ValorMonetario className={styles.detailValue} valor={movement.precoUnitario} tamanho="sm" />
      </>
    ) : undefined;

  return {
    id: movement.id,
    data: movement.data,
    titulo: gain ? 'Rendimento' : 'Desvalorização',
    ...comDetalhe(juntarDetalhes([quote, movement.descricao])),
    valor: movement.valor,
    sinal: 'auto',
    tom: movement.valor === 0 ? 'neutral' : gain ? 'positive' : 'negative',
    icone: gain ? TrendingUp : TrendingDown,
    saldoApos: movement.saldoApos,
  };
}

function paraItem(movement: MovimentacaoInvestimentoResponseDTO): ItemMovimentacao {
  if (movement.tipo === 'APORTE' || movement.tipo === 'RESGATE') return itemDeAporteOuResgate(movement);
  if (movement.quantidade !== undefined) return itemDePosicaoInformada(movement);
  return itemDeRendimento(movement);
}

function descricaoDoInvestimento(investment: InvestimentoResponseDTO): string {
  const atualizado = ehAcaoPorQuantidade(investment) ? 'Cotação atualizada' : 'Saldo atualizado';
  return `${rotuloClasseAtivo[investment.classeAtivo]} — ${investment.instituicao} — ${atualizado} em ${formatarDataNumerica(investment.dataAtualizacao)}`;
}

function idsNovos(statement: ExtratoInvestimentoResponseDTO, anteriores: Set<string>): Set<string> {
  return new Set(statement.movimentacoes.map((movement) => movement.id).filter((id) => !anteriores.has(id)));
}

function revelarHistorico(history: HTMLElement | null, button: HTMLElement | null): DOMRect | null {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const behavior: ScrollBehavior = reduceMotion ? 'auto' : 'smooth';
  const origin = history && button ? button.getBoundingClientRect() : null;
  if (history) {
    if (history.scrollTop > 0) history.scrollTo({ top: 0, behavior });
    revelarTopo(history, ESPACO_CHEGADA_HISTORICO_PX, behavior);
  }
  return origin;
}

function useRegistroInvestimento(
  investimentoId: string | null,
  acaoInicial: AcaoRegistroInvestimento,
  investment: InvestimentoResponseDTO | undefined,
) {
  const [action, setAction] = useState<AcaoRegistroInvestimento>(acaoInicial);
  const [form, setForm] = useState<FormularioRegistro>(formularioVazio);

  const validacao = useValidacaoFormulario(
    form,
    (values) => validarRegistro(values, action, investment),
    { limites: { descricao: limitesTexto.descricao } },
  );
  const { reiniciar } = validacao;

  useEffect(() => {
    if (!investimentoId) return;
    setAction(acaoInicial);
    setForm(formularioVazio());
    reiniciar();
  }, [investimentoId, acaoInicial, reiniciar]);

  const limpar = useCallback(() => {
    setForm(formularioVazio());
    reiniciar();
  }, [reiniciar]);

  const trocarAcao = (next: AcaoRegistroInvestimento) => {
    if (next === action) return;
    setAction(next);
    limpar();
  };

  const mudarCampo = useCallback(<K extends keyof FormularioRegistro>(campo: K, valor: FormularioRegistro[K]) => {
    setForm((current) => ({ ...current, [campo]: valor }));
  }, []);

  return { ...validacao, action, form, mudarCampo, trocarAcao, limpar };
}

function useChegadaNoHistorico({ investimentoId, acaoInicial, statement, erro, historyRef, buttonRef, aoChegar }: OpcoesChegada) {
  const [aguardando, setAguardando] = useState(false);
  const [chegada, setChegada] = useState<ChegadaMovimentacao | null>(null);
  const pendingArrivalRef = useRef<ChegadaPendente | null>(null);

  useEffect(() => {
    if (!investimentoId) return;
    pendingArrivalRef.current = null;
    setAguardando(false);
    setChegada(null);
  }, [investimentoId, acaoInicial]);

  useLayoutEffect(() => {
    const pending = pendingArrivalRef.current;
    if (!pending) return;
    if (!erro && (!statement || statement === pending.extrato)) return;

    pendingArrivalRef.current = null;
    setAguardando(false);
    aoChegar();
    if (erro || !statement) return;

    const ids = idsNovos(statement, pending.ids);
    if (ids.size === 0) return;

    const origem = revelarHistorico(historyRef.current, buttonRef.current);
    setChegada((current) => ({ chave: (current?.chave ?? 0) + 1, ids, origem }));
  }, [statement, erro, historyRef, buttonRef, aoChegar]);

  const aguardar = (extrato: ExtratoInvestimentoResponseDTO) => {
    pendingArrivalRef.current = { ids: new Set(extrato.movimentacoes.map((movement) => movement.id)), extrato };
    setAguardando(true);
  };

  const desistir = () => {
    pendingArrivalRef.current = null;
    setAguardando(false);
  };

  return { aguardando, chegada, aguardar, desistir };
}

function FatosDaAcao({ share }: { share: AcaoPorQuantidade }) {
  return (
    <dl className={styles.facts}>
      <div>
        <dt>Quantidade</dt>
        <dd>
          <NumeroRolante texto={formatarInteiro(share.quantidade)} /> {share.quantidade === 1 ? 'ação' : 'ações'}
        </dd>
      </div>
      <div>
        <dt>Preço médio</dt>
        <dd>{share.precoMedio !== undefined ? <ValorMonetario valor={share.precoMedio} tamanho="sm" animar /> : '—'}</dd>
      </div>
      <div>
        <dt>Cotação atual</dt>
        <dd>{share.cotacao !== undefined ? <ValorMonetario valor={share.cotacao} tamanho="sm" animar /> : '—'}</dd>
      </div>
      <div>
        <dt>Total investido</dt>
        <dd>
          <ValorMonetario valor={share.aportado} tamanho="sm" animar />
        </dd>
      </div>
    </dl>
  );
}

function FatosPorValor({ investment, statement }: { investment: InvestimentoResponseDTO; statement: ExtratoInvestimentoResponseDTO }) {
  return (
    <dl className={styles.facts}>
      <div>
        <dt>Total aportado</dt>
        <dd>
          <ValorMonetario valor={investment.aportado} tamanho="sm" animar />
        </dd>
      </div>
      <div>
        <dt>Aportes</dt>
        <dd>
          <NumeroRolante texto={formatarInteiro(statement.quantidadeAportes)} />{' '}
          {statement.quantidadeAportes === 1 ? 'registro' : 'registros'}
        </dd>
      </div>
      <div>
        <dt>Último aporte</dt>
        <dd>{statement.ultimoAporte ? <NumeroRolante texto={formatarDataNumerica(statement.ultimoAporte)} /> : '—'}</dd>
      </div>
      <div>
        <dt>Aplicado desde</dt>
        <dd className="tabular">{formatarDataNumerica(investment.dataInicio)}</dd>
      </div>
    </dl>
  );
}

function ResumoInvestimento({ investment, statement }: { investment: InvestimentoResponseDTO; statement: ExtratoInvestimentoResponseDTO }) {
  const Icon = iconeClasseAtivo[investment.classeAtivo];

  return (
    <div className={styles.overview}>
      <header className={styles.head}>
        <span className={styles.iconBox} style={{ color: corDaClasse(investment.classeAtivo) }} aria-hidden="true">
          <Icon size={20} strokeWidth={1.75} />
        </span>
        <div className={styles.headMain}>
          <span className={styles.headLabel}>Saldo atual</span>
          <ValorMonetario valor={investment.valorAtual} tamanho="lg" animar />
        </div>
        <div className={styles.headResult}>
          <span className={styles.headLabel}>Rendimento acumulado</span>
          <span className={styles.pair}>
            <ValorMonetario
              valor={statement.posicao.rendimento}
              tom={tomRendimento(statement.posicao.rendimento)}
              sinal="auto"
              animar
            />
            <PercentualComSinal valor={statement.posicao.rentabilidade * 100} />
          </span>
        </div>
      </header>

      {ehAcaoPorQuantidade(investment) ? (
        <FatosDaAcao share={investment} />
      ) : (
        <FatosPorValor investment={investment} statement={statement} />
      )}
    </div>
  );
}

function SecaoEvolucao({ statement, pulso }: { statement: ExtratoInvestimentoResponseDTO; pulso: number | undefined }) {
  return (
    <section className={juntarClasses(styles.block, styles.evolution)} aria-labelledby="investment-evolution-title">
      <h3 className={styles.sectionTitle} id="investment-evolution-title">
        Evolução
      </h3>
      <p className={styles.sectionHint}>
        A distância entre a área e a linha tracejada é o rendimento: o tracejado soma só o dinheiro que você colocou.
      </p>
      <GraficoEvolucao dados={statement.evolucao} altura={220} rotuloValor="Saldo" pulsoNoUltimo={pulso} />
    </section>
  );
}

function AvisoAcaoPorValor({ aoInformarQuantidade }: { aoInformarQuantidade: () => void }) {
  return (
    <div className={styles.notice}>
      <p className={styles.noticeText}>
        Esta ação ainda é acompanhada pelo valor. Informe o código e quantas ações você tem para registrar compras,
        vendas e cotações.
      </p>
      <Botao variante="secondary" tamanho="sm" icone={Hash} onClick={aoInformarQuantidade}>
        Informar quantidade
      </Botao>
    </div>
  );
}

function SeletorAcaoRegistro({ registro, porQuantidade }: { registro: RegistroInvestimento; porQuantidade: boolean }) {
  const texts = textosDoRegistro(porQuantidade);

  return (
    <div className={styles.registerHead}>
      <h3 className={styles.sectionTitle} id="investment-register-title">
        Registrar movimentação
      </h3>
      <div className={styles.segmented} role="group" aria-label="Tipo de registro">
        {ordemDasAcoes.map((option) => (
          <button
            key={option}
            type="button"
            className={juntarClasses(styles.segment, registro.action === option && styles.segmentActive)}
            aria-pressed={registro.action === option}
            onClick={() => registro.trocarAcao(option)}
          >
            {texts[option].segmento}
          </button>
        ))}
      </div>
    </div>
  );
}

function CamposRegistro({
  investment,
  share,
  registro,
  contas,
  busy,
  firstFieldRef,
  registerButtonRef,
  aoEnviar,
}: CamposRegistroProps) {
  const { action, form, erros, tocar, mudarCampo, refFormulario } = registro;
  const texts = textosDoRegistro(share !== null);
  const trade = share !== null && action !== 'saldo';
  const accountOptions = useMemo(() => opcoesContaMovimentacao(contas, 'Nenhuma — Fora do Prisma'), [contas]);

  return (
    <form
      ref={refFormulario}
      className={juntarClasses(
        styles.registerFields,
        trade ? styles.registerFieldsTrade : action !== 'saldo' && styles.registerFieldsWithAccount,
      )}
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        aoEnviar();
      }}
    >
      {trade ? (
        <CampoTexto
          ref={firstFieldRef}
          required
          rotulo="Quantidade"
          placeholder="100"
          inputMode="numeric"
          value={form.quantidade}
          onChange={(event) => mudarCampo('quantidade', apenasDigitos(event.target.value))}
          onBlur={() => tocar('quantidade')}
          maxLength={DIGITOS_MAXIMOS_QUANTIDADE_ACOES}
          erro={erros.quantidade}
        />
      ) : null}

      <CampoValor
        ref={trade ? undefined : firstFieldRef}
        required
        rotulo={texts[action].valor}
        valor={form.valor}
        aoMudar={(value) => mudarCampo('valor', value)}
        onBlur={() => tocar('valor')}
        erro={erros.valor}
      />

      {trade ? (
        <CampoValor
          rotulo="Taxas"
          valor={form.taxas}
          aoMudar={(value) => mudarCampo('taxas', value)}
          onBlur={() => tocar('taxas')}
          erro={erros.taxas}
        />
      ) : null}

      <SeletorData
        required
        rotulo="Data"
        min={investment.dataAtualizacao}
        max={hojeISO()}
        value={form.data}
        onChange={(data) => mudarCampo('data', data)}
        erro={erros.data}
      />

      {action === 'saldo' ? null : (
        <CampoSelecao
          className={styles.account}
          rotulo={action === 'aporte' ? 'Saiu de qual conta?' : 'Voltou para qual conta?'}
          opcoes={accountOptions}
          value={form.idConta}
          onChange={(idConta) => mudarCampo('idConta', idConta)}
        />
      )}

      <CampoTexto
        className={styles.note}
        rotulo="Descrição"
        placeholder={placeholderDescricao(share !== null, action)}
        value={form.descricao}
        onChange={(event) => mudarCampo('descricao', event.target.value)}
        onBlur={() => tocar('descricao')}
        limiteCaracteres={limitesTexto.descricao}
        erro={erros.descricao}
      />

      <Botao
        ref={registerButtonRef}
        type="submit"
        className={styles.registerButton}
        carregando={busy}
        disabled={false}
        aria-disabled={busy}
      >
        {texts[action].botao}
      </Botao>
    </form>
  );
}

function PreviasPorValor({ previas, investment, conta, temValor }: PreviasProps) {
  return (
    <>
      {previas.aporte !== null ? (
        <p className={styles.preview}>
          O saldo passa para <ValorMonetario valor={previas.aporte.saldo} tamanho="sm" /> e o total aportado para{' '}
          <ValorMonetario valor={previas.aporte.aportado} tamanho="sm" />
          {conta ? `, e ${conta.nome} perde o mesmo valor` : ''}.
        </p>
      ) : null}
      {previas.resgate !== null ? (
        <p className={styles.preview}>
          O saldo passa para <ValorMonetario valor={previas.resgate.saldo} tamanho="sm" /> e o total aportado para{' '}
          <ValorMonetario valor={previas.resgate.aportado} tamanho="sm" />
          {conta ? `, e o valor volta para ${conta.nome}` : ''}.
        </p>
      ) : null}
      {previas.saldo !== null && temValor ? (
        <p className={styles.preview}>
          {previas.saldo >= 0 ? 'Rendimento de ' : 'Desvalorização de '}
          <ValorMonetario valor={previas.saldo} tamanho="sm" sinal="auto" tom={tomRendimento(previas.saldo)} /> desde{' '}
          {formatarDataNumerica(investment.dataAtualizacao)}.
        </p>
      ) : null}
    </>
  );
}

function PreviasDaAcao({ previas, investment, conta }: PreviasProps) {
  return (
    <>
      {previas.compra !== null ? (
        <p className={styles.preview}>
          Total de <ValorMonetario valor={previas.compra.total} tamanho="sm" />. Você passa a ter{' '}
          {rotuloQuantidadeAcoes(previas.compra.quantity)}, a preço médio de{' '}
          <ValorMonetario valor={previas.compra.averagePrice} tamanho="sm" />
          {conta ? `, e ${conta.nome} perde o total` : ''}.
        </p>
      ) : null}
      {previas.venda !== null ? (
        <p className={styles.preview}>
          Você recebe <ValorMonetario valor={previas.venda.received} tamanho="sm" />, com{' '}
          {previas.venda.result >= 0 ? 'lucro' : 'prejuízo'} de{' '}
          <ValorMonetario valor={previas.venda.result} tamanho="sm" sinal="auto" tom={tomRendimento(previas.venda.result)} /> sobre o
          preço médio.{' '}
          {previas.venda.remaining > 0 ? `Ficam ${rotuloQuantidadeAcoes(previas.venda.remaining)}` : 'A posição fica zerada'}
          {conta ? `, e o valor volta para ${conta.nome}` : ''}.
        </p>
      ) : null}
      {previas.cotacao !== null ? (
        <p className={styles.preview}>
          O saldo passa para <ValorMonetario valor={previas.cotacao.balance} tamanho="sm" />, com{' '}
          {previas.cotacao.difference >= 0 ? 'rendimento' : 'desvalorização'} de{' '}
          <ValorMonetario valor={previas.cotacao.difference} tamanho="sm" sinal="auto" tom={tomRendimento(previas.cotacao.difference)} />{' '}
          desde {formatarDataNumerica(investment.dataAtualizacao)}.
        </p>
      ) : null}
    </>
  );
}

function SecaoRegistro({
  investment,
  registro,
  contas,
  busy,
  firstFieldRef,
  registerButtonRef,
  aoEnviar,
  aoInformarQuantidade,
}: SecaoRegistroProps) {
  const share = ehAcaoPorQuantidade(investment) ? investment : null;
  const previas = calcularPrevias(registro.form, registro.action, investment);
  const conta = contas.find((account) => account.id === registro.form.idConta);
  const previasProps = { previas, investment, conta, temValor: registro.form.valor !== '' };

  return (
    <section className={styles.register} aria-labelledby="investment-register-title">
      {ehAcaoSemQuantidade(investment) ? <AvisoAcaoPorValor aoInformarQuantidade={aoInformarQuantidade} /> : null}

      <SeletorAcaoRegistro registro={registro} porQuantidade={share !== null} />
      <p className={styles.sectionHint}>{textosDoRegistro(share !== null)[registro.action].dica}</p>

      <CamposRegistro
        investment={investment}
        share={share}
        registro={registro}
        contas={contas}
        busy={busy}
        firstFieldRef={firstFieldRef}
        registerButtonRef={registerButtonRef}
        aoEnviar={aoEnviar}
      />

      <PreviasPorValor {...previasProps} />
      <PreviasDaAcao {...previasProps} />
    </section>
  );
}

function SecaoHistorico({
  porQuantidade,
  historyScroll,
  items,
  chegada,
}: {
  porQuantidade: boolean;
  historyScroll: IndicadoresHistorico;
  items: ItemMovimentacao[];
  chegada: ChegadaMovimentacao | null;
}) {
  return (
    <section className={juntarClasses(styles.block, styles.history)} aria-labelledby="investment-history-title">
      <h3 className={styles.sectionTitle} id="investment-history-title">
        Histórico
      </h3>
      <p className={styles.sectionHint}>
        {porQuantidade
          ? 'Compras, vendas e cotações em linhas separadas, do mais recente ao mais antigo.'
          : 'Aportes, resgates e rendimentos em linhas separadas, do mais recente ao mais antigo.'}
      </p>
      <div
        className={styles.historyFrame}
        {...(historyScroll.acima ? { 'data-acima': '' } : {})}
        {...(historyScroll.abaixo ? { 'data-abaixo': '' } : {})}
      >
        <div
          ref={historyScroll.ref}
          className={styles.historyScroll}
          role="region"
          aria-labelledby="investment-history-title"
          onScroll={historyScroll.medir}
          {...(historyScroll.rolavel ? { tabIndex: 0 } : {})}
        >
          <HistoricoMovimentacoes itens={items} quantidadeInicial={QUANTIDADE_INICIAL_MOVIMENTACOES} chegada={chegada} />
        </div>
      </div>
    </section>
  );
}

function RodapeDetalhe({
  statement,
  investment,
  salvando,
  aoFechar,
  aoEditar,
  aoExcluir,
}: {
  statement: ExtratoInvestimentoResponseDTO | null;
  investment: InvestimentoResponseDTO | undefined;
  salvando: boolean;
  aoFechar: () => void;
  aoEditar: (investment: InvestimentoResponseDTO) => void;
  aoExcluir: (statement: ExtratoInvestimentoResponseDTO) => void;
}) {
  return (
    <>
      <Botao
        className={styles.footerStart}
        variante="ghost"
        icone={Trash2}
        disabled={salvando || !statement}
        onClick={() => statement && aoExcluir(statement)}
      >
        Excluir
      </Botao>
      <Botao variante="secondary" icone={Pencil} disabled={salvando || !investment} onClick={() => investment && aoEditar(investment)}>
        Editar
      </Botao>
      <Botao onClick={aoFechar}>Fechar</Botao>
    </>
  );
}

function FalhaAoCarregar({ erro, recarregar }: { erro: Error | null; recarregar: () => void }) {
  return (
    <EstadoVazio
      titulo="Não foi possível carregar o investimento"
      descricao={erro?.message ?? 'Tente de novo em alguns instantes.'}
      acao={
        <Botao variante="secondary" onClick={recarregar}>
          Tentar de novo
        </Botao>
      }
    />
  );
}

export function ModalDetalheInvestimento(props: ModalDetalheInvestimentoProps) {
  const { investimentoId, acaoInicial, versao, contas, salvando, aoFechar, aoEditar, aoExcluir } = props;
  const firstFieldRef = useRef<HTMLInputElement>(null);
  const registerButtonRef = useRef<HTMLButtonElement>(null);

  const fetchStatement = useCallback(
    (signal: AbortSignal) =>
      investimentoId ? investimentoService.buscarExtrato(investimentoId, signal) : Promise.resolve(null),
    [investimentoId],
  );
  const { dados: statement, carregando, erro, recarregar } = useDadosAssincronos(fetchStatement, [investimentoId, versao]);

  const investment = statement?.posicao.investimento;
  const registro = useRegistroInvestimento(investimentoId, acaoInicial, investment);

  useEffect(() => {
    if (!investimentoId || !statement) return;
    firstFieldRef.current?.focus();
  }, [investimentoId, statement === null]);

  const historyScroll = useIndicadoresRolagem<HTMLDivElement>([investimentoId, statement !== null]);
  const chegada = useChegadaNoHistorico({
    investimentoId,
    acaoInicial,
    statement,
    erro,
    historyRef: historyScroll.ref,
    buttonRef: registerButtonRef,
    aoChegar: registro.limpar,
  });

  const items = useMemo(() => (statement ? statement.movimentacoes.map(paraItem) : []), [statement]);

  if (!investimentoId) return null;

  const busy = salvando || chegada.aguardando;

  const handleRegister = async () => {
    if (!investment || !statement || busy || !registro.enviar()) return;

    chegada.aguardar(statement);
    const conta = contas.find((account) => account.id === registro.form.idConta);
    const ok = await gravarRegistro(investment, registro.form, registro.action, conta, props);
    if (!ok) chegada.desistir();
  };

  return (
    <Modal
      aberto
      aoFechar={aoFechar}
      titulo={investment ? nomeDoInvestimento(investment) : 'Investimento'}
      descricao={investment ? descricaoDoInvestimento(investment) : undefined}
      tamanho="xl"
      rodape={
        <RodapeDetalhe
          statement={statement}
          investment={investment}
          salvando={salvando}
          aoFechar={aoFechar}
          aoEditar={aoEditar}
          aoExcluir={aoExcluir}
        />
      }
    >
      {!statement && carregando ? (
        <BlocoCarregando linhas={4} altura={320} />
      ) : erro || !statement || !investment ? (
        <FalhaAoCarregar erro={erro} recarregar={recarregar} />
      ) : (
        <div className={styles.body} aria-busy={carregando}>
          <ResumoInvestimento investment={investment} statement={statement} />
          <SecaoEvolucao statement={statement} pulso={chegada.chegada?.chave} />
          <SecaoRegistro
            investment={investment}
            registro={registro}
            contas={contas}
            busy={busy}
            firstFieldRef={firstFieldRef}
            registerButtonRef={registerButtonRef}
            aoEnviar={() => void handleRegister()}
            aoInformarQuantidade={() => aoEditar(investment)}
          />
          <SecaoHistorico
            porQuantidade={ehAcaoPorQuantidade(investment)}
            historyScroll={historyScroll}
            items={items}
            chegada={chegada.chegada}
          />
        </div>
      )}
    </Modal>
  );
}
