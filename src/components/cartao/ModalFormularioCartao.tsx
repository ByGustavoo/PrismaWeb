import { useEffect, useMemo, useState } from 'react';
import { Botao, CampoTexto, Modal, CampoSelecao, CampoValor } from '@/components/ui';
import { rotuloSituacaoCartao, situacoesCartao, rotuloTipoCartao, tiposCartao } from '@/constants/cartao/cartao';
import { limitesTexto } from '@/constants/validacao';
import { useValidacaoFormulario } from '@/hooks/useValidacaoFormulario';
import type { ErrosCampos } from '@/hooks/useValidacaoFormulario';
import type { CartaoRequestDTO, CartaoResponseDTO, ContaResponseDTO, Opcao, Situacao, TipoCartao } from '@/types';
import { interpretarEntradaValor, paraEntradaValor } from '@/utils/formatacao';
import { apenasDigitos } from '@/utils/mascaraValor';
import { erroValor, erroTexto } from '@/utils/validacao';
import styles from './FormularioCartao.module.css';

interface ModalFormularioCartaoProps {
  aberto: boolean;
  cartao: CartaoResponseDTO | null;
  contas: ContaResponseDTO[];
  salvando: boolean;
  aoEnviar: (payload: CartaoRequestDTO) => void;
  aoFechar: () => void;
}

interface EstadoFormulario {
  nome: string;
  instituicao: string;
  tipo: TipoCartao;
  situacao: Situacao;
  bandeira: string;
  ultimosDigitos: string;
  limite: string;
  diaFechamento: string;
  diaVencimento: string;
  idConta: string;
  saldo: string;
}

const limites = {
  nome: limitesTexto.nomeCartao,
  instituicao: limitesTexto.instituicao,
  bandeira: limitesTexto.bandeiraCartao,
};

const opcoesTipo: Opcao[] = tiposCartao.map((type) => ({ valor: type, rotulo: rotuloTipoCartao[type] }));

const opcoesSituacao: Opcao[] = situacoesCartao.map((status) => ({ valor: status, rotulo: rotuloSituacaoCartao[status],
}));

function estadoInicial(card: CartaoResponseDTO | null): EstadoFormulario {
  return {
    nome: card?.nome ?? '',
    instituicao: card?.instituicao ?? '',
    tipo: card?.tipo ?? 'CREDITO',
    situacao: card?.situacao ?? 'ATIVO',
    bandeira: card?.bandeira ?? '',
    ultimosDigitos: card?.ultimosDigitos ?? '',
    limite: typeof card?.limiteCredito === 'number' ? paraEntradaValor(card.limiteCredito) : '',
    diaFechamento: card?.diaFechamento ? String(card.diaFechamento) : '',
    diaVencimento: card?.diaVencimento ? String(card.diaVencimento) : '',
    idConta: card?.idConta ?? '',
    saldo: typeof card?.saldo === 'number' ? paraEntradaValor(card.saldo) : '',
  };
}

function converterDia(raw: string): number | undefined {
  const parsed = Number(raw.trim());
  return Number.isInteger(parsed) && parsed >= 1 && parsed <= 31 ? parsed : undefined;
}

function erroDia(raw: string, field: string): string | undefined {
  if (!raw.trim()) return `Informe o ${field}!`;
  return converterDia(raw) === undefined ? `O ${field} precisa estar entre 1 e 31!` : undefined;
}

type MudarCampo = <K extends keyof EstadoFormulario>(field: K, value: EstadoFormulario[K]) => void;

interface CamposDoCreditoProps {
  form: EstadoFormulario;
  erros: ErrosCampos<EstadoFormulario>;
  tocar: (field: keyof EstadoFormulario) => void;
  set: MudarCampo;
  opcoesConta: Opcao[];
}

function ehVale(tipo: TipoCartao): boolean {
  return tipo === 'VALE_ALIMENTACAO' || tipo === 'VALE_REFEICAO';
}

function errosDosDadosGerais(form: EstadoFormulario): ErrosCampos<EstadoFormulario> {
  const errors: ErrosCampos<EstadoFormulario> = {
    nome: erroTexto(form.nome, {
      sujeito: 'O nome do cartão',
      ausente: 'Informe o nome do cartão!',
      maximo: limitesTexto.nomeCartao,
    }),
    instituicao: erroTexto(form.instituicao, {
      sujeito: 'O nome da instituição',
      ausente: 'Informe o banco ou a operadora do cartão!',
      maximo: limitesTexto.instituicao,
    }),
    bandeira: erroTexto(form.bandeira, { sujeito: 'A bandeira', maximo: limitesTexto.bandeiraCartao }),
  };

  if (form.ultimosDigitos.trim() && !/^\d{4}$/.test(form.ultimosDigitos.trim())) {
    errors.ultimosDigitos = 'Os últimos dígitos precisam ser 4 números!';
  }

  return errors;
}

