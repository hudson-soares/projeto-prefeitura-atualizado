/**
 * Logger seguro centralizado
 * Remove/mascara PII em produção e desabilita logs de debug/info
 */

import { sanitizeData, sanitizeUrl } from './redact';

const isDevelopment = import.meta.env.DEV;
const isProduction = import.meta.env.PROD;

/**
 * Normaliza erros para extrair apenas informações seguras
 */
export function normalizeError(error: unknown): {
  message: string;
  code?: string;
  type?: string;
} {
  if (error instanceof Error) {
    return {
      message: error.message || 'Erro desconhecido',
      type: error.name,
    };
  }

  if (typeof error === 'string') {
    return {
      message: error,
    };
  }

  if (typeof error === 'object' && error !== null) {
    const err = error as any;
    return {
      message: err.message || err.error || 'Erro desconhecido',
      code: err.code,
      type: err.type || err.name,
    };
  }

  return {
    message: 'Erro desconhecido',
  };
}

/**
 * Logger centralizado com sanitização automática
 */
export const logger = {
  /**
   * Debug: Apenas em desenvolvimento
   */
  debug: (...args: any[]): void => {
    if (!isDevelopment) return; // Não loga em produção
    
    const sanitized = args.map(arg => sanitizeData(arg));
    console.debug('[DEBUG]', ...sanitized);
  },

  /**
   * Info: Apenas em desenvolvimento
   */
  info: (...args: any[]): void => {
    if (!isDevelopment) return; // Não loga em produção
    
    const sanitized = args.map(arg => sanitizeData(arg));
    console.info('[INFO]', ...sanitized);
  },

  /**
   * Log: Apenas em desenvolvimento (com sanitização)
   */
  log: (...args: any[]): void => {
    if (!isDevelopment) return; // Não loga em produção
    
    const sanitized = args.map(arg => sanitizeData(arg));
    console.log(...sanitized);
  },

  /**
   * Warn: Sempre loga, mas sanitiza em produção
   */
  warn: (...args: any[]): void => {
    const sanitized = args.map(arg => sanitizeData(arg));
    console.warn('[WARN]', ...sanitized);
  },

  /**
   * Error: Sempre loga, mas sanitiza em produção
   * Aceita erro normalizado ou qualquer valor
   */
  error: (...args: any[]): void => {
    const sanitized = args.map(arg => {
      // Se for erro, normalizar primeiro
      if (arg instanceof Error) {
        const normalized = normalizeError(arg);
        return isProduction ? normalized : arg;
      }
      return sanitizeData(arg);
    });
    
    console.error('[ERROR]', ...sanitized);
  },

  /**
   * Log de erro normalizado (recomendado para tratamento de erros)
   */
  errorSafe: (error: unknown, context?: string): void => {
    const normalized = normalizeError(error);
    const contextMsg = context ? `[${context}]` : '';
    
    if (isProduction) {
      // Em produção: apenas mensagem genérica
      console.error('[ERROR]', contextMsg, normalized.message);
    } else {
      // Em desenvolvimento: mais detalhes (mas sanitizados)
      console.error('[ERROR]', contextMsg, normalized, error);
    }
  },
};

/**
 * Helper para logar URLs de forma segura
 */
export function logUrl(url: string, label?: string): void {
  if (!isDevelopment) return;
  
  const sanitized = sanitizeUrl(url);
  logger.debug(label || 'URL:', sanitized);
}

/**
 * Helper para logar requisições de forma segura
 */
export function logRequest(method: string, url: string, data?: any): void {
  if (!isDevelopment) return;
  
  const sanitizedUrl = sanitizeUrl(url);
  logger.debug(`[${method}]`, sanitizedUrl, data ? sanitizeData(data) : '');
}

/**
 * Helper para logar respostas de forma segura
 */
export function logResponse(url: string, status: number, data?: any): void {
  if (!isDevelopment) return;
  
  const sanitizedUrl = sanitizeUrl(url);
  logger.debug(`[${status}]`, sanitizedUrl, data ? sanitizeData(data) : '');
}

