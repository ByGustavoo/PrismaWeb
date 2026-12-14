import { RotateCw } from 'lucide-react';
import { EstadoDaGravacao, ValorMonetario } from '@/components/comum';
import { Botao, CabecalhoPainel, CorpoPainel, EstadoVazio, Esqueleto, Painel } from '@/components/ui';
import { useEsqueletoVisto } from '@/hooks/useEsqueletoVisto';
import { useSaidaAnimada } from '@/hooks/useSaidaAnimada';
import { faixaDaRenda, faixaDoCostume } from '@/constants/limitegasto/limiteGasto';
import type { LimiteGastoRequestDTO, LimiteGastoResponseDTO } from '@/types';
import { formatarMoeda, formatarNomeMes } from '@/utils/formatacao';
import { diferenca, limitePelaRenda, limitePeloCostume, limiteQueVale } from './calculoLimite';
import { RegraDeGasto } from './RegraDeGasto';
import { useValorSuave } from './useChegada';
import { useLimiteGasto } from './useLimiteGasto';
import styles from './PainelLimiteGastos.module.css';

export function PainelLimiteGastos() {
  const { limite, saveState, loaded, alterar, salvarAgora } = useLimiteGasto();
  const esqueletoVisto = useEsqueletoVisto();

  return (
    <Painel>
      <CabecalhoPainel
        titulo="Limite de gastos"
        descricao="Quanto o Dashboard mostra como livre para gastar, sem contar com o que você já tem guardado"
        acao={<EstadoDaGravacao estado={saveState} />}
      />
      <CorpoPainel>
        {loaded.erro && !limite ? (
          <EstadoVazio
            titulo="Não foi possível carregar o limite de gastos"
            descricao={loaded.erro.message}
            acao={
              <Botao variante="secondary" icone={RotateCw} onClick={loaded.recarregar}>
                Tentar de novo
              </Botao>
            }
          />
        ) : !limite || !esqueletoVisto ? (
          <EsqueletoDoLimite />
        ) : (
          <RegrasDoLimite limite={limite} aoAlterar={alterar} aoSoltar={salvarAgora} />
        )}
      </CorpoPainel>
    </Painel>
  );
}

interface RegrasDoLimiteProps {
  limite: LimiteGastoResponseDTO;
  aoAlterar: (escolha: Partial<LimiteGastoRequestDTO>) => void;
  aoSoltar: () => void;
}

function RegrasDoLimite({ limite, aoAlterar, aoSoltar }: RegrasDoLimiteProps) {
  const pelaRenda = limitePelaRenda(limite);
  const peloCostume = limitePeloCostume(limite);

  const ligar = (escolha: Partial<LimiteGastoRequestDTO>) => {
    aoAlterar(escolha);
    aoSoltar();
  };

  return (
    <div className={styles.frame}>
      <div className={styles.rules}>
        <RegraDeGasto
          titulo="Parte do que eu ganho"
          dica="Gastar até essa parte da renda do mês"
          ligada={limite.rendaAtiva}
          percentual={limite.percentualRenda}
          escreverPercentual={(percentual) => `${percentual}%`}
          faixa={faixaDaRenda}
          limite={pelaRenda}
          rotuloDaSobra="Guardar"
          sobra={diferenca(limite.renda, pelaRenda)}
          semBase="Aparece quando houver uma receita lançada"
          aoLigar={(rendaAtiva) => ligar({ rendaAtiva })}
          aoMudar={(percentualRenda) => aoAlterar({ percentualRenda })}
          aoSoltar={aoSoltar}
        />
        <RegraDeGasto
          titulo="Menos que o meu costume"
          dica={
            limite.costume === undefined ? (
              'Gastar menos que a minha média dos últimos três meses'
            ) : (
              <>
                Gastar menos que a minha média, de <ValorMonetario valor={limite.costume} tom="muted" tamanho="sm" /> por mês
              </>
            )
          }
          ligada={limite.costumeAtivo}
          percentual={limite.percentualCostume}
          escreverPercentual={(percentual) => `${percentual}% menos`}
          faixa={faixaDoCostume}
          limite={peloCostume}
          rotuloDaSobra="Economizar"
          sobra={diferenca(limite.costume, peloCostume)}
          semBase="Aparece depois do primeiro mês com gastos"
          aoLigar={(costumeAtivo) => ligar({ costumeAtivo })}
          aoMudar={(percentualCostume) => aoAlterar({ percentualCostume })}
          aoSoltar={aoSoltar}
        />
      </div>
      <ResultadoDoLimite limite={limite} />
    </div>
  );
}

const nomesDasRegras = { RENDA: 'parte do que eu ganho', COSTUME: 'menos que o meu costume' };

function ResultadoDoLimite({ limite }: { limite: LimiteGastoResponseDTO }) {
  const vale = limiteQueVale(limite);
  const situacao = `${limite.rendaAtiva}-${limite.costumeAtivo}-${vale?.regra}`;

  return (
    <div className={styles.result} aria-live="polite">
      <p key={situacao} className={styles.resultText}>
        {!limite.rendaAtiva && !limite.costumeAtivo ? (
          <>
            <strong>Sem limite de gastos</strong>: o Dashboard conta com todo o seu saldo
          </>
        ) : !vale ? (
          'Ainda faltam lançamentos para calcular o limite'
        ) : limite.rendaAtiva && limite.costumeAtivo ? (
          <>
            Com as duas ligadas, <strong>vale a menor</strong>: {nomesDasRegras[vale.regra]}
          </>
        ) : (
          <>
            Só uma ligada: <strong>{nomesDasRegras[vale.regra]}</strong>
          </>
        )}
      </p>
      {vale ? <ValorDoLimite mes={limite.mes} valor={vale.valor} /> : null}
    </div>
  );
}

function ValorDoLimite({ mes, valor }: { mes: string; valor: number }) {
  const visivel = useValorSuave(valor);

  return (
    <p className={styles.resultValue}>
      Limite de {formatarNomeMes(mes)}
      <span className="visually-hidden">{formatarMoeda(valor)}</span>
      <span aria-hidden="true">
        <ValorMonetario valor={Math.round(visivel * 100) / 100} tom="positive" className={styles.figure} />
      </span>
    </p>
  );
}

function EsqueletoDoLimite() {
  const ref = useSaidaAnimada<HTMLDivElement>('dissolver');

  return (
    <div ref={ref} className={styles.frame} aria-busy="true">
      <span className="visually-hidden">Carregando o limite de gastos</span>
      <div className={styles.rules}>
        <EsqueletoDaRegra />
        <EsqueletoDaRegra />
      </div>
      <div className={styles.result}>
        <Esqueleto largura="38%" altura={14} />
        <Esqueleto largura={190} altura={20} />
      </div>
    </div>
  );
}

function EsqueletoDaRegra() {
  return (
    <div className={styles.skeletonRule}>
      <div className={styles.skeletonRow}>
        <Esqueleto largura={42} altura={24} raio="var(--radius-pill)" />
        <Esqueleto largura="42%" altura={14} />
        <Esqueleto largura={64} altura={22} className={styles.skeletonEnd} />
      </div>
      <Esqueleto largura="58%" altura={12} />
      <Esqueleto altura={10} raio="var(--radius-pill)" className={styles.skeletonTrack} />
      <div className={styles.skeletonRow}>
        <Esqueleto largura={150} altura={16} />
        <Esqueleto largura={130} altura={16} className={styles.skeletonEnd} />
      </div>
    </div>
  );
}
