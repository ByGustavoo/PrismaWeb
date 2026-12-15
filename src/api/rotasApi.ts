export const rotasApi = {
  dashboard: {
    resumo: '/dashboard/resumo',
  },
  lancamentos: {
    listar: '/lancamentos',
    criar: '/lancamentos',
    porId: (id: string) => `/lancamentos/${id}`,
  },
  categorias: {
    listar: '/categorias',
  },
  contas: {
    listar: '/contas',
    criar: '/contas',
    origens: '/contas/origens',
    porId: (id: string) => `/contas/${id}`,
  },
  cartoes: {
    listar: '/cartoes',
    criar: '/cartoes',
    porId: (id: string) => `/cartoes/${id}`,
  },
  faturas: {
    listar: '/faturas',
    porId: (id: string) => `/faturas/${id}`,
    pagamento: (id: string) => `/faturas/${id}/pagamento`,
  },
  comprasParceladas: {
    listar: '/compras-parceladas',
    criar: '/compras-parceladas',
    porId: (id: string) => `/compras-parceladas/${id}`,
    pagamentoParcela: (id: string, numero: number) => `/compras-parceladas/${id}/parcelas/${numero}/pagamento`,
  },
  investimentos: {
    criar: '/investimentos',
    criarAcao: '/investimentos/acoes',
    porId: (id: string) => `/investimentos/${id}`,
    carteira: '/investimentos/carteira',
    extrato: (id: string) => `/investimentos/${id}/extrato`,
    aportes: (id: string) => `/investimentos/${id}/aportes`,
    resgates: (id: string) => `/investimentos/${id}/resgates`,
    saldos: (id: string) => `/investimentos/${id}/saldos`,
    compras: (id: string) => `/investimentos/${id}/compras`,
    vendas: (id: string) => `/investimentos/${id}/vendas`,
    cotacoes: (id: string) => `/investimentos/${id}/cotacoes`,
  },
  orcamentos: {
    criar: '/orcamentos',
    porId: (id: string) => `/orcamentos/${id}`,
    visaoGeral: '/orcamentos/visao-geral',
  },
  recorrentes: {
    listar: '/recorrentes',
    criar: '/recorrentes',
    porId: (id: string) => `/recorrentes/${id}`,
  },
  metas: {
    listar: '/metas',
    criar: '/metas',
    porId: (id: string) => `/metas/${id}`,
    precos: (id: string) => `/metas/${id}/precos`,
  },
  agenda: {
    buscar: '/agenda',
  },
  previsao: {
    resumo: '/previsao',
  },
  simulacoes: {
    compra: '/simulacoes/compra',
  },
  relatorios: {
    resumo: '/relatorios/resumo',
  },
  retrospectivas: {
    porAno: (ano: number) => `/retrospectivas/${ano}`,
  },
  avisos: {
    listar: '/avisos',
    leitura: (id: string) => `/avisos/${id}/leitura`,
    adiamento: (id: string) => `/avisos/${id}/adiamento`,
    leituraDeTodos: '/avisos/leitura',
    preferencias: '/avisos/preferencias',
  },
  telas: {
    ocultas: '/telas/ocultas',
  },
  limiteGastos: {
    buscar: '/limite-gastos',
  },
  sistema: {
    versao: '/sistema/versao',
  },
} as const;
