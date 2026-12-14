import { useCallback, useEffect, useRef, useState } from 'react';
import { BellRing, Check, RotateCw } from 'lucide-react';
import { Botao, CampoSelecao, CabecalhoPainel, CorpoPainel, EstadoVazio, Esqueleto, IndicadorGiratorio, Interruptor, Painel } from '@/components/ui';
import {
  gruposTiposAviso,
  opcoesAntecedenciaAviso,
  opcoesLembreteInvestimentoAviso,
  opcoesLembreteMetaAviso,
  opcoesLimiteCartaoAviso,
} from '@/constants/aviso/aviso';
import type { ControleTipoAviso } from '@/constants/aviso/aviso';
import { useDadosAssincronos } from '@/hooks/useDadosAssincronos';
import { useAvisos } from '@/providers/ProvedorAvisos';
import { useNotificacoes } from '@/providers/ProvedorNotificacoes';
import { avisoService } from '@/services';
import type { Opcao, PreferenciasAvisosResponseDTO, TipoAviso } from '@/types';
import styles from './PainelPreferenciasAvisos.module.css';

type CampoNumerico = 'diasAntecedencia' | 'percentualLimiteCartao' | 'diasLembreteInvestimento' | 'diasLembreteMeta';

const controles: Record<ControleTipoAviso, { campo: CampoNumerico; opcoes: Opcao[]; rotulo: string }> = {
  limiteCartao: { campo: 'percentualLimiteCartao', opcoes: opcoesLimiteCartaoAviso, rotulo: 'Avisar do limite do cartão' },
  lembreteInvestimento: {
    campo: 'diasLembreteInvestimento',
    opcoes: opcoesLembreteInvestimentoAviso,
    rotulo: 'Lembrar de atualizar investimentos',
  },
  lembreteMeta: {
    campo: 'diasLembreteMeta',
    opcoes: opcoesLembreteMetaAviso,
    rotulo: 'Lembrar de registrar preço das metas',
  },
};

type EstadoGravacao = 'parado' | 'salvando' | 'salvo';

type GrupoDeTipos = (typeof gruposTiposAviso)[number];
type ItemDeTipo = GrupoDeTipos['itens'][number];

interface AcoesDasPreferencias {
  preferences: PreferenciasAvisosResponseDTO;
  ligado: (tipo: TipoAviso) => boolean;
  aoAlternarTipo: (tipo: TipoAviso, ligado: boolean) => void;
  aoMudarNumero: (campo: CampoNumerico, valor: string) => void;
}

function tiposComEscolha(tiposDesligados: TipoAviso[], tipo: TipoAviso, ligado: boolean): TipoAviso[] {
  return ligado ? tiposDesligados.filter((item) => item !== tipo) : [...tiposDesligados, tipo];
}

function mensagemDaDevolucao(quantidade: number): string {
  return quantidade === 1
    ? '1 aviso lido ou adiado voltou aos novos.'
    : `${quantidade} avisos lidos ou adiados voltaram aos novos.`;
}

function descricaoDosDeixadosDeLado(quantidade: number): string {
  if (quantidade === 0) return 'Nenhum aviso lido ou adiado no momento.';
  if (quantidade === 1) return '1 aviso está fora dos novos. Ele volta sozinho quando a situação mudar.';
  return `${quantidade} avisos estão fora dos novos. Eles voltam sozinhos quando a situação mudar.`;
}

function usePreferenciasAvisos() {
  const toast = useNotificacoes();
  const { atualizarAvisos } = useAvisos();
  const [preferences, setPreferences] = useState<PreferenciasAvisosResponseDTO | null>(null);
  const [saveState, setSaveState] = useState<EstadoGravacao>('parado');
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const pending = useRef(0);

  const fetchPreferences = useCallback((signal: AbortSignal) => avisoService.buscarPreferencias(signal), []);
  const loaded = useDadosAssincronos(fetchPreferences);

  useEffect(() => {
    if (loaded.dados) setPreferences(loaded.dados);
  }, [loaded.dados]);

  const save = (next: PreferenciasAvisosResponseDTO, previous: PreferenciasAvisosResponseDTO) => {
    setPreferences(next);
    setSaveState('salvando');
    pending.current += 1;

    queue.current = queue.current
      .then(() => avisoService.atualizarPreferencias(next))
      .then(() => {
        atualizarAvisos();
      })
      .catch((causa: unknown) => {
        setPreferences(previous);
        toast.erro('Não foi possível salvar as preferências de avisos!', causa);
      })
      .finally(() => {
        pending.current -= 1;
        if (pending.current === 0) setSaveState('salvo');
      });
  };

  const toggleType = (tipo: TipoAviso, ligado: boolean) => {
    if (!preferences) return;
    save({ ...preferences, tiposDesligados: tiposComEscolha(preferences.tiposDesligados, tipo, ligado) }, preferences);
  };

  const changeNumber = (campo: CampoNumerico, valor: string) => {
    if (!preferences) return;
    const numero = Number(valor);
    if (preferences[campo] === numero) return;
    save({ ...preferences, [campo]: numero }, preferences);
  };

  const enabled = (tipo: TipoAviso) => !preferences?.tiposDesligados.includes(tipo);

  return { preferences, saveState, loaded, toggleType, changeNumber, enabled };
}

