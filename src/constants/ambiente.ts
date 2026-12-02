const configuracaoExecucao = typeof window === 'undefined' ? undefined : window.__PRISMA_CONFIG__;

export const ambiente = {
  urlApi:
    configuracaoExecucao?.urlApi || import.meta.env.VITE_API_URL || 'http://localhost:9017/PrismaAPI/v1',
  versao: configuracaoExecucao?.versao || import.meta.env.VITE_VERSAO || null,
  dataLancamento: configuracaoExecucao?.dataLancamento || import.meta.env.VITE_DATA_LANCAMENTO || null,
} as const;
