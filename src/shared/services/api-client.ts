import { API_CREDENTIALS, ENDPOINTS } from '../../lib/constants';
import { logger } from '../utils/logger';

/**
 * Cliente base para requisições HTTP
 * Centraliza configurações comuns e tratamento de erros
 */
class ApiClient {
  private baseUrl: string;
  private defaultHeaders: HeadersInit;

  constructor() {
    this.baseUrl = '';
    this.defaultHeaders = {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    };
  }

  /**
   * Gera token de autenticação
   */
  async getAuthToken(): Promise<string> {
    try {
      const response = await fetch(ENDPOINTS.AUTH, {
        method: 'POST',
        headers: this.defaultHeaders,
        body: JSON.stringify(API_CREDENTIALS),
      });

      if (!response.ok) {
        throw new Error(
          `Falha na autenticação: ${response.status} ${response.statusText}`
        );
      }

      const text = await response.text();

      // Tenta fazer parse como JSON primeiro
      try {
        const json = JSON.parse(text);
        return json.token || json.accessToken || text;
      } catch {
        // Se não for JSON, retorna o texto direto
        return text;
      }
    } catch (error: any) {
      logger.errorSafe(error, 'getAuthToken');
      throw new Error(
        error.message || 'Erro de conexão na etapa de autenticação.'
      );
    }
  }

  /**
   * Faz requisição GET autenticada
   */
  async get<T>(url: string, token: string): Promise<T> {
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        ...this.defaultHeaders,
        Authorization: `Bearer ${token}`,
      },
    });

    if (!response.ok) {
      if (response.status === 404) {
        throw new Error('Recurso não encontrado.');
      }
      throw new Error(
        `Erro na requisição: ${response.status} ${response.statusText}`
      );
    }

    return response.json();
  }

  /**
   * Faz requisição POST autenticada
   */
  async post<T>(url: string, token: string, body?: any): Promise<T> {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        ...this.defaultHeaders,
        Authorization: `Bearer ${token}`,
      },
      body: body ? JSON.stringify(body) : undefined,
    });

    if (!response.ok) {
      throw new Error(
        `Erro na requisição: ${response.status} ${response.statusText}`
      );
    }

    return response.json();
  }

  /**
   * Faz requisição para obter blob (ex: PDF)
   */
  async getBlob(url: string, token: string): Promise<Blob> {
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        Accept: 'application/pdf',
        Authorization: `Bearer ${token}`,
      },
    });

    if (!response.ok) {
      throw new Error(
        `Erro ao obter arquivo: ${response.status} ${response.statusText}`
      );
    }

    return response.blob();
  }
}

// Exporta instância singleton
export const apiClient = new ApiClient();

