import { useEffect, useMemo, useState } from 'react';
import type { KeyboardEvent } from 'react';
import { ValorMonetario } from '@/components/comum';
import { Botao, SeletorData, CampoTexto, Modal, CampoSelecao, AreaTexto, CampoValor, Interruptor } from '@/components/ui';
import {
  ocorrenciasMensais,
  opcoesFrequencia,
  rotuloFrequencia,
  rotuloSituacaoRecorrente,
  rotuloTipoRecorrente,
  situacoesRecorrente,
  tiposRecorrente,
} from '@/constants/recorrente/recorrente';
import { limitesTexto } from '@/constants/validacao';
import { useValidacaoFormulario } from '@/hooks/useValidacaoFormulario';
import type { ErrosCampos } from '@/hooks/useValidacaoFormulario';
import type {
  CategoriaResponseDTO,
  RecorrenteResponseDTO,
  Frequencia,
  Opcao,
  OrigemResponseDTO,
  RecorrenteRequestDTO,
  SituacaoRecorrente,
  TipoRecorrente,
} from '@/types';
import { hojeISO } from '@/utils/data';
import { interpretarEntradaValor, paraEntradaValor } from '@/utils/formatacao';
import { juntarClasses } from '@/utils/juntarClasses';
import { erroData, erroTexto, erroValor } from '@/utils/validacao';
import { dicaLancamentoAutomatico, origemEhCartaoCredito, origemEhCartaoVale, ExplicacaoLancamentoAutomatico } from './lancamentoAutomatico';
import styles from './FormularioRecorrente.module.css';

interface ModalFormularioRecorrenteProps {
  aberto: boolean;
  recorrente: RecorrenteResponseDTO | null;
  categorias: CategoriaResponseDTO[];
  origens: OrigemResponseDTO[];
  salvando: boolean;
  aoEnviar: (payload: RecorrenteRequestDTO) => void;
  aoFechar: () => void;
}

interface EstadoFormulario {
  tipo: TipoRecorrente;
  descricao: string;
  valor: string;
  idCategoria: string;
  frequencia: Frequencia;
  proximoVencimento: string;
  idOrigem: string;
  situacao: SituacaoRecorrente;
  lancarAutomaticamente: boolean;
  observacoes: string;
}

const limites = { descricao: limitesTexto.descricao, observacoes: limitesTexto.observacoes };

const opcoesSituacao: Opcao[] = situacoesRecorrente.map((status) => ({ valor: status, rotulo: rotuloSituacaoRecorrente[status] }));

function estadoInicial(recorrente: RecorrenteResponseDTO | null): EstadoFormulario {
  return {
    tipo: recorrente?.tipo ?? 'DESPESA',
    descricao: recorrente?.descricao ?? '',
    valor: recorrente ? paraEntradaValor(recorrente.valor) : '',
    idCategoria: recorrente?.categoria?.id ?? '',
    frequencia: recorrente?.frequencia ?? 'MENSAL',
    proximoVencimento: recorrente?.proximoVencimento ?? hojeISO(),
    idOrigem: recorrente?.idOrigem ?? '',
    situacao: recorrente?.situacao ?? 'ATIVO',
    lancarAutomaticamente: recorrente?.lancarAutomaticamente ?? false,
    observacoes: recorrente?.observacoes ?? '',
  };
}

function aceitaOrigem(tipo: TipoRecorrente, origem: OrigemResponseDTO): boolean {
  if (tipo === 'DESPESA') return true;
  return origem.grupo === 'CONTA' || origemEhCartaoVale(origem);
}

function nomeDoTipo(tipo: TipoRecorrente): string {
  return tipo === 'RECEITA' ? 'receita' : 'despesa';
}

