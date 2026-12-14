import { useEffect, useMemo, useState } from 'react';
import { ValorMonetario } from '@/components/comum';
import { Botao, SeletorData, CampoTexto, Modal, CampoSelecao, AreaTexto, CampoValor } from '@/components/ui';
import { ehCartaoCredito } from '@/constants/cartao/cartao';
import { quantidadesParcelas, rotuloQuantidadeParcelas } from '@/constants/compraparcelada/compraParcelada';
import type { CartaoCredito } from '@/constants/cartao/cartao';
import { limitesTexto } from '@/constants/validacao';
import { useValidacaoFormulario } from '@/hooks/useValidacaoFormulario';
import type { ErrosCampos } from '@/hooks/useValidacaoFormulario';
import type { CartaoResponseDTO, CategoriaResponseDTO, CompraParceladaRequestDTO, CompraParceladaResponseDTO, Opcao } from '@/types';
import { deslocarChaveMes, hojeISO } from '@/utils/data';
import { capitalizar, formatarRotuloMes, formatarMesCurto, interpretarEntradaValor, paraEntradaValor } from '@/utils/formatacao';
import { erroData, erroTexto, erroValor } from '@/utils/validacao';
import styles from './FormularioParcelamento.module.css';

export interface CompraInicial {
  descricao: string;
  valorTotal: string;
  parcelas: string;
  idCartao: string;
}

interface ModalFormularioParcelamentoProps {
  aberto: boolean;
  compra: CompraParceladaResponseDTO | null;
  inicial?: CompraInicial | null;
  cartoes: CartaoResponseDTO[];
  categorias: CategoriaResponseDTO[];
  salvando: boolean;
  aoEnviar: (payload: CompraParceladaRequestDTO) => void;
  aoFechar: () => void;
}

interface EstadoFormulario {
  descricao: string;
  valorTotal: string;
  parcelas: string;
  idCartao: string;
  dataCompra: string;
  primeiroMes: string;
  idCategoria: string;
  observacoes: string;
}

const limites = { descricao: limitesTexto.descricao, observacoes: limitesTexto.observacoes };

function opcoesParcelas(current: number | undefined): Opcao[] {
  const counts = current && !quantidadesParcelas.includes(current) ? [...quantidadesParcelas, current].sort((a, b) => a - b) : quantidadesParcelas;
  return counts.map((count) => ({ valor: String(count), rotulo: rotuloQuantidadeParcelas(count) }));
}

function estadoInicial(purchase: CompraParceladaResponseDTO | null, inicial: CompraInicial | null): EstadoFormulario {
  return {
    descricao: purchase?.descricao ?? inicial?.descricao ?? '',
    valorTotal: purchase ? paraEntradaValor(purchase.valorTotal) : (inicial?.valorTotal ?? ''),
    parcelas: String(purchase?.parcelas ?? inicial?.parcelas ?? 1),
    idCartao: purchase?.idCartao ?? inicial?.idCartao ?? '',
    dataCompra: purchase?.dataCompra ?? hojeISO(),
    primeiroMes: purchase?.primeiroMes ?? '',
    idCategoria: purchase?.categoria?.id ?? '',
    observacoes: purchase?.observacoes ?? '',
  };
}

function primeiroMesPadrao(card: CartaoCredito | undefined, purchaseDate: string): string {
  const month = purchaseDate.slice(0, 7);
  if (!card) return month;
  const day = Number(purchaseDate.slice(8, 10));
  return day <= card.diaFechamento ? month : deslocarChaveMes(month, 1);
}

function errosDosValores(form: EstadoFormulario): ErrosCampos<EstadoFormulario> {
  return {
    descricao: erroTexto(form.descricao, {
      sujeito: 'A descrição da compra',
      ausente: 'Informe a descrição da compra!',
      maximo: limitesTexto.descricao,
    }),
    valorTotal: erroValor(form.valorTotal, {
      sujeito: 'O valor total da compra',
      ausente: 'Informe o valor total da compra!',
      sinal: 'positive',
    }),
    observacoes: erroTexto(form.observacoes, { sujeito: 'A observação', maximo: limitesTexto.observacoes }),
  };
}

