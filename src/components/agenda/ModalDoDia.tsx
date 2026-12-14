import { ChevronLeft, ChevronRight } from 'lucide-react';
import { ValorMonetario } from '@/components/comum';
import { Botao, Modal, Selo } from '@/components/ui';
import type { AgendaResponseDTO } from '@/types';
import { juntarClasses } from '@/utils/juntarClasses';
import { tomDaSituacao } from './aparencia';
import { EventoDaAgenda } from './EventoDaAgenda';
import { contagemDeMovimentos, nomeDoDia, quandoCai, rotuloDoDestaque } from './leitura';
import styles from './ModalDoDia.module.css';

interface ModalDoDiaProps {
  agenda: AgendaResponseDTO;
  data: string | null;
  destaque: string;
  aoMudarDia: (data: string) => void;
  aoFechar: () => void;
}

interface PassarDiaProps {
  rotulo: string;
  icone: typeof ChevronLeft;
  destino: string | undefined;
  aoMudarDia: (data: string) => void;
}

function PassarDia({ rotulo, icone, destino, aoMudarDia }: PassarDiaProps) {
  return (
    <Botao
      className={styles.step}
      variante="ghost"
      tamanho="sm"
      icone={icone}
      aria-label={destino ? `${rotulo}: ${nomeDoDia(destino)}` : rotulo}
      aria-disabled={destino ? undefined : true}
      onClick={() => destino && aoMudarDia(destino)}
    />
  );
}

export function ModalDoDia({ agenda, data, destaque, aoMudarDia, aoFechar }: ModalDoDiaProps) {
  const indice = agenda.dias.findIndex((dia) => dia.data === data);
  const dia = agenda.dias[indice];
  if (!dia) return null;

  const passou = dia.data < agenda.hoje;
  const { situacao } = agenda.menorSaldo;

  return (
    <Modal
      aberto
      aoFechar={aoFechar}
      titulo={nomeDoDia(dia.data)}
      descricao={`${quandoCai(dia.data, agenda.hoje)} — ${contagemDeMovimentos(dia.eventos.length)}`}
      seloTitulo={dia.data === destaque ? <Selo tom={tomDaSituacao[situacao]}>{rotuloDoDestaque(situacao)}</Selo> : null}
      acoes={
        <>
          <PassarDia rotulo="Dia anterior" icone={ChevronLeft} destino={agenda.dias[indice - 1]?.data} aoMudarDia={aoMudarDia} />
          <PassarDia rotulo="Próximo dia" icone={ChevronRight} destino={agenda.dias[indice + 1]?.data} aoMudarDia={aoMudarDia} />
        </>
      }
    >
      <p className="visually-hidden" role="status">
        {nomeDoDia(dia.data)}
      </p>

      <div key={dia.data} className={styles.content}>
        <p className={styles.line}>
          <span>{passou ? 'Começou o dia com' : 'Começa o dia com'}</span>
          <ValorMonetario className={styles.lineValue} valor={dia.saldoInicial} tom={dia.saldoInicial < 0 ? 'negative' : 'default'} />
        </p>

        {dia.eventos.length > 0 ? (
          <ul className={styles.events}>
            {dia.eventos.map((evento, posicao) => (
              <EventoDaAgenda key={posicao} evento={evento} comLink />
            ))}
          </ul>
        ) : (
          <p className={styles.empty}>Nada marcado para este dia. O saldo continua o mesmo.</p>
        )}

        <p className={juntarClasses(styles.line, styles.lastLine)}>
          <span>{passou ? 'Terminou o dia com' : 'Termina o dia com'}</span>
          <ValorMonetario className={styles.result} valor={dia.saldoFinal} tom={dia.saldoFinal < 0 ? 'negative' : 'default'} />
        </p>
      </div>
    </Modal>
  );
}
