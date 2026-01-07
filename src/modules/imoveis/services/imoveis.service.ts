import { apiClient } from '../../../shared/services/api-client';
import { ENDPOINTS } from '../../../lib/constants';
import { DadosImovel, Imovel } from '../../../types';
import { logger } from '../../../shared/utils/logger';

/**
 * Service para operações relacionadas a imóveis
 * Centraliza todas as chamadas de API do domínio de imóveis
 */
export class ImoveisService {
  /**
   * Consulta detalhes de um imóvel por CCI
   */
  async consultarImovel(cci: number, token: string): Promise<DadosImovel | null> {
    if (cci <= 0) {
      logger.warn('CCI inválido:', cci);
      return null;
    }

    const url = `${ENDPOINTS.CONSULTA_IMOBILIARIA}?codigoImovel=${cci}`;

    try {
      const data = await apiClient.get<any | any[]>(url, token);

      // A API pode retornar um array ou objeto direto
      let rawData: any = null;

      if (Array.isArray(data)) {
        if (data.length > 0) {
          rawData = data[0];
        } else {
          return null;
        }
      } else if (data && typeof data === 'object') {
        rawData = data;
      } else {
        return null;
      }

      // Mapear os campos da API para a interface DadosImovel
      const endereco = rawData.endereco || {};

      const dadosImovel: DadosImovel = {
        codigoImovel: rawData.codigoImovel,
        endereco: endereco,
        nomeLogra:
          endereco.nomeLogra ||
          rawData.nomeLogra ||
          rawData.dsLograImovel ||
          rawData.nomeLogradouro ||
          rawData.logradouro,
        nomeBairro:
          endereco.nomeBairro ||
          rawData.nomeBairro ||
          rawData.dsBairroImovel ||
          rawData.bairro,
        quadra: endereco.quadra || rawData.quadra || rawData.quadraImovel,
        lote: endereco.lote || rawData.lote || rawData.loteImovel,
        apto:
          endereco.apto ||
          rawData.apto ||
          rawData.apartamentoImovel ||
          rawData.apartamento,
        ...rawData,
      };

      return dadosImovel;
    } catch (error) {
      logger.errorSafe(error, 'consultarImovel');
      return null;
    }
  }

  /**
   * Converte Imovel[] para DadosImovel[]
   */
  converterImoveisParaDadosImovel(imoveis: Imovel[]): DadosImovel[] {
    return imoveis.map(imovel => ({
      codigoImovel: imovel.cci,
      inscricaoImovel: imovel.inscricao_imovel,
      nomeLogra: imovel.dsLograImovel,
      nomeBairro: imovel.dsBairroImovel,
      quadra: imovel.quadraImovel,
      lote: imovel.loteImovel,
      apto: imovel.apartamentoImovel,
      numero: imovel.numeroImovel,
      endereco: imovel.endereco,
      estado: imovel.estadoImovel,
      ...imovel,
    }));
  }
}

// Exporta instância singleton
export const imoveisService = new ImoveisService();

