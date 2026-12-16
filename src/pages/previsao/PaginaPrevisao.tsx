import { useCallback } from 'react';
import { LineChart } from 'lucide-react';
import { ValorMonetario, BarraResumo } from '@/components/comum';
import { GraficoPrevisao, ListaPrevisao, TabelaPrevisao } from '@/components/previsao';
import { CabecalhoPagina } from '@/components/layout';
import { Botao, Painel, EstadoVazio, BlocoCarregando } from '@/components/ui';
import { useDadosAssincronos } from '@/hooks/useDadosAssincronos';
import { useEhCompacto } from '@/hooks/useConsultaMidia';
import { useTabelaCabe } from '@/hooks/useTabelaCabe';
import { previsaoService } from '@/services';
import { capitalizar, formatarRotuloMes } from '@/utils/formatacao';
import type { PrevisaoResponseDTO } from '@/types';
import styles from './PaginaPrevisao.module.css';

function nomeMes(monthKey: string): string {
  return capitalizar(formatarRotuloMes(monthKey)).replace(/ de \d{4}$/, '');
}

function ultimoDia(monthKey: string): number {
  const [year, month] = monthKey.split('-').map(Number);
  return new Date(year ?? 1970, month ?? 1, 0).getDate();
}

function rotuloBase(months: string[]): string {
  const names = months.map((month) => nomeMes(month));
  if (names.length <= 1) return names.join('');
  return `${names.slice(0, -1).join(', ')} e ${names[names.length - 1]}`;
}

function dicaDoMesMaisApertado(dados: PrevisaoResponseDTO): string {
  return dados.menorSaldo.mes === dados.restanteMesAtual.mes
    ? `Fim de ${nomeMes(dados.menorSaldo.mes)}, antes do próximo salário`
    : capitalizar(formatarRotuloMes(dados.menorSaldo.mes));
}

function tomDoSaldo(saldo: number): 'negative' | 'default' {
  return saldo < 0 ? 'negative' : 'default';
}

function EsqueletoPrevisao() {
  return (
    <div className={styles.stack} aria-busy="true">
      <Painel espacamento="none">
        <BlocoCarregando linhas={2} altura={92} />
      </Painel>
      <Painel espacamento="none">
        <BlocoCarregando linhas={3} altura={300} />
      </Painel>
    </div>
  );
}

function ResumoDaPrevisao({ dados }: { dados: PrevisaoResponseDTO }) {
  const lastMonth = dados.meses[dados.meses.length - 1];

  return (
    <BarraResumo
      itens={[
        {
          rotulo: 'Saldo de hoje',
          valor: <ValorMonetario valor={dados.saldoAtual} contarAoAparecer />,
          dica: 'Contas que entram no saldo total',
        },
        {
          rotulo: `Fim de ${nomeMes(dados.restanteMesAtual.mes)}`,
          valor: <ValorMonetario valor={dados.saldoInicial} tom={tomDoSaldo(dados.saldoInicial)} contarAoAparecer />,
          dica: 'Hoje, mais o que ainda cai neste mês. É o ponto de partida.',
        },
        {
          rotulo: lastMonth ? `Saldo em ${capitalizar(formatarRotuloMes(lastMonth.mes))}` : 'Saldo previsto',
          valor: <ValorMonetario valor={dados.saldoFinal} tamanho="lg" tom={tomDoSaldo(dados.saldoFinal)} animar contarAoAparecer />,
          dica: (
            <>
              Resultado médio de{' '}
              <ValorMonetario
                valor={dados.resultadoMedio}
                tamanho="sm"
                tom={dados.resultadoMedio >= 0 ? 'positive' : 'negative'}
                sinal="auto"
              />{' '}
              por mês
            </>
          ),
        },
        {
          rotulo: 'Mês mais apertado',
          valor: <ValorMonetario valor={dados.menorSaldo.saldo} tom={tomDoSaldo(dados.menorSaldo.saldo)} contarAoAparecer />,
          dica: dicaDoMesMaisApertado(dados),
        },
      ]}
    />
  );
}

