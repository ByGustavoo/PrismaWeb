import { useCallback, useMemo, useState } from 'react';
import { Plus, Wallet } from 'lucide-react';
import { CartaoConta, ModalFormularioConta } from '@/components/conta';
import { ValorMonetario, BarraResumo } from '@/components/comum';
import { CabecalhoPagina } from '@/components/layout';
import { Botao, Painel, DialogoConfirmacao, EstadoVazio, BlocoCarregando } from '@/components/ui';
import { rotuloTipoConta } from '@/constants/conta/conta';
import { useDadosAssincronos } from '@/hooks/useDadosAssincronos';
import { useNotificacoes } from '@/providers/ProvedorNotificacoes';
import { contaService } from '@/services';
import type { ContaRequestDTO, ContaResponseDTO } from '@/types';
import styles from './PaginaContas.module.css';

interface ResumoContas {
  total: number;
  excluded: number;
  activeCount: number;
  inactiveCount: number;
}

function somarSaldos(accounts: ContaResponseDTO[]): number {
  return accounts.reduce((sum, item) => sum + item.saldo, 0);
}

function resumoDasContas(accounts: ContaResponseDTO[]): ResumoContas {
  const active = accounts.filter((account) => account.situacao === 'ATIVO');
  return {
    total: somarSaldos(active.filter((account) => account.incluirNoTotal)),
    excluded: somarSaldos(active.filter((account) => !account.incluirNoTotal)),
    activeCount: active.length,
    inactiveCount: accounts.length - active.length,
  };
}

function dicaDasInativas(inactiveCount: number): string {
  if (inactiveCount === 0) return 'Nenhuma inativa';
  return `${inactiveCount} ${inactiveCount === 1 ? 'inativa' : 'inativas'}`;
}

function participacaoDe(account: ContaResponseDTO, total: number): number | undefined {
  if (total <= 0 || account.situacao !== 'ATIVO' || !account.incluirNoTotal) return undefined;
  if (account.saldo <= 0) return undefined;
  return account.saldo / total;
}

function useGravacaoConta(editing: ContaResponseDTO | null, aoSalvar: () => void, recarregar: () => void) {
  const toast = useNotificacoes();
  const [saving, setSaving] = useState(false);
  const [removing, setRemoving] = useState<ContaResponseDTO | null>(null);

  const handleSubmit = async (payload: ContaRequestDTO) => {
    setSaving(true);

    try {
      if (editing) {
        await contaService.atualizar(editing.id, payload);
        toast.sucesso('Conta atualizada com sucesso!', payload.nome);
      } else {
        await contaService.criar(payload);
        toast.sucesso('Conta cadastrada com sucesso!', payload.nome);
      }
      aoSalvar();
    } catch (submitError) {
      toast.erro('Não foi possível salvar a conta!', submitError);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!removing) return;
    setSaving(true);

    try {
      await contaService.excluir(removing.id);
      toast.sucesso('Conta excluída com sucesso!', removing.nome);
      setRemoving(null);
      recarregar();
    } catch (deleteError) {
      toast.erro('Não foi possível excluir a conta!', deleteError);
      setRemoving(null);
    } finally {
      setSaving(false);
    }
  };

  return { saving, removing, setRemoving, handleSubmit, handleDelete };
}

function EsqueletoContas() {
  return (
    <div className={styles.stack} aria-busy="true">
      <Painel espacamento="none">
        <BlocoCarregando linhas={2} altura={92} />
      </Painel>
      <Painel espacamento="none">
        <BlocoCarregando linhas={5} altura={280} />
      </Painel>
    </div>
  );
}

