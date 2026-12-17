import { useLayoutEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { CircleCheck, Info } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ValorMonetario } from '@/components/comum';
import { corDaPaleta } from '@/constants/cores';
import { Botao, Painel, Selo } from '@/components/ui';
import { useTelas } from '@/providers/ProvedorTelas';
import { caminhos } from '@/routes/caminhos';
import type { AgendaResponseDTO, DiaAgendaResponseDTO, TokenCor } from '@/types';
import { formatarDiaDaSemana } from '@/utils/formatacao';
import { juntarClasses } from '@/utils/juntarClasses';
import { tomDaSituacao } from './aparencia';
import { EventoDaAgenda } from './EventoDaAgenda';
import {
  maioresSaidas,
  momentoDoMes,
  movimentosSeguintes,
  nadaMaisNoMes,
  nomeCurto,
  nomeDoDia,
  numeroDoDia,
  parteDoTotal,
  quandoCai,
  rotuloDoDestaque,
  situacaoCurta,
  tituloDasSaidas,
  tituloDoFimDoMes,
} from './leitura';
import styles from './PainelDestaque.module.css';

interface PainelDestaqueProps {
  agenda: AgendaResponseDTO;
  dia: DiaAgendaResponseDTO;
  aoAbrirDia: (data: string) => void;
  className?: string | undefined;
}

const EVENTOS_NO_PAINEL = 3;
const SEGUINTES_NO_PAINEL = 4;
const SAIDAS_NO_PAINEL = 6;
const CORES_DAS_SAIDAS: TokenCor[] = [1, 15, 16, 7, 12, 5];

function corDaSaida(posicao: number): string {
  return corDaPaleta(CORES_DAS_SAIDAS[posicao % CORES_DAS_SAIDAS.length] ?? 1);
}

function useQuantosCabem(chave: string) {
  const listaRef = useRef<HTMLUListElement>(null);
  const [quantos, setQuantos] = useState<number | null>(null);

  useLayoutEffect(() => {
    const lista = listaRef.current;
    if (!lista) return;

    const medir = () => {
      const itens = [...lista.children].filter((item): item is HTMLElement => item instanceof HTMLElement && item.offsetParent !== null);
      const coluna = itens[0]?.offsetLeft;
      setQuantos(itens.filter((item) => item.offsetLeft === coluna).length);
    };

    medir();
    const observador = new ResizeObserver(medir);
    observador.observe(lista);
    return () => observador.disconnect();
  }, [chave]);

  return { listaRef, quantos };
}

function Seguintes({ agenda, destaque }: { agenda: AgendaResponseDTO; destaque: string }) {
  const seguintes = movimentosSeguintes(agenda, destaque).slice(0, SEGUINTES_NO_PAINEL);
  if (seguintes.length === 0) return null;

  return (
    <section className={juntarClasses(styles.block, styles.nextBlock)}>
      <h4 className={styles.blockTitle}>Depois disso</h4>
      <ul className={styles.next}>
        {seguintes.map(({ data, evento }, indice) => (
          <EventoDaAgenda
            key={indice}
            evento={evento}
            detalhe={`${formatarDiaDaSemana(data)}, ${numeroDoDia(data)} — ${situacaoCurta(evento)}`}
          />
        ))}
      </ul>
    </section>
  );
}

function OQueMaisPesa({ agenda }: { agenda: AgendaResponseDTO }) {
  const { total, itens } = maioresSaidas(agenda);
  const mostrados = itens.slice(0, SAIDAS_NO_PAINEL);
  const { listaRef, quantos } = useQuantosCabem(`${agenda.mes}-${mostrados.length}-${total}`);
  if (itens.length === 0) return null;

  const visiveis = mostrados.slice(0, quantos ?? mostrados.length);
  const outras = itens.slice(visiveis.length);
  const valorDasOutras = -outras.reduce((soma, item) => soma + item.evento.valor, 0);

  return (
    <section className={juntarClasses(styles.block, styles.weightBlock)}>
      <h4 className={juntarClasses(styles.blockTitle, styles.weightTitle)}>
        <span>{tituloDasSaidas(agenda)}</span>
        <ValorMonetario className={styles.weightTotal} valor={total} />
      </h4>
      <span className={styles.stack} aria-hidden="true">
        {visiveis.map(({ evento }, indice) => (
          <span
            key={indice}
            className={styles.slice}
            style={{ '--parte': -evento.valor / total, '--cor': corDaSaida(indice), '--indice': indice } as CSSProperties}
          />
        ))}
        {valorDasOutras > 0 ? (
          <span className={juntarClasses(styles.slice, styles.restSlice)} style={{ '--parte': valorDasOutras / total, '--indice': visiveis.length } as CSSProperties} />
        ) : null}
      </span>
      <ul ref={listaRef} className={styles.weights}>
        {mostrados.map(({ data, evento }, indice) => (
          <li key={indice} className={styles.weight}>
            <span className={styles.swatch} style={{ '--cor': corDaSaida(indice) } as CSSProperties} aria-hidden="true" />
            <span className={styles.weightName}>
              <span className={styles.weightLabel}>{nomeCurto(evento)}</span>
              <span className={styles.weightDay}>Dia {numeroDoDia(data)}</span>
            </span>
            <span className={styles.share}>
              {parteDoTotal(-evento.valor, total)}
              <span className="visually-hidden"> do total</span>
            </span>
            <ValorMonetario className={styles.weightValue} valor={-evento.valor} />
          </li>
        ))}
      </ul>
      {outras.length > 0 ? (
        <p className={styles.others}>
          <span className={juntarClasses(styles.swatch, styles.restSwatch)} aria-hidden="true" />
          <span>{outras.length === 1 ? 'Outra 1' : `Outras ${outras.length}`}</span>
          <span className={juntarClasses(styles.share, styles.restShare)}>
            {parteDoTotal(valorDasOutras, total)}
            <span className="visually-hidden"> do total</span>
          </span>
          <ValorMonetario className={styles.weightValue} valor={valorDasOutras} tom="muted" />
        </p>
      ) : null}
    </section>
  );
}