function errosDosValores(form: EstadoFormulario, nome: string): ErrosCampos<EstadoFormulario> {
  return {
    descricao: erroTexto(form.descricao, {
      sujeito: `A descrição da ${nome}`,
      ausente: `Informe a descrição da ${nome}!`,
      maximo: limitesTexto.descricao,
    }),
    valor: erroValor(form.valor, {
      sujeito: `O valor da ${nome}`,
      ausente: `Informe o valor da ${nome}!`,
      sinal: 'positive',
    }),
    observacoes: erroTexto(form.observacoes, { sujeito: 'A observação', maximo: limitesTexto.observacoes }),
  };
}

function errosDasEscolhas(form: EstadoFormulario, nome: string): ErrosCampos<EstadoFormulario> {
  const evento = form.tipo === 'RECEITA' ? 'recebimento' : 'vencimento';
  const errors: ErrosCampos<EstadoFormulario> = {
    proximoVencimento: erroData(form.proximoVencimento, {
      sujeito: `A data do próximo ${evento}`,
      ausente: `Informe a data do próximo ${evento}!`,
      aceitaFuturo: true,
    }),
  };

  if (!form.idOrigem) {
    errors.idOrigem = form.tipo === 'RECEITA' ? 'Escolha a conta ou o vale em que a receita entra!' : 'Escolha a conta ou o cartão que paga esta despesa!';
  }
  if (form.lancarAutomaticamente && !form.idCategoria) {
    errors.idCategoria = `Escolha a categoria para a ${nome} ser lançada automaticamente!`;
  }

  return errors;
}

function validar(form: EstadoFormulario): ErrosCampos<EstadoFormulario> {
  const nome = nomeDoTipo(form.tipo);
  return { ...errosDosValores(form, nome), ...errosDasEscolhas(form, nome) };
}

function automaticoPadrao(tipo: TipoRecorrente, source: OrigemResponseDTO | undefined): boolean {
  return tipo === 'RECEITA' ? Boolean(source) : origemEhCartaoCredito(source);
}

function opcoesDeCategoria(categorias: CategoriaResponseDTO[], tipo: TipoRecorrente): Opcao[] {
  return categorias.filter((item) => item.tipo === tipo).map((item) => ({ valor: item.id, rotulo: item.nome }));
}

function opcoesDeOrigem(origens: OrigemResponseDTO[], tipo: TipoRecorrente): Opcao[] {
  return origens
    .filter((source) => aceitaOrigem(tipo, source))
    .map((source) => ({ valor: source.id, rotulo: source.grupo === 'CARTAO' ? `${source.nome} (cartão)` : source.nome }));
}

function comNovoTipo(current: EstadoFormulario, tipo: TipoRecorrente, origens: OrigemResponseDTO[], manterAutomatico: boolean): EstadoFormulario {
  const source = origens.find((item) => item.id === current.idOrigem);
  const keepSource = source ? aceitaOrigem(tipo, source) : false;

  return {
    ...current,
    tipo,
    idCategoria: '',
    idOrigem: keepSource ? current.idOrigem : '',
    lancarAutomaticamente: manterAutomatico ? current.lancarAutomaticamente : automaticoPadrao(tipo, keepSource ? source : undefined),
  };
}

function paraPayload(form: EstadoFormulario): RecorrenteRequestDTO {
  return {
    tipo: form.tipo,
    descricao: form.descricao,
    valor: interpretarEntradaValor(form.valor) ?? 0,
    idCategoria: form.idCategoria || undefined,
    frequencia: form.frequencia,
    proximoVencimento: form.proximoVencimento,
    idOrigem: form.idOrigem,
    situacao: form.situacao,
    lancarAutomaticamente: form.lancarAutomaticamente,
    observacoes: form.observacoes,
  };
}

