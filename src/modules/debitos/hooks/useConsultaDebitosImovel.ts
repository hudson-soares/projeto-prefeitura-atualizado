import { useState, useCallback } from 'react';
import { debitosService } from '../services/debitos.service';
import { logger } from '../../../shared/utils/logger';
import {
  ConsultaDebitosState,
  ConsultaContribuinteParams,
  ConsultaDebitosParams,
  Taxpayer,
  Imovel,
  Debt,
} from '../types';

/**
 * Hook para gerenciar o estado e lógica de negócio da consulta de débitos por imóvel
 * 
 * Preparado para migração futura para TanStack Query:
 * - Estado centralizado
 * - Funções assíncronas separadas
 * - Tratamento de erros padronizado
 */
export function useConsultaDebitosImovel() {
  const [state, setState] = useState<ConsultaDebitosState>({
    taxpayer: null,
    imoveis: [],
    selectedImovel: null,
    debts: [],
    token: null,
    isLoading: false,
    isLoadingDebts: false,
    error: null,
    hasSearched: false,
    hasSelectedImovel: false,
  });

  /**
   * Limpa o estado de erro
   */
  const clearError = useCallback(() => {
    setState(prev => ({ ...prev, error: null }));
  }, []);

  /**
   * Reseta o estado para valores iniciais
   */
  const reset = useCallback(() => {
    setState({
      taxpayer: null,
      imoveis: [],
      selectedImovel: null,
      debts: [],
      token: null,
      isLoading: false,
      isLoadingDebts: false,
      error: null,
      hasSearched: false,
      hasSelectedImovel: false,
    });
  }, []);

  /**
   * Consulta contribuinte por CPF/CNPJ
   */
  const consultarContribuinte = useCallback(
    async (params: ConsultaContribuinteParams) => {
      setState(prev => ({
        ...prev,
        isLoading: true,
        error: null,
        taxpayer: null,
        imoveis: [],
        selectedImovel: null,
        debts: [],
        hasSearched: false,
        hasSelectedImovel: false,
      }));

      try {
        const result = await debitosService.consultarContribuinte(params);

        setState(prev => ({
          ...prev,
          taxpayer: result.taxpayer,
          imoveis: result.imoveis,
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

        // Tratamento específico para erros de rede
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
   * Consulta débitos de um imóvel por CCI
   */
  const consultarDebitos = useCallback(
    async (params: ConsultaDebitosParams) => {
      if (!params.token || !params.cci) {
        setState(prev => ({
          ...prev,
          error: 'Token ou CCI inválido.',
        }));
        return;
      }

      setState(prev => ({
        ...prev,
        isLoadingDebts: true,
        error: null,
        debts: [],
        hasSelectedImovel: false,
      }));

      try {
        const imovel = state.imoveis.find(im => im.cci === params.cci);
        if (!imovel) {
          throw new Error('Imóvel não encontrado na lista.');
        }

        const result = await debitosService.consultarDebitos(
          params,
          state.imoveis
        );

        setState(prev => ({
          ...prev,
          selectedImovel: result.imovel,
          debts: result.debts,
          hasSelectedImovel: true,
          isLoadingDebts: false,
        }));
      } catch (err: any) {
        logger.errorSafe(err, 'consultarDebitos');
        
        let errorMessage = 'Ocorreu um erro ao consultar os débitos do imóvel.';
        if (err instanceof Error) {
          errorMessage = err.message;
        }

        setState(prev => ({
          ...prev,
          error: errorMessage,
          isLoadingDebts: false,
        }));
      }
    },
    [state.imoveis]
  );

  /**
   * Volta para a etapa de seleção de imóvel
   * mantendo contribuinte, token e lista de imóveis já consultados
   */
  const voltarParaSelecaoImovel = useCallback(() => {
    setState(prev => ({
      ...prev,
      selectedImovel: null,
      debts: [],
      hasSelectedImovel: false,
      isLoadingDebts: false,
      error: null,
    }));
  }, []);

  return {
    // Estado
    taxpayer: state.taxpayer,
    imoveis: state.imoveis,
    selectedImovel: state.selectedImovel,
    debts: state.debts,
    token: state.token,
    isLoading: state.isLoading,
    isLoadingDebts: state.isLoadingDebts,
    error: state.error,
    hasSearched: state.hasSearched,
    hasSelectedImovel: state.hasSelectedImovel,

    // Ações
    consultarContribuinte,
    consultarDebitos,
    voltarParaSelecaoImovel,
    clearError,
    reset,
  };
}