function MesesDaPrevisao({ dados }: { dados: PrevisaoResponseDTO }) {
  const compact = useEhCompacto();
  const { areaRef, tabelaRef, cabe: tableFits } = useTabelaCabe(dados);

  return (
    <div ref={areaRef}>
      {compact || !tableFits ? (
        <ListaPrevisao restante={dados.restanteMesAtual} meses={dados.meses} mesMaisBaixo={dados.menorSaldo.mes} />
      ) : (
        <div ref={tabelaRef}>
          <TabelaPrevisao restante={dados.restanteMesAtual} meses={dados.meses} mesMaisBaixo={dados.menorSaldo.mes} />
        </div>
      )}
    </div>
  );
}

function MetodoDaPrevisao({ dados }: { dados: PrevisaoResponseDTO }) {
  return (
    <section data-onda="peca" className={styles.method} aria-labelledby="titulo-metodo">
      <h2 id="titulo-metodo" className={styles.methodTitle}>
        Como a previsão é feita
      </h2>
      <ul className={styles.methodList}>
        <li>
          <strong>Ponto de partida.</strong> O saldo de hoje, somado ao que ainda falta neste mês: lançamentos
          agendados ou pendentes, receitas e despesas recorrentes que ainda vão cair, faturas com vencimento até o
          dia {ultimoDia(dados.restanteMesAtual.mes)} e a parte proporcional do gasto variável.
        </li>
        <li>
          <strong>Receitas e gasto variável.</strong> Médias de {rotuloBase(dados.base.meses)}: receitas de{' '}
          <ValorMonetario valor={dados.base.receitaMedia} tamanho="sm" /> e despesas de{' '}
          <ValorMonetario valor={dados.base.despesaMedia} tamanho="sm" />. Das despesas sai o que já é recorrente (
          <ValorMonetario valor={dados.base.recorrentesMedia} tamanho="sm" />
          ), para o aluguel não contar duas vezes.
        </li>
        <li>
          <strong>Cartão de crédito.</strong> Tudo sai do saldo no mês em que a fatura vence: parcelas, recorrentes
          no cartão e compras. A coluna Cartão soma as compras já feitas ou agendadas com a fatura em aberto e o que
          você costuma gastar em cada cartão.
        </li>
        <li>
          <strong>Recorrentes em conta.</strong> Entram no mês exato em que vencem: o seguro anual aparece no mês dele.
        </li>
        <li>
          <strong>Aportes.</strong> Transferências para contas que ficam fora do saldo total, como a corretora. Em
          média, <ValorMonetario valor={dados.base.aportesMedia} tamanho="sm" /> por mês: o dinheiro continua seu,
          mas sai do saldo que a previsão acompanha.
        </li>
      </ul>
    </section>
  );
}

export function PaginaPrevisao() {
  const fetchData = useCallback((signal: AbortSignal) => previsaoService.buscarResumo(undefined, signal), []);
  const { dados, carregando, erro, recarregar } = useDadosAssincronos(fetchData);

  return (
    <>
      <CabecalhoPagina
        titulo="Previsão financeira"
        descricao="Como o saldo caminha nos próximos meses se o padrão atual se mantiver"
      />

      {carregando && !dados ? (
        <EsqueletoPrevisao />
      ) : erro ? (
        <Painel espacamento="none">
          <EstadoVazio
            titulo="Não foi possível carregar a previsão"
            descricao={erro.message}
            acao={
              <Botao variante="secondary" onClick={recarregar}>
                Tentar de novo
              </Botao>
            }
          />
        </Painel>
      ) : !dados || dados.meses.length === 0 ? (
        <Painel espacamento="none">
          <EstadoVazio
            icone={LineChart}
            titulo="Ainda não há histórico suficiente"
            descricao="A previsão usa a média dos últimos meses fechados, as despesas recorrentes e as parcelas já assumidas. Cadastre lançamentos para que ela apareça."
          />
        </Painel>
      ) : (
        <div className={`${styles.stack} refreshing`} aria-busy={carregando}>
          <ResumoDaPrevisao dados={dados} />
          <GraficoPrevisao dados={dados.meses} />
          <MesesDaPrevisao dados={dados} />
          <MetodoDaPrevisao dados={dados} />
        </div>
      )}
    </>
  );
}
