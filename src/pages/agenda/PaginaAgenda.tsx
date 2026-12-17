import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  EsqueletoAgenda,
  GradeAgenda,
  ListaAgenda,
  ModalDoDia,
  PainelDestaque,
  RespostaDoMes,
  diaEmDestaque,
  nadaMaisNoMes,
  saidaDaAgenda,
} from '@/components/agenda';
import { NavegadorMes } from '@/components/comum';
import { CabecalhoPagina } from '@/components/layout';
import { Botao, EstadoVazio, Painel } from '@/components/ui';
import { MESES_FUTUROS_AGENDA, MESES_PASSADOS_AGENDA } from '@/constants/agenda/agenda';
import { useConsultaMidia } from '@/hooks/useConsultaMidia';
import { useDadosAssincronos } from '@/hooks/useDadosAssincronos';
import { useEsqueletoVisto } from '@/hooks/useEsqueletoVisto';
import { useSaidaAnimada } from '@/hooks/useSaidaAnimada';
import { PARAMETRO_DIA } from '@/routes/caminhos';
import { agendaService } from '@/services';
import type { AgendaResponseDTO } from '@/types';
import { chaveMesPorDeslocamento } from '@/utils/data';
import { juntarClasses } from '@/utils/juntarClasses';
import styles from './PaginaAgenda.module.css';

const FORMATO_DO_DIA = /^\d{4}-\d{2}-\d{2}$/;

const limites = () => ({
  minimo: chaveMesPorDeslocamento(-MESES_PASSADOS_AGENDA),
  maximo: chaveMesPorDeslocamento(MESES_FUTUROS_AGENDA),
});

function diaValido(dia: string | null): dia is string {
  if (!dia || !FORMATO_DO_DIA.test(dia)) return false;
  const { minimo, maximo } = limites();
  const mes = dia.slice(0, 7);
  return mes >= minimo && mes <= maximo;
}

function useDiaAberto() {
  const [searchParams, setSearchParams] = useSearchParams();
  const pedido = searchParams.get(PARAMETRO_DIA);
  const [mes, setMes] = useState(() => (diaValido(pedido) ? pedido.slice(0, 7) : chaveMesPorDeslocamento(0)));
  const [aberto, setAberto] = useState<string | null>(null);

  useEffect(() => {
    if (pedido === null) return;
    if (diaValido(pedido)) {
      setMes(pedido.slice(0, 7));
      setAberto(pedido);
    }
    setSearchParams({}, { replace: true });
  }, [pedido, setSearchParams]);

  return { mes, setMes, aberto, setAberto };
}

interface ConteudoDaAgendaProps {
  agenda: AgendaResponseDTO;
  carregando: boolean;
  aberto: string | null;
  aoAbrirDia: (data: string | null) => void;
}

function ConteudoDaAgenda({ agenda, carregando, aberto, aoAbrirDia }: ConteudoDaAgendaProps) {
  const emLista = useConsultaMidia('(max-width: 899px)');
  const destaque = diaEmDestaque(agenda);
  if (!destaque) return null;

  const Dias = emLista ? ListaAgenda : GradeAgenda;

  return (
    <div className={juntarClasses(styles.layout, 'refreshing')} aria-busy={carregando}>
      <Painel className={styles.mes}>
        <RespostaDoMes agenda={agenda} destaque={destaque.data} />
        <Dias agenda={agenda} destaque={destaque.data} aoAbrirDia={aoAbrirDia} />
      </Painel>

      <div className={styles.lado} data-saida="painel" data-encolhido={nadaMaisNoMes(agenda, destaque.data) || undefined}>
        <PainelDestaque className={styles.destaque} agenda={agenda} dia={destaque} aoAbrirDia={aoAbrirDia} />
      </div>

      <ModalDoDia
        agenda={agenda}
        data={carregando ? null : aberto}
        destaque={destaque.data}
        aoMudarDia={aoAbrirDia}
        aoFechar={() => aoAbrirDia(null)}
      />
    </div>
  );
}

export function PaginaAgenda() {
  const { mes, setMes, aberto, setAberto } = useDiaAberto();
  const telaRef = useSaidaAnimada<HTMLDivElement>('dar-lugar', saidaDaAgenda);
  const esqueletoVisto = useEsqueletoVisto();

  const fetchAgenda = useCallback((signal: AbortSignal) => agendaService.buscar(mes, signal), [mes]);
  const { dados: agenda, carregando, erro, recarregar } = useDadosAssincronos(fetchAgenda, [mes]);

  return (
    <div ref={telaRef} className={styles.tela}>
      <CabecalhoPagina
        titulo="Agenda financeira"
        descricao="Quanto você tem em cada dia, com o que já entrou, o que saiu e o que ainda vem"
        acoes={<NavegadorMes mes={mes} aoAlterar={setMes} {...limites()} />}
      />

      {erro ? (
        <Painel espacamento="none">
          <EstadoVazio
            titulo="Não foi possível carregar a agenda"
            descricao={erro.message}
            acao={
              <Botao variante="secondary" onClick={recarregar}>
                Tentar de novo
              </Botao>
            }
          />
        </Painel>
      ) : !agenda || !esqueletoVisto ? (
        <EsqueletoAgenda className={styles.layout} />
      ) : (
        <ConteudoDaAgenda agenda={agenda} carregando={carregando} aberto={aberto} aoAbrirDia={setAberto} />
      )}
    </div>
  );
}
