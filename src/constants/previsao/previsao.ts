import type { MesPrevisaoResponseDTO } from '@/types';

type ChaveLinhaPrevisao = keyof Pick<
  MesPrevisaoResponseDTO,
  'receita' | 'recorrentes' | 'parcelas' | 'comprasCartao' | 'variavel' | 'agendados' | 'aportes'
>;

interface LinhaPrevisao {
  chave: ChaveLinhaPrevisao;
  rotulo: string;
  entrada: boolean;
}

export const linhasPrevisao: LinhaPrevisao[] = [
  { chave: 'receita', rotulo: 'Receitas', entrada: true },
  { chave: 'recorrentes', rotulo: 'Recorrentes', entrada: false },
  { chave: 'parcelas', rotulo: 'Parcelas', entrada: false },
  { chave: 'comprasCartao', rotulo: 'Cartão', entrada: false },
  { chave: 'variavel', rotulo: 'Variável', entrada: false },
  { chave: 'agendados', rotulo: 'Agendados', entrada: false },
  { chave: 'aportes', rotulo: 'Aportes', entrada: false },
];