function errosDasEscolhas(form: EstadoFormulario): ErrosCampos<EstadoFormulario> {
  const errors: ErrosCampos<EstadoFormulario> = {
    dataCompra: erroData(form.dataCompra, { sujeito: 'A data da compra', ausente: 'Informe a data da compra!', aceitaFuturo: true }),
  };

  if (!form.idCartao) {
    errors.idCartao = 'Escolha o cartão de crédito da compra!';
  }
  if (form.dataCompra && form.primeiroMes && form.primeiroMes < form.dataCompra.slice(0, 7)) {
    errors.primeiroMes = 'A primeira parcela não pode cair antes do mês da compra!';
  }

  return errors;
}

function validar(form: EstadoFormulario): ErrosCampos<EstadoFormulario> {
  return { ...errosDosValores(form), ...errosDasEscolhas(form) };
}

function opcoesDeCartao(creditCards: CartaoCredito[], idCartaoAtual: string | undefined): Opcao[] {
  return creditCards
    .filter((card) => card.situacao === 'ATIVO' || card.id === idCartaoAtual)
    .map((card) => ({ valor: card.id, rotulo: card.nome }));
}

function opcoesDeCategoria(categorias: CategoriaResponseDTO[]): Opcao[] {
  return categorias.filter((item) => item.tipo === 'DESPESA').map((item) => ({ valor: item.id, rotulo: item.nome }));
}

function opcoesDoPrimeiroMes(suggestedMonth: string, purchaseMonth: string): Opcao[] {
  const previousMonth = deslocarChaveMes(suggestedMonth, -1);
  const start = purchaseMonth && previousMonth < purchaseMonth ? purchaseMonth : previousMonth;

  return Array.from({ length: 5 }, (_, index) => {
    const month = deslocarChaveMes(start, index);
    return { valor: month, rotulo: capitalizar(formatarRotuloMes(month)) + (month === suggestedMonth ? ' (sugerido)' : '') };
  });
}

function paraPayload(form: EstadoFormulario, parcelas: number, primeiroMes: string): CompraParceladaRequestDTO {
  return {
    descricao: form.descricao,
    valorTotal: interpretarEntradaValor(form.valorTotal) ?? 0,
    parcelas,
    dataCompra: form.dataCompra,
    primeiroMes,
    idCartao: form.idCartao,
    idCategoria: form.idCategoria || undefined,
    observacoes: form.observacoes,
  };
}

function PreviaDasParcelas({
  total,
  count,
  firstMonth,
  selectedCard,
}: {
  total: number | undefined;
  count: number;
  firstMonth: string;
  selectedCard: CartaoCredito | undefined;
}) {
  if (!total || total <= 0) return null;

  if (count > 1) {
    const lastMonth = deslocarChaveMes(firstMonth, count - 1);
    return (
      <p className={styles.preview}>
        <strong className={styles.previewValue}>
          <span className="tabular">{count}x</span> de{' '}
          <ValorMonetario valor={Math.floor((total * 100) / count) / 100} tamanho="md" />
        </strong>
        <span>
          De {formatarMesCurto(firstMonth)} a {formatarMesCurto(lastMonth)}
          {selectedCard ? `, na fatura do ${selectedCard.nome}` : ''}.
        </span>
      </p>
    );
  }

  return (
    <p className={styles.preview}>
      <strong className={styles.previewValue}>
        À vista: <ValorMonetario valor={total} tamanho="md" />
      </strong>
      <span>
        Entra inteira na fatura de {formatarMesCurto(firstMonth)}
        {selectedCard ? ` do ${selectedCard.nome}` : ''}.
      </span>
    </p>
  );
}