function errosDoTipo(form: EstadoFormulario): ErrosCampos<EstadoFormulario> {
  if (form.tipo === 'CREDITO') {
    return {
      limite: erroValor(form.limite, {
        sujeito: 'O limite do cartão',
        ausente: 'Informe o limite do cartão!',
        sinal: 'positive',
      }),
      diaFechamento: erroDia(form.diaFechamento, 'dia de fechamento'),
      diaVencimento: erroDia(form.diaVencimento, 'dia de vencimento'),
    };
  }

  if (form.tipo === 'DEBITO') {
    return form.idConta ? {} : { idConta: 'Escolha a conta que o cartão acessa!' };
  }

  if (ehVale(form.tipo)) {
    return {
      saldo: erroValor(form.saldo, {
        sujeito: 'O saldo do cartão',
        ausente: 'Informe o saldo do cartão!',
        sinal: 'non-negative',
      }),
    };
  }

  return {};
}

function validar(form: EstadoFormulario): ErrosCampos<EstadoFormulario> {
  return { ...errosDosDadosGerais(form), ...errosDoTipo(form) };
}

function camposDoTipo(form: EstadoFormulario): Partial<CartaoRequestDTO> {
  if (form.tipo === 'CREDITO') {
    return {
      limiteCredito: interpretarEntradaValor(form.limite),
      diaFechamento: converterDia(form.diaFechamento),
      diaVencimento: converterDia(form.diaVencimento),
      ...(form.idConta ? { idConta: form.idConta } : {}),
    };
  }
  if (form.tipo === 'DEBITO') return { idConta: form.idConta };
  if (ehVale(form.tipo)) return { saldo: interpretarEntradaValor(form.saldo) };
  return {};
}

function paraPayload(form: EstadoFormulario): CartaoRequestDTO {
  return {
    nome: form.nome,
    instituicao: form.instituicao,
    tipo: form.tipo,
    situacao: form.situacao,
    bandeira: form.bandeira.trim() || undefined,
    ultimosDigitos: form.ultimosDigitos.trim() || undefined,
    ...camposDoTipo(form),
  };
}

function opcoesDeConta(contas: ContaResponseDTO[], idContaAtual: string | undefined): Opcao[] {
  return contas
    .filter((account) => account.situacao === 'ATIVO' || account.id === idContaAtual)
    .map((account) => ({ valor: account.id, rotulo: `${account.nome} — ${account.instituicao}` }));
}

function CamposDoCredito({ form, erros, tocar, set, opcoesConta }: CamposDoCreditoProps) {
  return (
    <>
      <CampoValor
        required
        rotulo="Limite"
        valor={form.limite}
        aoMudar={(value) => set('limite', value)}
        onBlur={() => tocar('limite')}
        erro={erros.limite}
      />

      <div className={styles.days}>
        <CampoTexto
          required
          rotulo="Dia de fechamento"
          inputMode="numeric"
          maxLength={2}
          placeholder="28"
          value={form.diaFechamento}
          onChange={(event) => set('diaFechamento', apenasDigitos(event.target.value))}
          onBlur={() => tocar('diaFechamento')}
          erro={erros.diaFechamento}
        />
        <CampoTexto
          required
          rotulo="Dia de vencimento"
          inputMode="numeric"
          maxLength={2}
          placeholder="8"
          value={form.diaVencimento}
          onChange={(event) => set('diaVencimento', apenasDigitos(event.target.value))}
          onBlur={() => tocar('diaVencimento')}
          erro={erros.diaVencimento}
        />
      </div>

      <CampoSelecao
        className={styles.full}
        rotulo="Conta de pagamento"
        opcoes={opcoesConta}
        value={form.idConta}
        onChange={(accountId) => set('idConta', accountId)}
        dica={
          form.idConta
            ? 'Ao pagar uma fatura ou parcela, o valor sai do saldo dessa conta.'
            : 'Sem ela, não dá para marcar faturas e parcelas deste cartão como pagas.'
        }
      />
    </>
  );
}