function ResumoDasContas({ summary }: { summary: ResumoContas }) {
  return (
    <BarraResumo
      itens={[
        {
          rotulo: 'Saldo total',
          valor: <ValorMonetario valor={summary.total} tamanho="lg" contarAoAparecer />,
          dica: 'Soma das contas ativas que entram no total',
        },
        {
          rotulo: 'Fora do saldo total',
          valor: <ValorMonetario valor={summary.excluded} tom="muted" contarAoAparecer />,
          dica: 'Contas marcadas para não somar',
        },
        {
          rotulo: 'Contas',
          valor: <span className={styles.count}>{summary.activeCount} ativas</span>,
          dica: dicaDasInativas(summary.inactiveCount),
        },
      ]}
    />
  );
}

function ConteudoDaExclusao({ removing }: { removing: ContaResponseDTO }) {
  return (
    <>
      <strong className={styles.confirmTitle}>{removing.nome}</strong>
      <span className={styles.confirmMeta}>
        {removing.instituicao} — {rotuloTipoConta[removing.tipo]}
      </span>
      <ValorMonetario valor={removing.saldo} />
    </>
  );
}

export function PaginaContas() {
  const [editing, setEditing] = useState<ContaResponseDTO | null>(null);
  const [creating, setCreating] = useState(false);

  const fetchAccounts = useCallback((signal: AbortSignal) => contaService.listar(signal), []);
  const { dados, carregando, erro, recarregar } = useDadosAssincronos(fetchAccounts);

  const accounts = useMemo(() => dados ?? [], [dados]);
  const summary = useMemo(() => resumoDasContas(accounts), [accounts]);

  const closeForm = () => {
    setCreating(false);
    setEditing(null);
  };

  const { saving, removing, setRemoving, handleSubmit, handleDelete } = useGravacaoConta(
    editing,
    () => {
      closeForm();
      recarregar();
    },
    recarregar,
  );

  return (
    <>
      <CabecalhoPagina
        titulo="Contas"
        descricao="Onde o seu dinheiro está hoje"
        acoes={
          <Botao tamanho="sm" icone={Plus} onClick={() => setCreating(true)}>
            Nova conta
          </Botao>
        }
      />

      {carregando && !dados ? (
        <EsqueletoContas />
      ) : erro ? (
        <Painel espacamento="none">
          <EstadoVazio
            titulo="Não foi possível carregar as contas"
            descricao={erro.message}
            acao={
              <Botao variante="secondary" onClick={recarregar}>
                Tentar de novo
              </Botao>
            }
          />
        </Painel>
      ) : accounts.length === 0 ? (
        <Painel espacamento="none">
          <EstadoVazio
            icone={Wallet}
            titulo="Nenhuma conta cadastrada"
            descricao="Cadastre a primeira conta para acompanhar o saldo e registrar lançamentos."
            acao={
              <Botao icone={Plus} onClick={() => setCreating(true)}>
                Nova conta
              </Botao>
            }
          />
        </Painel>
      ) : (
        <div className={`${styles.stack} refreshing`} aria-busy={carregando}>
          <ResumoDasContas summary={summary} />

          <section className={styles.section} aria-labelledby="titulo-contas">
            <h2 id="titulo-contas" className="visually-hidden">
              Contas
            </h2>
            <ul className={styles.grid}>
              {accounts.map((account) => (
                <CartaoConta
                  key={account.id}
                  conta={account}
                  participacao={participacaoDe(account, summary.total)}
                  aoEditar={setEditing}
                  aoExcluir={setRemoving}
                />
              ))}
            </ul>
          </section>
        </div>
      )}

      <ModalFormularioConta
        aberto={creating || editing !== null}
        conta={editing}
        salvando={saving}
        aoEnviar={handleSubmit}
        aoFechar={closeForm}
      />

      <DialogoConfirmacao
        aberto={removing !== null}
        titulo="Excluir conta"
        descricao="Esta ação não pode ser desfeita."
        rotuloConfirmar="Excluir"
        carregando={saving}
        aoConfirmar={handleDelete}
        aoCancelar={() => setRemoving(null)}
      >
        {removing ? <ConteudoDaExclusao removing={removing} /> : null}
      </DialogoConfirmacao>
    </>
  );
}