function useDevolverAvisos(setAside: number) {
  const toast = useNotificacoes();
  const { atualizarAvisos } = useAvisos();
  const [restoring, setRestoring] = useState(false);

  const restoreAll = async () => {
    setRestoring(true);
    try {
      await avisoService.devolverTodosAosNovos();
      toast.sucesso('Avisos devolvidos ao sino!', mensagemDaDevolucao(setAside));
      atualizarAvisos();
    } catch (causa) {
      toast.erro('Não foi possível devolver os avisos ao sino!', causa);
    } finally {
      setRestoring(false);
    }
  };

  return { restoring, restoreAll };
}

function EstadoDaGravacao({ saveState }: { saveState: EstadoGravacao }) {
  return (
    <span className={styles.saveState} aria-live="polite">
      {saveState === 'salvando' ? (
        <>
          <IndicadorGiratorio tamanho={13} />
          Salvando
        </>
      ) : saveState === 'salvo' ? (
        <>
          <Check size={14} strokeWidth={2.5} aria-hidden="true" />
          Alterações salvas
        </>
      ) : null}
    </span>
  );
}

function ItemDeAviso({ item, acoes }: { item: ItemDeTipo; acoes: AcoesDasPreferencias }) {
  const on = acoes.ligado(item.tipo);
  const control = item.controle ? controles[item.controle] : null;

  return (
    <li className={styles.item}>
      <Interruptor
        checked={on}
        onChange={(ligado) => acoes.aoAlternarTipo(item.tipo, ligado)}
        rotulo={item.rotulo}
        {...(item.dica ? { dica: item.dica } : {})}
        className={styles.switch}
      />
      {control ? (
        <CampoSelecao
          opcoes={control.opcoes}
          value={String(acoes.preferences[control.campo])}
          onChange={(valor) => acoes.aoMudarNumero(control.campo, valor)}
          tamanho="sm"
          larguraPelaMaiorOpcao
          abrirSempreAbaixo
          listaNaLarguraDoCampo
          disabled={!on}
          aria-label={control.rotulo}
          className={styles.itemControl}
        />
      ) : null}
    </li>
  );
}

function GrupoDeAvisos({ group, acoes }: { group: GrupoDeTipos; acoes: AcoesDasPreferencias }) {
  const anyEnabled = group.itens.some((item) => acoes.ligado(item.tipo));

  return (
    <section className={styles.group} aria-label={group.titulo}>
      <header className={styles.groupHeader}>
        <h3 className={styles.groupTitle}>{group.titulo}</h3>
        {group.usaAntecedencia ? (
          <CampoSelecao
            opcoes={opcoesAntecedenciaAviso}
            value={String(acoes.preferences.diasAntecedencia)}
            onChange={(valor) => acoes.aoMudarNumero('diasAntecedencia', valor)}
            tamanho="sm"
            larguraPelaMaiorOpcao
            prefixo="Avisar:"
            disabled={!anyEnabled}
            aria-label="Antecedência dos avisos de pagamentos e agenda"
          />
        ) : null}
      </header>

      <ul className={styles.items}>
        {group.itens.map((item) => (
          <ItemDeAviso key={item.tipo} item={item} acoes={acoes} />
        ))}
      </ul>
    </section>
  );
}

function DevolverAvisos({ setAside }: { setAside: number }) {
  const { restoring, restoreAll } = useDevolverAvisos(setAside);

  return (
    <div className={styles.restore}>
      <span className={styles.restoreIcon} aria-hidden="true">
        <BellRing size={16} strokeWidth={2} />
      </span>
      <div className={styles.restoreText}>
        <span className={styles.restoreTitle}>Avisos lidos e adiados</span>
        <span className={styles.restoreDescription}>{descricaoDosDeixadosDeLado(setAside)}</span>
      </div>
      <Botao
        variante="secondary"
        tamanho="sm"
        icone={RotateCw}
        onClick={restoreAll}
        carregando={restoring}
        disabled={setAside === 0 || restoring}
      >
        Mostrar de novo
      </Botao>
    </div>
  );
}

function EsqueletoPreferencias() {
  return (
    <div className={styles.skeleton} aria-busy="true">
      {Array.from({ length: 5 }).map((_, index) => (
        <Esqueleto key={index} largura={index % 2 === 0 ? 260 : 200} altura={18} />
      ))}
    </div>
  );
}

export function PainelPreferenciasAvisos() {
  const { avisos } = useAvisos();
  const { preferences, saveState, loaded, toggleType, changeNumber, enabled } = usePreferenciasAvisos();
  const setAside = (avisos ?? []).filter((alert) => alert.estado !== 'NOVO').length;

  return (
    <Painel>
      <CabecalhoPainel
        titulo="Avisos"
        descricao="Escolha o que aparece no sino e com quanta antecedência"
        acao={<EstadoDaGravacao saveState={saveState} />}
      />
      <CorpoPainel>
        {loaded.erro && !preferences ? (
          <EstadoVazio
            titulo="Não foi possível carregar as preferências"
            descricao={loaded.erro.message}
            acao={
              <Botao variante="secondary" icone={RotateCw} onClick={loaded.recarregar}>
                Tentar de novo
              </Botao>
            }
          />
        ) : !preferences ? (
          <EsqueletoPreferencias />
        ) : (
          <div className={styles.layout}>
            <div className={styles.groups}>
              {gruposTiposAviso.map((group) => (
                <GrupoDeAvisos
                  key={group.titulo}
                  group={group}
                  acoes={{ preferences, ligado: enabled, aoAlternarTipo: toggleType, aoMudarNumero: changeNumber }}
                />
              ))}

              <DevolverAvisos setAside={setAside} />
            </div>
          </div>
        )}
      </CorpoPainel>
    </Painel>
  );
}
