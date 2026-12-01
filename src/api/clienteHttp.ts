import { ambiente } from '@/constants/ambiente';
import type { ErrorResponseDTO } from '@/types';
import { ErroApi } from './ErroApi';

type ValorConsulta = string | number | boolean | undefined | null;

interface OpcoesRequisicao {
  consulta?: Record<string, ValorConsulta>;
  signal?: AbortSignal;
  cabecalhos?: Record<string, string>;
}

interface Cancelamento {
  signal: AbortSignal;
  expirou: () => boolean;
  encerrar: () => void;
}

const TEMPO_LIMITE_PADRAO_MS = 15000;

function montarUrl(path: string, query?: Record<string, ValorConsulta>): string {
  const base = ambiente.urlApi.replace(/\/$/, '');
  const url = new URL(`${base}${path.startsWith('/') ? path : `/${path}`}`);

  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== null && value !== '') {
        url.searchParams.set(key, String(value));
      }
    }
  }

  return url.toString();
}

function obterTokenAutenticacao(): string | null {
  return null;
}

function mensagensDosCampos(errors: unknown): string | null {
  if (!Array.isArray(errors)) return null;

  const mensagens = errors
    .map((item: unknown) =>
      item && typeof item === 'object' && 'mensagem' in item && typeof item.mensagem === 'string' ? item.mensagem : '',
    )
    .filter((mensagem) => mensagem !== '');

  return mensagens.length > 0 ? mensagens.join(' ') : null;
}

async function interpretarErro(response: Response): Promise<ErroApi> {
  let message = `Falha na requisição (${response.status})`;
  let code = 'erro_http';
  let details: unknown;

  try {
    const body = (await response.json()) as Partial<ErrorResponseDTO>;
    message = mensagensDosCampos(body.errors) ?? body.detail ?? body.title ?? message;
    code = body.type ?? code;
    details = body.errors;
  } catch {
  }

  return new ErroApi(message, response.status, code, details);
}

function criarCancelamento(signalExterno?: AbortSignal): Cancelamento {
  const controller = new AbortController();
  let expirou = false;
  const timeout = setTimeout(() => {
    expirou = true;
    controller.abort();
  }, TEMPO_LIMITE_PADRAO_MS);
  const cancelar = () => controller.abort();

  if (signalExterno?.aborted) {
    controller.abort();
  } else {
    signalExterno?.addEventListener('abort', cancelar, { once: true });
  }

  return {
    signal: controller.signal,
    expirou: () => expirou,
    encerrar: () => {
      clearTimeout(timeout);
      signalExterno?.removeEventListener('abort', cancelar);
    },
  };
}

function montarCabecalhos(temCorpo: boolean, cabecalhos?: Record<string, string>): Record<string, string> {
  const token = obterTokenAutenticacao();

  return {
    Accept: 'application/json',
    ...(temCorpo ? { 'Content-Type': 'application/json' } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...cabecalhos,
  };
}

async function lerResposta<T>(response: Response): Promise<T> {
  if (!response.ok) {
    throw await interpretarErro(response);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

function traduzirFalha(error: unknown, expirou: boolean): unknown {
  if (error instanceof ErroApi) return error;
  if (error instanceof DOMException && error.name === 'AbortError') {
    return expirou ? new ErroApi('A requisição demorou demais e foi cancelada!', 0, 'timeout') : error;
  }
  return new ErroApi('Não foi possível falar com o servidor!', 0, 'network_error', error);
}

async function requisitar<T>(method: string, path: string, body?: unknown, options: OpcoesRequisicao = {}): Promise<T> {
  const cancelamento = criarCancelamento(options.signal);
  const temCorpo = body !== undefined;

  try {
    const response = await fetch(montarUrl(path, options.consulta), {
      method,
      signal: cancelamento.signal,
      headers: montarCabecalhos(temCorpo, options.cabecalhos),
      ...(temCorpo ? { body: JSON.stringify(body) } : {}),
    });

    return await lerResposta<T>(response);
  } catch (error) {
    throw traduzirFalha(error, cancelamento.expirou());
  } finally {
    cancelamento.encerrar();
  }
}

export const clienteHttp = {
  get: <T>(path: string, options?: OpcoesRequisicao) => requisitar<T>('GET', path, undefined, options),
  post: <T>(path: string, body?: unknown, options?: OpcoesRequisicao) => requisitar<T>('POST', path, body, options),
  put: <T>(path: string, body?: unknown, options?: OpcoesRequisicao) => requisitar<T>('PUT', path, body, options),
  delete: <T>(path: string, options?: OpcoesRequisicao) => requisitar<T>('DELETE', path, undefined, options),
};