export function ModalFormularioParcelamento({
  aberto,
  compra,
  inicial = null,
  cartoes,
  categorias,
  salvando,
  aoEnviar,
  aoFechar,
}: ModalFormularioParcelamentoProps) {
  const [form, setForm] = useState<EstadoFormulario>(() => estadoInicial(compra, inicial));
  const { erros, refFormulario, tocar, enviar, reiniciar } = useValidacaoFormulario(form, validar, { limites });

  useEffect(() => {
    if (!aberto) return;
    setForm(estadoInicial(compra, inicial));
    reiniciar();
  }, [aberto, compra, inicial, reiniciar]);

  const creditCards = useMemo(() => cartoes.filter(ehCartaoCredito), [cartoes]);
  const installmentOptions = useMemo(() => opcoesParcelas(compra?.parcelas), [compra]);

  const cardOptions = useMemo(() => opcoesDeCartao(creditCards, compra?.idCartao), [creditCards, compra]);
  const expenseCategoryOptions = useMemo(() => opcoesDeCategoria(categorias), [categorias]);

  const selectedCard = creditCards.find((card) => card.id === form.idCartao);
  const suggestedMonth = primeiroMesPadrao(selectedCard, form.dataCompra);
  const firstMonth = form.primeiroMes || suggestedMonth;

  const purchaseMonth = form.dataCompra.slice(0, 7);

  const monthOptions = useMemo(() => opcoesDoPrimeiroMes(suggestedMonth, purchaseMonth), [suggestedMonth, purchaseMonth]);

  const count = Number(form.parcelas) || 0;

  const set = <K extends keyof EstadoFormulario>(field: K, value: EstadoFormulario[K]) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  const handleSubmit = () => {
    if (enviar()) aoEnviar(paraPayload(form, count, firstMonth));
  };

  return (
    <Modal
      aberto={aberto}
      aoFechar={aoFechar}
      titulo={compra ? 'Editar compra no cartão' : 'Nova compra no cartão'}
      descricao="À vista ou parcelada: cada parcela entra sozinha na fatura do mês em que cai."
      tamanho="lg"
      rodape={
        <>
          <Botao variante="secondary" onClick={aoFechar} disabled={salvando}>
            Cancelar
          </Botao>
          <Botao onClick={handleSubmit} carregando={salvando}>
            {compra ? 'Salvar alterações' : 'Cadastrar compra'}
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
          rotulo="Descrição"
          placeholder="Notebook, geladeira, passagens..."
          value={form.descricao}
          onChange={(event) => set('descricao', event.target.value)}
          onBlur={() => tocar('descricao')}
          limiteCaracteres={limitesTexto.descricao}
          erro={erros.descricao}
          autoFocus
        />

        <CampoValor
          required
          rotulo="Valor total"
          valor={form.valorTotal}
          aoMudar={(value) => set('valorTotal', value)}
          onBlur={() => tocar('valorTotal')}
          erro={erros.valorTotal}
          dica="O valor cheio da compra, não o da parcela."
        />

        <CampoSelecao
          required
          rotulo="Parcelas"
          opcoes={installmentOptions}
          value={form.parcelas}
          onChange={(value) => set('parcelas', value)}
        />

        <CampoSelecao
          required
          rotulo="Cartão"
          placeholder="Selecione o cartão"
          opcoes={cardOptions}
          value={form.idCartao}
          onChange={(cardId) => {
            set('idCartao', cardId);
            set('primeiroMes', '');
          }}
          erro={erros.idCartao}
        />

        <SeletorData
          required
          rotulo="Data da compra"
          value={form.dataCompra}
          onChange={(purchaseDate) => {
            set('dataCompra', purchaseDate);
            set('primeiroMes', '');
          }}
          erro={erros.dataCompra}
        />

        <CampoSelecao
          rotulo={count === 1 ? 'Fatura da compra' : 'Primeira parcela em'}
          opcoes={monthOptions}
          value={firstMonth}
          onChange={(month) => set('primeiroMes', month)}
          erro={erros.primeiroMes}
        />

        <CampoSelecao
          rotulo="Categoria"
          placeholder="Opcional"
          opcoes={expenseCategoryOptions}
          value={form.idCategoria}
          onChange={(categoryId) => set('idCategoria', categoryId)}
        />

        <AreaTexto
          className={styles.full}
          rotulo="Observação"
          placeholder="Opcional: detalhes que ajudam a lembrar desta compra."
          value={form.observacoes}
          onChange={(event) => set('observacoes', event.target.value)}
          onBlur={() => tocar('observacoes')}
          limiteCaracteres={limitesTexto.observacoes}
          erro={erros.observacoes}
        />

        <PreviaDasParcelas
          total={interpretarEntradaValor(form.valorTotal)}
          count={count}
          firstMonth={firstMonth}
          selectedCard={selectedCard}
        />

        <p className={styles.legend}>* Campos obrigatórios.</p>

        <button type="submit" className="visually-hidden" tabIndex={-1} aria-hidden="true" />
      </form>
    </Modal>
  );
}