function Observacao({ agenda }: { agenda: AgendaResponseDTO }) {
  const { estaOculto } = useTelas();
  if (momentoDoMes(agenda) === 'passado') return null;

  if (!agenda.temReceitaRecorrente) {
    return (
      <p className={styles.note}>
        <Info size={14} strokeWidth={1.75} aria-hidden="true" />
        <span>
          Cadastre seu salário em{' '}
          {estaOculto(caminhos.recorrentes) ? (
            'Recorrentes'
          ) : (
            <Link className={styles.noteLink} to={caminhos.recorrentes}>
              Recorrentes
            </Link>
          )}{' '}
          para a agenda contar com ele nos próximos meses.
        </span>
      </p>
    );
  }

  if (agenda.gastoVariavelMedio <= 0) return null;

  return (
    <p className={styles.note}>
      <Info size={14} strokeWidth={1.75} aria-hidden="true" />
      <span>
        O gasto do dia a dia fica de fora, porque não tem data certa. Costuma ser de{' '}
        <ValorMonetario className={styles.noteValue} valor={agenda.gastoVariavelMedio} tom="muted" /> por mês.
      </span>
    </p>
  );
}

function FimDoMes({ agenda }: { agenda: AgendaResponseDTO }) {
  return (
    <Painel className={juntarClasses(styles.panel, styles.endPanel)}>
      <section className={styles.end} aria-label="Até o fim do mês">
        <h3 className={styles.blockTitle}>Até o fim do mês</h3>
        <div className={styles.endRow}>
          <span className={styles.endIcon} aria-hidden="true">
            <CircleCheck size={18} strokeWidth={2} />
          </span>
          <div className={styles.endText}>
            <strong>{tituloDoFimDoMes(agenda)}</strong>
            <span>
              O saldo fica em <ValorMonetario className={styles.endValue} valor={agenda.saldoFinal} /> até o fim do mês.
            </span>
          </div>
        </div>
      </section>
      <Observacao agenda={agenda} />
    </Painel>
  );
}

function DiaEmDestaque({ agenda, dia, aoAbrirDia }: Omit<PainelDestaqueProps, 'className'>) {
  const { situacao } = agenda.menorSaldo;
  const passou = dia.data < agenda.hoje;
  const mostrados = dia.eventos.length > EVENTOS_NO_PAINEL ? dia.eventos.slice(0, EVENTOS_NO_PAINEL - 1) : dia.eventos;
  const restantes = dia.eventos.length - mostrados.length;

  return (
    <section className={styles.day} data-situacao={situacao} aria-label={nomeDoDia(dia.data)}>
      <header className={styles.header}>
        <div>
          <h3 className={styles.title}>{nomeDoDia(dia.data)}</h3>
          <p className={styles.when}>{quandoCai(dia.data, agenda.hoje)}</p>
        </div>
        <Selo tom={tomDaSituacao[situacao]}>{rotuloDoDestaque(situacao)}</Selo>
      </header>

      <p className={styles.line}>
        <span>{passou ? 'Começou o dia com' : 'Começa o dia com'}</span>
        <ValorMonetario className={styles.lineValue} valor={dia.saldoInicial} />
      </p>

      {dia.eventos.length > 0 ? (
        <ul className={styles.events}>
          {mostrados.map((evento, indice) => (
            <EventoDaAgenda key={indice} evento={evento} />
          ))}
        </ul>
      ) : (
        <p className={styles.empty}>Nada marcado para este dia</p>
      )}
      {restantes > 0 ? (
        <Botao className={styles.more} variante="ghost" tamanho="sm" onClick={() => aoAbrirDia(dia.data)}>
          Ver mais {restantes}
        </Botao>
      ) : null}

      <p className={juntarClasses(styles.line, styles.lastLine)}>
        <span>{passou ? 'Terminou o dia com' : 'Termina o dia com'}</span>
        <ValorMonetario className={styles.result} valor={dia.saldoFinal} animar contarAoAparecer />
      </p>
    </section>
  );
}

export function PainelDestaque({ agenda, dia, aoAbrirDia, className }: PainelDestaqueProps) {
  if (nadaMaisNoMes(agenda, dia.data)) {
    return (
      <>
        <Painel className={juntarClasses(styles.panel, className)}>
          <DiaEmDestaque agenda={agenda} dia={dia} aoAbrirDia={aoAbrirDia} />
        </Painel>
        <FimDoMes agenda={agenda} />
      </>
    );
  }

  return (
    <Painel className={juntarClasses(styles.panel, className)}>
      <DiaEmDestaque agenda={agenda} dia={dia} aoAbrirDia={aoAbrirDia} />

      <div className={styles.blocks}>
        <Seguintes agenda={agenda} destaque={dia.data} />
        <OQueMaisPesa agenda={agenda} />
      </div>

      <Observacao agenda={agenda} />
    </Painel>
  );
}