export function ModalFormularioCartao({ aberto, cartao, contas, salvando, aoEnviar, aoFechar }: ModalFormularioCartaoProps) {
  const [form, setForm] = useState<EstadoFormulario>(() => estadoInicial(cartao));
  const { erros, refFormulario, tocar, enviar, reiniciar } = useValidacaoFormulario(form, validar, { limites });

  useEffect(() => {
    if (!aberto) return;
    setForm(estadoInicial(cartao));
    reiniciar();
  }, [aberto, cartao, reiniciar]);

  const accountOptions = useMemo(() => opcoesDeConta(contas, cartao?.idConta), [contas, cartao]);

  const paymentAccountOptions = useMemo<Opcao[]>(
    () => [{ valor: '', rotulo: 'Sem conta de pagamento' }, ...accountOptions],
    [accountOptions],
  );

  const set: MudarCampo = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  const handleSubmit = () => {
    if (enviar()) aoEnviar(paraPayload(form));
  };

  const isCredit = form.tipo === 'CREDITO';
  const isDebit = form.tipo === 'DEBITO';
  const isVoucher = ehVale(form.tipo);

  return (
    <Modal
      aberto={aberto}
      aoFechar={aoFechar}
      titulo={cartao ? 'Editar cartão' : 'Novo cartão'}
      descricao="Os campos mudam conforme o tipo: só o crédito tem limite, datas de fatura e conta de pagamento."
      tamanho="lg"
      rodape={
        <>
          <Botao variante="secondary" onClick={aoFechar} disabled={salvando}>
            Cancelar
          </Botao>
          <Botao onClick={handleSubmit} carregando={salvando}>
            {cartao ? 'Salvar alterações' : 'Cadastrar cartão'}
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
        <CampoTexto
          className={styles.full}
          required
          rotulo="Nome do cartão"
          placeholder="Como você chama este cartão"
          value={form.nome}
          onChange={(event) => set('nome', event.target.value)}
          onBlur={() => tocar('nome')}
          limiteCaracteres={limitesTexto.nomeCartao}
          erro={erros.nome}
          autoFocus
        />

        <CampoSelecao
          required
          rotulo="Tipo"
          opcoes={opcoesTipo}
          value={form.tipo}
          onChange={(type) => set('tipo', type as TipoCartao)}
        />

        <CampoTexto
          required
          rotulo="Instituição"
          placeholder="Banco ou operadora"
          value={form.instituicao}
          onChange={(event) => set('instituicao', event.target.value)}
          onBlur={() => tocar('instituicao')}
          limiteCaracteres={limitesTexto.instituicao}
          erro={erros.instituicao}
        />

        {isCredit ? (
          <CamposDoCredito form={form} erros={erros} tocar={tocar} set={set} opcoesConta={paymentAccountOptions} />
        ) : null}

        {isDebit ? (
          <CampoSelecao
            required
            rotulo="Conta vinculada"
            placeholder="Selecione a conta"
            opcoes={accountOptions}
            value={form.idConta}
            onChange={(accountId) => set('idConta', accountId)}
            erro={erros.idConta}
            dica="As compras saem direto do saldo dessa conta."
          />
        ) : null}

        {isVoucher ? (
          <CampoValor
            required
            rotulo="Saldo disponível"
            valor={form.saldo}
            aoMudar={(value) => set('saldo', value)}
            onBlur={() => tocar('saldo')}
            erro={erros.saldo}
          />
        ) : null}

        <CampoTexto
          rotulo="Bandeira"
          placeholder="Visa, Mastercard, Elo..."
          value={form.bandeira}
          onChange={(event) => set('bandeira', event.target.value)}
          onBlur={() => tocar('bandeira')}
          limiteCaracteres={limitesTexto.bandeiraCartao}
          erro={erros.bandeira}
        />

        <CampoTexto
          rotulo="Últimos 4 dígitos"
          inputMode="numeric"
          maxLength={4}
          placeholder="0000"
          value={form.ultimosDigitos}
          onChange={(event) => set('ultimosDigitos', apenasDigitos(event.target.value))}
          onBlur={() => tocar('ultimosDigitos')}
          erro={erros.ultimosDigitos}
          dica="Ajuda a distinguir dois cartões do mesmo banco."
        />

        <CampoSelecao
          rotulo="Situação"
          opcoes={opcoesSituacao}
          value={form.situacao}
          onChange={(status) => set('situacao', status as Situacao)}
          dica={
            form.situacao === 'INATIVO'
              ? 'Sai dos novos lançamentos; o histórico e as faturas continuam.'
              : 'Disponível para novos lançamentos.'
          }
        />

        <p className={styles.legend}>* Campos obrigatórios.</p>

        <button type="submit" className="visually-hidden" tabIndex={-1} aria-hidden="true" />
      </form>
    </Modal>
  );
}
