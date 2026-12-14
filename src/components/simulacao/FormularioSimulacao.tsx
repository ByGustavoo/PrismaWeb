import { CampoSelecao, CampoTexto, CampoValor, Esqueleto, Painel } from '@/components/ui';
import type { CartaoCredito } from '@/constants/cartao/cartao';
import { quantidadesParcelas } from '@/constants/compraparcelada/compraParcelada';
import { limitesTexto } from '@/constants/validacao';
import type { ErrosCampos } from '@/hooks/useValidacaoFormulario';
import type { Opcao } from '@/types';
import { SEM_CARTAO, temCartao } from './entrada';
import type { EntradaSimulacao } from './entrada';
import styles from './FormularioSimulacao.module.css';

interface FormularioSimulacaoProps {
  entrada: EntradaSimulacao;
  erros: ErrosCampos<EntradaSimulacao>;
  cartoes: CartaoCredito[];
  carregandoCartoes: boolean;
  precoDaMeta: boolean;
  aoAlterar: (mudanca: Partial<EntradaSimulacao>) => void;
  aoTocar: (campo: keyof EntradaSimulacao) => void;
}

const opcoesParcelas: Opcao[] = quantidadesParcelas.map((quantidade) => ({
  valor: String(quantidade),
  rotulo: `${quantidade}x`,
}));

function opcoesDeCartao(cartoes: CartaoCredito[]): Opcao[] {
  return [
    ...cartoes.map((cartao) => ({ valor: cartao.id, rotulo: cartao.nome })),
    { valor: SEM_CARTAO, rotulo: 'Nenhum — Só à vista' },
  ];
}

function CampoCarregando({ largura }: { largura: number }) {
  return (
    <div className={styles.loadingField}>
      <Esqueleto largura={largura} altura={13} />
      <Esqueleto altura="var(--control-height)" raio="var(--radius-sm)" />
    </div>
  );
}

export function FormularioSimulacao({
  entrada,
  erros,
  cartoes,
  carregandoCartoes,
  precoDaMeta,
  aoAlterar,
  aoTocar,
}: FormularioSimulacaoProps) {
  const parcelar = temCartao(entrada);

  return (
    <Painel className={styles.panel}>
      <form className={styles.form} noValidate onSubmit={(event) => event.preventDefault()}>
        <CampoTexto
          className={styles.name}
          rotulo="O que vai comprar?"
          placeholder="Notebook, viagem..."
          value={entrada.descricao}
          onChange={(event) => aoAlterar({ descricao: event.target.value })}
          limiteCaracteres={limitesTexto.descricao}
          erro={erros.descricao}
        />

        <CampoValor
          required
          rotulo="Preço à vista"
          valor={entrada.valorAVista}
          aoMudar={(valorAVista) => aoAlterar({ valorAVista })}
          onBlur={() => aoTocar('valorAVista')}
          erro={erros.valorAVista}
          {...(precoDaMeta ? { dica: 'Último preço da meta' } : {})}
        />

        {carregandoCartoes ? (
          <>
            <CampoCarregando largura={44} />
            <CampoCarregando largura={56} />
            <CampoCarregando largura={92} />
          </>
        ) : null}

        {cartoes.length > 0 ? (
          <CampoSelecao
            className={styles.arriving}
            rotulo="Cartão"
            opcoes={opcoesDeCartao(cartoes)}
            value={entrada.idCartao}
            onChange={(idCartao) => aoAlterar({ idCartao })}
          />
        ) : null}

        {cartoes.length > 0 ? (
          <CampoSelecao
            className={styles.arriving}
            rotulo="Parcelas"
            opcoes={opcoesParcelas}
            value={entrada.parcelas}
            onChange={(parcelas) => aoAlterar({ parcelas })}
            disabled={!parcelar}
          />
        ) : null}

        {cartoes.length > 0 ? (
          <CampoValor
            className={styles.arriving}
            rotulo="Total parcelado"
            valor={entrada.valorParcelado}
            aoMudar={(valorParcelado) => aoAlterar({ valorParcelado })}
            onBlur={() => aoTocar('valorParcelado')}
            erro={erros.valorParcelado}
            placeholder={entrada.valorAVista || '0,00'}
            dica="Vazio se for sem juros"
            disabled={!parcelar}
          />
        ) : null}

        <CampoValor
          className={styles.floor}
          rotulo="Quero manter ao menos"
          valor={entrada.saldoMinimo}
          aoMudar={(saldoMinimo) => aoAlterar({ saldoMinimo })}
          onBlur={() => aoTocar('saldoMinimo')}
          erro={erros.saldoMinimo}
          dica="No fim de cada mês"
        />
      </form>
    </Painel>
  );
}
