import { apiClient } from '../../../shared/services/api-client';
import { ENDPOINTS } from '../../../lib/constants';
import { logger } from '../../../shared/utils/logger';
import {
  Taxpayer,
  Debt,
  Imovel,
  ConsultaContribuinteParams,
  ConsultaDebitosParams,
  ConsultaContribuinteResult,
  ConsultaDebitosResult,
} from '../types';

/**
 * Remove caracteres não numéricos de uma string
 */
const cleanCpfCnpj = (value: string): string => {
  return value.replace(/\D/g, '');
};

/**
 * Service para operações relacionadas a débitos
 * Centraliza todas as chamadas de API do domínio de débitos
 */
export class DebitosService {
  /**
   * Gera token de autenticação
   */
  async gerarToken(): Promise<string> {
    return apiClient.getAuthToken();
  }

  /**
   * Consulta dados do contribuinte por CPF/CNPJ
   */
  async consultarContribuinte(
    params: ConsultaContribuinteParams
  ): Promise<ConsultaContribuinteResult> {
    const cleanDoc = cleanCpfCnpj(params.cpfCnpj);

    // Primeiro, gera o token
    const token = await this.gerarToken();

    // Consulta o contribuinte
    const url = `${ENDPOINTS.CONSULTA_CONTRIBUINTE}?cpfCnpj=${cleanDoc}`;
    const data = await apiClient.get<Taxpayer | Taxpayer[]>(url, token);

    // A API pode retornar um array ou objeto direto
    let taxpayer: Taxpayer;
    if (Array.isArray(data)) {
      if (data.length === 0) {
        throw new Error(
          'Contribuinte não encontrado para o documento informado.'
        );
      }
      taxpayer = data[0];
    } else {
      taxpayer = data;
    }

    // Valida se o contribuinte tem CCP
    if (!taxpayer || !taxpayer.ccp) {
      throw new Error('Contribuinte não encontrado ou sem CCP associado.');
    }

    // Valida se tem imóveis
    if (!taxpayer.imoveis || taxpayer.imoveis.length === 0) {
      throw new Error('Nenhum imóvel encontrado para o documento informado.');
    }

    return {
      taxpayer,
      imoveis: taxpayer.imoveis,
      token,
    };
  }

  /**
   * Consulta débitos de um imóvel por CCI
   */
  async consultarDebitosPorCCI(
    params: ConsultaDebitosParams
  ): Promise<Debt[]> {
    const { cci, token } = params;
    const url = `${ENDPOINTS.CONSULTA_DUAMS}?ccp=0&cci=${cci}&inscricao=0&somenteDivida=true`;

    const data = await apiClient.get<Debt[] | { duams: Debt[] }>(url, token);

    // A API pode retornar um array ou objeto com propriedade duams
    if (Array.isArray(data)) {
      return data;
    } else if (data && 'duams' in data && Array.isArray(data.duams)) {
      return data.duams;
    }

    // Fallback se estrutura diferente
    return [];
  }

  /**
   * Consulta débitos por CCP
   */
  async consultarDebitosPorCCP(
    ccp: number,
    token: string
  ): Promise<Debt[]> {
    const url = `${ENDPOINTS.CONSULTA_DUAMS}?ccp=${ccp}&cci=0&inscricao=0&somenteDivida=true`;

    const data = await apiClient.get<Debt[] | { duams: Debt[] } | { debts: Debt[] } | { debitos: Debt[] }>(url, token);

    // A API pode retornar diferentes estruturas
    if (Array.isArray(data)) {
      return data;
    } else if (data && 'duams' in data && Array.isArray(data.duams)) {
      return data.duams;
    } else if (data && 'debts' in data && Array.isArray(data.debts)) {
      return data.debts;
    } else if (data && 'debitos' in data && Array.isArray(data.debitos)) {
      return data.debitos;
    }

    return [];
  }

  /**
   * Consulta débitos e retorna resultado completo
   */
  async consultarDebitos(
    params: ConsultaDebitosParams,
    imoveis: Imovel[]
  ): Promise<ConsultaDebitosResult> {
    const { cci } = params;

    // Encontra o imóvel selecionado
    const imovel = imoveis.find(im => im.cci === cci);
    if (!imovel) {
      throw new Error('Imóvel não encontrado.');
    }

    // Consulta os débitos
    const debts = await this.consultarDebitosPorCCI(params);

    return {
      debts,
      imovel,
    };
  }

  /**
   * Imprime DUAM como PDF
   */
  async imprimirDuam(
    duam: number,
    ccp: number,
    parcela: number,
    token: string,
    isTodasParcela: boolean = false
  ): Promise<void> {
    const url = `${ENDPOINTS.IMPRIMIR_DUAM}?duam=${duam}&parcelas=${parcela}&ccp=${ccp}&isTodasParcela=${isTodasParcela}`;

    const blob = await apiClient.getBlob(url, token);

    // Cria URL para o blob
    const blobUrl = window.URL.createObjectURL(blob);

    // Abre PDF em nova aba
    const newWindow = window.open(blobUrl, '_blank');

    if (newWindow) {
      // Limpa a URL do blob após um tempo para liberar memória
      setTimeout(() => {
        window.URL.revokeObjectURL(blobUrl);
      }, 1000);
    } else {
      // Se o popup foi bloqueado, faz download como fallback
      logger.warn('Popup bloqueado, fazendo download do PDF');
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = `DUAM_${duam}_${parcela > 0 ? `Parcela_${parcela}` : 'Todas'}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(blobUrl);
    }
  }
}

// Exporta instância singleton
export const debitosService = new DebitosService();