function SeletorTipoRecorrente({ tipo, aoMudar }: { tipo: TipoRecorrente; aoMudar: (tipo: TipoRecorrente) => void }) {
  const handleTypeKey = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) return;
    event.preventDefault();
    const next = tipo === 'DESPESA' ? 'RECEITA' : 'DESPESA';
    aoMudar(next);
    event.currentTarget.querySelector<HTMLButtonElement>(`[data-tipo='${next}']`)?.focus();
  };

  return (
    <div className={styles.full}>
      <div className={styles.types} role="radiogroup" aria-label="Tipo da recorrente" onKeyDown={handleTypeKey}>
        <span className={styles.typeIndicator} data-tipo={tipo} aria-hidden="true" />
        {tiposRecorrente.map((opcao) => (
          <button
            key={opcao}
            type="button"
            role="radio"
            data-tipo={opcao}
            aria-checked={tipo === opcao}
            tabIndex={tipo === opcao ? 0 : -1}
            className={juntarClasses(styles.type, tipo === opcao && styles.typeSelected)}
            onClick={() => aoMudar(opcao)}
          >
            {rotuloTipoRecorrente[opcao]}
          </button>
        ))}
      </div>
    </div>
  );
}

function EquivalenteMensal({ form }: { form: EstadoFormulario }) {
  const amount = interpretarEntradaValor(form.valor);
  if (!amount || form.frequencia === 'MENSAL') return null;

  const frequencia = rotuloFrequencia[form.frequencia].toLowerCase();

  return (
    <p className={styles.preview}>
      <strong className={styles.previewValue}>
        <ValorMonetario valor={amount * ocorrenciasMensais[form.frequencia]} tamanho="md" />
        <span>por mês</span>
      </strong>
      <span>
        {form.tipo === 'RECEITA'
          ? `É quanto esta receita ${frequencia} soma no total recebido por mês.`
          : `É quanto esta despesa ${frequencia} pesa no custo mensal.`}
      </span>
    </p>
  );
}

