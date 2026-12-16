import { useCallback, useMemo, useState } from 'react';
import { Plus, Target } from 'lucide-react';
import { BarraResumo, NavegadorMes, ValorMonetario } from '@/components/comum';
import { ModalFormularioOrcamento, LinhaOrcamento } from '@/components/orcamento';
import { CabecalhoPagina } from '@/components/layout';
import { Botao, Painel, CorpoPainel, CabecalhoPainel, DialogoConfirmacao, EstadoVazio, BlocoCarregando, BarraProgresso } from '@/components/ui';
import { corDaPaleta } from '@/constants/cores';
import { DIAS_MINIMOS_PROJECAO_ORCAMENTO, tomProgressoOrcamento, situacaoOrcamentoDe } from '@/constants/orcamento/orcamento';
import { useDadosAssincronos } from '@/hooks/useDadosAssincronos';
import { useCategoriasDoTipo } from '@/hooks/useCatalogo';
import { useAvisos } from '@/providers/ProvedorAvisos';
import { useNotificacoes } from '@/providers/ProvedorNotificacoes';
import { orcamentoService } from '@/services';
import type { CategoriaResponseDTO, ConsumoOrcamentoResponseDTO, OrcamentoRequestDTO, OrcamentoResponseDTO, VisaoGeralOrcamentoResponseDTO } from '@/types';
import { chaveMesPorDeslocamento, deslocarChaveMes } from '@/utils/data';
import { capitalizar, formatarRotuloMes, formatarPercentual } from '@/utils/formatacao';
import styles from './PaginaOrcamento.module.css';

const MESES_HISTORICO = 11;

function mesEmAndamento(overview: VisaoGeralOrcamentoResponseDTO | null): boolean {
  return Boolean(overview && overview.diasRestantes > 0 && overview.diasDecorridos > 0);
}

function rotuloPlural(quantidade: number, singular: string, plural: string): string {
  return `${quantidade} ${quantidade === 1 ? singular : plural}`;
}

function dicaDosDiasRestantes(diasRestantes: number): string {
  return diasRestantes > 0 ? `Faltam ${rotuloPlural(diasRestantes, 'dia', 'dias')} para o fim do mês` : 'Mês encerrado';
}

function dicaForaDoOrcamento(quantidade: number): string {
  return quantidade === 0 ? 'Todo gasto do mês tem limite' : rotuloPlural(quantidade, 'categoria sem limite', 'categorias sem limite');
}

function nomeDaCategoria(categories: CategoriaResponseDTO[], id: string): string {
  return categories.find((category) => category.id === id)?.nome ?? 'Categoria';
}

function useGravacaoOrcamento(editing: OrcamentoResponseDTO | null, categories: CategoriaResponseDTO[], aoSalvar: () => void, aoMudar: () => void) {
  const toast = useNotificacoes();
  const [saving, setSaving] = useState(false);
  const [removing, setRemoving] = useState<ConsumoOrcamentoResponseDTO | null>(null);

  const handleSubmit = async (payload: OrcamentoRequestDTO) => {
    setSaving(true);

    try {
      if (editing) {
        await orcamentoService.atualizar(editing.id, payload);
        toast.sucesso('Limite atualizado com sucesso!', editing.categoria.nome);
      } else {
        await orcamentoService.criar(payload);
        toast.sucesso(
          'Limite definido com sucesso!',
          `${nomeDaCategoria(categories, payload.idCategoria)} — Vale para este mês e os seguintes`,
        );
      }
      aoSalvar();
      aoMudar();
    } catch (submitError) {
      toast.erro('Não foi possível salvar o limite!', submitError);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!removing) return;
    setSaving(true);

    try {
      await orcamentoService.excluir(removing.orcamento.id);
      toast.sucesso('Limite excluído com sucesso!', removing.orcamento.categoria.nome);
      setRemoving(null);
      aoMudar();
    } catch (deleteError) {
      toast.erro('Não foi possível excluir o limite!', deleteError);
      setRemoving(null);
    } finally {
      setSaving(false);
    }
  };

  return { saving, removing, setRemoving, handleSubmit, handleDelete };
}

