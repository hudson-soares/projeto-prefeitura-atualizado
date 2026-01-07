import { useState, useCallback } from 'react';
import { debitosService } from '../../debitos/services/debitos.service';
import { imoveisService } from '../services/imoveis.service';
import { logger } from '../../../shared/utils/logger';
import { Taxpayer, DadosImovel } from '../../../types';
import { ConsultaContribuinteParams } from '../../debitos/types';

/**
 * Hook para gerenciar o estado e lógica de negócio do espelho de imóvel
 */
export function useEspelhoImovel() {
  const [state, setState] = useState<{
    taxpayer: Taxpayer | null;
    imoveis: DadosImovel[];
    token: string | null;
    isLoading: boolean;
    error: string | null;
    hasSearched: boolean;
  }>({
    taxpayer: null,
    imoveis: [],
    token: null,
    isLoading: false,
    error: null,
    hasSearched: false,
  });

  /**
   * Limpa o estado de erro
   */
  const clearError = useCallback(() => {
    setState(prev => ({ ...prev, error: null }));
  }, []);

  /**
   * Reseta o estado
   */
  const reset = useCallback(() => {
    setState({
      taxpayer: null,
      imoveis: [],
      token: null,
      isLoading: false,
      error: null,
      hasSearched: false,
    });
  }, []);

  /**
   * Consulta contribuinte e seus imóveis
   */
  const consultarContribuinte = useCallback(
    async (params: ConsultaContribuinteParams) => {
      setState(prev => ({
        ...prev,
        isLoading: true,
        error: null,
        taxpayer: null,
        imoveis: [],
        hasSearched: false,
      }));

      try {
        const result = await debitosService.consultarContribuinte(params);

        // Converter imóveis para DadosImovel[]
        const imoveisConvertidos = imoveisService.converterImoveisParaDadosImovel(
          result.imoveis
        );

        setState(prev => ({
          ...prev,
          taxpayer: result.taxpayer,
          imoveis: imoveisConvertidos,
          token: result.token,
          hasSearched: true,
          isLoading: false,
        }));
      } catch (err: any) {
        logger.errorSafe(err, 'consultarContribuinte');

        let errorMessage = 'Ocorreu um erro inesperado.';
        if (err instanceof Error) {
          errorMessage = err.message;
        }

        if (
          errorMessage === 'Failed to fetch' ||
          errorMessage.toLowerCase().includes('network error')
        ) {
          errorMessage =
            'Erro de conexão. Verifique se a API permite acesso direto (CORS) ou use um proxy.';
        }

        setState(prev => ({
          ...prev,
          error: errorMessage,
          isLoading: false,
        }));
      }
    },
    []
  );

  /**
   * Gera espelho detalhado de um imóvel
   */
  const gerarEspelhoImovel = useCallback(
    async (cci: number) => {
      if (!state.token || !cci) {
        return;
      }

      try {
        const dadosDetalhados = await imoveisService.consultarImovel(
          cci,
          state.token
        );

        if (dadosDetalhados) {
          setState(prev => ({
            ...prev,
            imoveis: prev.imoveis.map(imovel => {
              if (imovel.codigoImovel === cci) {
                return dadosDetalhados;
              }
              return imovel;
            }),
          }));
        }
      } catch (error) {
        logger.errorSafe(error, 'gerarEspelhoImovel');
        throw error;
      }
    },
    [state.token]
  );

  return {
    // Estado
    taxpayer: state.taxpayer,
    imoveis: state.imoveis,
    token: state.token,
    isLoading: state.isLoading,
    error: state.error,
    hasSearched: state.hasSearched,

    // Ações
    consultarContribuinte,
    gerarEspelhoImovel,
    clearError,
    reset,
  };
}