export function ModalFormularioRecorrente({
  aberto,
  recorrente,
  categorias,
  origens,
  salvando,
  aoEnviar,
  aoFechar,
}: ModalFormularioRecorrenteProps) {
  const [form, setForm] = useState<EstadoFormulario>(() => estadoInicial(recorrente));
  const [automaticoEscolhido, setAutomaticoEscolhido] = useState(false);
  const { erros, refFormulario, tocar, enviar, reiniciar } = useValidacaoFormulario(form, validar, { limites });

  useEffect(() => {
    if (!aberto) return;
    setForm(estadoInicial(recorrente));
    setAutomaticoEscolhido(false);
    reiniciar();
  }, [aberto, recorrente, reiniciar]);

  const receita = form.tipo === 'RECEITA';

  const categoryOptions = useMemo(() => opcoesDeCategoria(categorias, form.tipo), [categorias, form.tipo]);
  const sourceOptions = useMemo(() => opcoesDeOrigem(origens, form.tipo), [origens, form.tipo]);
  const selectedSource = origens.find((source) => source.id === form.idOrigem);

  const changeSource = (sourceId: string) => {
    const source = origens.find((item) => item.id === sourceId);

    setForm((current) => ({
      ...current,
      idOrigem: sourceId,
      lancarAutomaticamente:
        recorrente || automaticoEscolhido ? current.lancarAutomaticamente : automaticoPadrao(current.tipo, source),
    }));
  };

  const changeType = (tipo: TipoRecorrente) => {
    setForm((current) => comNovoTipo(current, tipo, origens, automaticoEscolhido));
  };

  const set = <K extends keyof EstadoFormulario>(field: K, value: EstadoFormulario[K]) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  const handleSubmit = () => {
    if (enviar()) aoEnviar(paraPayload(form));
  };

  const nome = nomeDoTipo(form.tipo);

  return (
    <Modal
      aberto={aberto}
      aoFechar={aoFechar}
      titulo={recorrente ? `Editar ${nome} recorrente` : 'Nova recorrente'}
      descricao={
        receita
          ? 'Salário, vale e outros valores que chegam sempre na mesma data.'
          : 'Despesas fixas alimentam a previsão dos próximos meses e o aviso de vencimento.'
      }
      tamanho="lg"
      rodape={
        <>
          <Botao variante="secondary" onClick={aoFechar} disabled={salvando}>
            Cancelar
          </Botao>
          <Botao onClick={handleSubmit} carregando={salvando}>
            {recorrente ? 'Salvar alterações' : `Cadastrar ${nome}`}
          </Botao>
        </>
      }
    >
      <form
        ref={refFormulario}
        className={styles.form}
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          handleSubmit();
        }}
      >
        {recorrente ? null : <SeletorTipoRecorrente tipo={form.tipo} aoMudar={changeType} />}

        <CampoTexto
          className={styles.full}
          required
          rotulo="Descrição"
          placeholder={receita ? 'Salário, vale-alimentação, auxílio...' : 'Aluguel, internet, assinatura...'}
          value={form.descricao}
          onChange={(event) => set('descricao', event.target.value)}
          onBlur={() => tocar('descricao')}
          limiteCaracteres={limitesTexto.descricao}
          erro={erros.descricao}
          autoFocus
        />

        <CampoValor
          required
          rotulo="Valor"
          valor={form.valor}
          aoMudar={(value) => set('valor', value)}
          onBlur={() => tocar('valor')}
          erro={erros.valor}
        />

        <CampoSelecao
          required
          rotulo="Periodicidade"
          opcoes={opcoesFrequencia}
          value={form.frequencia}
          onChange={(value) => set('frequencia', value as Frequencia)}
        />

        <SeletorData
          required
          rotulo={receita ? 'Próximo recebimento' : 'Próximo vencimento'}
          value={form.proximoVencimento}
          onChange={(nextDueDate) => set('proximoVencimento', nextDueDate)}
          erro={erros.proximoVencimento}
          dica="A partir dela, as próximas datas são calculadas."
        />

        <CampoSelecao
          required
          rotulo={receita ? 'Conta ou vale' : 'Conta ou cartão'}
          placeholder={receita ? 'Onde o dinheiro entra' : 'De onde sai o dinheiro'}
          opcoes={sourceOptions}
          value={form.idOrigem}
          onChange={changeSource}
          erro={erros.idOrigem}
        />

        <CampoSelecao
          required={form.lancarAutomaticamente}
          rotulo="Categoria"
          placeholder={form.lancarAutomaticamente ? 'Escolha a categoria' : 'Opcional'}
          opcoes={categoryOptions}
          value={form.idCategoria}
          onChange={(categoryId) => set('idCategoria', categoryId)}
          erro={erros.idCategoria}
        />

        <CampoSelecao
          rotulo="Situação"
          opcoes={opcoesSituacao}
          value={form.situacao}
          onChange={(value) => set('situacao', value as SituacaoRecorrente)}
          dica={receita ? 'Pausada sai do total recebido por mês.' : 'Pausada sai do custo mensal e da previsão.'}
        />

        <Interruptor
          className={styles.full}
          rotulo={receita ? 'Lançar automaticamente na data' : 'Lançar automaticamente no vencimento'}
          checked={form.lancarAutomaticamente}
          onChange={(checked) => {
            setAutomaticoEscolhido(true);
            set('lancarAutomaticamente', checked);
          }}
          dica={dicaLancamentoAutomatico(form.tipo, selectedSource)}
          explicacao={<ExplicacaoLancamentoAutomatico tipo={form.tipo} origem={selectedSource} />}
        />

        <AreaTexto
          className={styles.full}
          rotulo="Observação"
          placeholder={
            receita
              ? 'Opcional: empresa, benefício ou o que ajudar a lembrar.'
              : 'Opcional: reajuste, número do contrato ou o que ajudar a lembrar.'
          }
          value={form.observacoes}
          onChange={(event) => set('observacoes', event.target.value)}
          onBlur={() => tocar('observacoes')}
          limiteCaracteres={limitesTexto.observacoes}
          erro={erros.observacoes}
        />

        <EquivalenteMensal form={form} />

        <p className={styles.legend}>* Campos obrigatórios.</p>

        <button type="submit" className="visually-hidden" tabIndex={-1} aria-hidden="true" />
      </form>
    </Modal>
  );
}