function EsqueletoOrcamento() {
  return (
    <div className={styles.stack} aria-busy="true">
      <Painel espacamento="none">
        <BlocoCarregando linhas={2} altura={92} />
      </Painel>
      <Painel espacamento="none">
        <BlocoCarregando linhas={5} altura={320} />
      </Painel>
    </div>
  );
}

function ResumoDoOrcamento({ overview }: { overview: VisaoGeralOrcamentoResponseDTO }) {
  return (
    <BarraResumo
      itens={[
        {
          rotulo: 'Planejado',
          valor: <ValorMonetario valor={overview.planejado} contarAoAparecer />,
          dica: rotuloPlural(overview.itens.length, 'categoria com limite', 'categorias com limite'),
        },
        {
          rotulo: 'Gasto',
          valor: <ValorMonetario valor={overview.gasto} tamanho="lg" animar contarAoAparecer />,
          dica: `${formatarPercentual(overview.consumo * 100, 0)} do planejado`,
        },
        {
          rotulo: overview.restante >= 0 ? 'Disponível' : 'Acima do planejado',
          valor: (
            <ValorMonetario
              valor={Math.abs(overview.restante)}
              tom={overview.restante >= 0 ? 'positive' : 'negative'}
              contarAoAparecer
            />
          ),
          dica: dicaDosDiasRestantes(overview.diasRestantes),
        },
        {
          rotulo: 'Fora do orçamento',
          valor: (
            <ValorMonetario
              valor={overview.foraDoOrcamento.reduce((total, item) => total + item.valor, 0)}
              tom="muted"
              contarAoAparecer
            />
          ),
          dica: dicaForaDoOrcamento(overview.foraDoOrcamento.length),
        },
      ]}
    />
  );
}

function ConsumoDoMes({ overview, showProjection }: { overview: VisaoGeralOrcamentoResponseDTO; showProjection: boolean }) {
  const mes = capitalizar(formatarRotuloMes(overview.mes));

  return (
    <Painel>
      <CabecalhoPainel
        titulo={`Consumo de ${mes}`}
        descricao={mesEmAndamento(overview) ? `${overview.diasDecorridos} de ${overview.diasNoMes} dias vividos` : 'Mês fechado'}
      />
      <CorpoPainel className={styles.total}>
        <BarraProgresso
          valor={overview.consumo}
          tom={tomProgressoOrcamento[situacaoOrcamentoDe(overview.consumo)]}
          rotulo={`Consumo do orçamento de ${mes}`}
        />
        <p className={styles.totalNote}>
          <ValorMonetario className={styles.inline} valor={overview.gasto} tamanho="sm" /> de{' '}
          <ValorMonetario className={styles.inline} valor={overview.planejado} tamanho="sm" tom="muted" /> planejados.
          {showProjection ? (
            <span>
              No ritmo atual, o mês fecha em{' '}
              <ValorMonetario
                className={styles.inline}
                valor={(overview.gasto / overview.diasDecorridos) * overview.diasNoMes}
                tamanho="sm"
              />
              .
            </span>
          ) : null}
        </p>
      </CorpoPainel>
    </Painel>
  );
}

function GastoForaDoOrcamento({ overview }: { overview: VisaoGeralOrcamentoResponseDTO }) {
  if (overview.foraDoOrcamento.length === 0) return null;

  return (
    <Painel>
      <CabecalhoPainel titulo="Gasto fora do orçamento" descricao="Categorias que ainda não têm limite definido" />
      <CorpoPainel>
        <ul className={styles.unplanned}>
          {overview.foraDoOrcamento.map((entry) => (
            <li key={entry.categoria.id} data-onda="peca" className={styles.unplannedItem}>
              <span
                className={styles.marker}
                style={{ backgroundColor: corDaPaleta(entry.categoria.tokenCor) }}
                aria-hidden="true"
              />
              <span className={styles.unplannedName}>{entry.categoria.nome}</span>
              <ValorMonetario valor={entry.valor} tamanho="sm" tom="muted" />
            </li>
          ))}
        </ul>
      </CorpoPainel>
    </Painel>
  );
}

function ConteudoDaExclusao({ removing }: { removing: ConsumoOrcamentoResponseDTO }) {
  return (
    <>
      <strong className={styles.confirmTitle}>{removing.orcamento.categoria.nome}</strong>
      <span className={styles.confirmMeta}>Limite mensal</span>
      <ValorMonetario valor={removing.orcamento.limiteMensal} />
    </>
  );
}

