import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, URL } from 'node:url';

function saidaDoGit(...argumentos: string[]): string {
  try {
    return execFileSync('git', argumentos, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch {
    return '';
  }
}

function versaoDaUltimaTag(): { versao: string; dataLancamento: string } {
  const tag = saidaDoGit('tag', '--list', 'v[0-9]*.[0-9]*.[0-9]*', '--sort=-v:refname').split('\n')[0] ?? '';
  if (!tag) return { versao: '', dataLancamento: '' };

  const data = saidaDoGit('log', '-1', '--format=%cI', tag);
  return {
    versao: tag.replace(/^v/, ''),
    dataLancamento: data ? new Date(data).toISOString().replace(/\.\d{3}Z$/, 'Z') : '',
  };
}

export default defineConfig(({ command }) => {
  const { versao, dataLancamento } = command === 'serve' ? versaoDaUltimaTag() : { versao: '', dataLancamento: '' };

  return {
    plugins: [react()],
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
    define: {
      'import.meta.env.VITE_VERSAO': JSON.stringify(versao),
      'import.meta.env.VITE_DATA_LANCAMENTO': JSON.stringify(dataLancamento),
    },
    server: {
      port: 5173,
    },
    build: {
      rollupOptions: {
        output: {
          manualChunks: {
            react: ['react', 'react-dom', 'react-router-dom'],
            charts: ['recharts'],
          },
        },
      },
    },
  };
});