export function PaginaOrcamento() {
  const currentMonth = chaveMesPorDeslocamento(0);
  const [month, setMonth] = useState(currentMonth);
  const [editing, setEditing] = useState<OrcamentoResponseDTO | null>(null);
  const [creating, setCreating] = useState(false);
  const { atualizarAvisos } = useAvisos();

  const fetchOverview = useCallback((signal: AbortSignal) => orcamentoService.buscarVisaoGeral(month, signal), [month]);
  const { dados: overview, carregando, erro, recarregar } = useDadosAssincronos(fetchOverview, [month]);
  const categories = useCategoriasDoTipo('DESPESA');

  const usedCategoryIds = useMemo(() => (overview?.itens ?? []).map((item) => item.orcamento.categoria.id), [overview]);
  const showProjection = mesEmAndamento(overview) && (overview?.diasDecorridos ?? 0) >= DIAS_MINIMOS_PROJECAO_ORCAMENTO;

  const closeForm = () => {
    setCreating(false);
    setEditing(null);
  };

  const gravacao = useGravacaoOrcamento(editing, categories, closeForm, () => {
    recarregar();
    atualizarAvisos();
  });

  return (
    <>
      <CabecalhoPagina
        titulo="Orçamento"
        descricao="Quanto você planejou gastar em cada categoria e quanto já foi"
        acoes={
          <>
            <NavegadorMes
              mes={month}
              aoAlterar={setMonth}
              maximo={currentMonth}
              minimo={deslocarChaveMes(currentMonth, -MESES_HISTORICO)}
            />
            <Botao tamanho="sm" icone={Plus} onClick={() => setCreating(true)}>
              Novo limite
            </Botao>
          </>
        }
      />

      {carregando && !overview ? (
        <EsqueletoOrcamento />
      ) : erro ? (
        <Painel espacamento="none">
          <EstadoVazio
            titulo="Não foi possível carregar o orçamento"
            descricao={erro.message}
            acao={
              <Botao variante="secondary" onClick={recarregar}>
                Tentar de novo
              </Botao>
            }
          />
        </Painel>
      ) : !overview || overview.itens.length === 0 ? (
        <Painel espacamento="none">
          <EstadoVazio
            icone={Target}
            titulo="Nenhum limite definido"
            descricao="Defina quanto pretende gastar em cada categoria para acompanhar o consumo do mês e ser avisado antes de estourar."
            acao={
              <Botao icone={Plus} onClick={() => setCreating(true)}>
                Novo limite
              </Botao>
            }
          />
        </Painel>
      ) : (
        <div className={`${styles.stack} refreshing`} aria-busy={carregando}>
          <ResumoDoOrcamento overview={overview} />
          <ConsumoDoMes overview={overview} showProjection={showProjection} />

          <ul className={styles.list}>
            {overview.itens.map((usage) => (
              <LinhaOrcamento
                key={usage.orcamento.id}
                consumo={usage}
                mostrarProjecao={showProjection}
                aoEditar={(item) => setEditing(item.orcamento)}
                aoExcluir={gravacao.setRemoving}
              />
            ))}
          </ul>

          <GastoForaDoOrcamento overview={overview} />
        </div>
      )}

      <ModalFormularioOrcamento
        aberto={creating || editing !== null}
        orcamento={editing}
        categorias={categories}
        idsCategoriasUsadas={usedCategoryIds}
        salvando={gravacao.saving}
        aoEnviar={gravacao.handleSubmit}
        aoFechar={closeForm}
      />

      <DialogoConfirmacao
        aberto={gravacao.removing !== null}
        titulo="Excluir limite"
        descricao="A categoria continua recebendo lançamentos, mas deixa de ser acompanhada pelo orçamento."
        rotuloConfirmar="Excluir"
        carregando={gravacao.saving}
        aoConfirmar={gravacao.handleDelete}
        aoCancelar={() => gravacao.setRemoving(null)}
      >
        {gravacao.removing ? <ConteudoDaExclusao removing={gravacao.removing} /> : null}
      </DialogoConfirmacao>
    </>
  );
}
