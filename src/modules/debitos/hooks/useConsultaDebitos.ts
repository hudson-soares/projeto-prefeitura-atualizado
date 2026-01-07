import { useState, useCallback } from 'react';
import { debitosService } from '../services/debitos.service';
import { Taxpayer, Debt } from '../../../types';
import { useAuth } from '../../../hooks/useAuth';

/**
 * Hook para consulta de débitos por CCP
 * Usado na ResultsPage e LandingPage
 * 
 * SEGURANÇA: Não usa sessionStorage. Dados gerenciados via AuthContext (memória apenas)
 */
export function useConsultaDebitos() {
  const { token, taxpayer, ccp, setAuth, clearAuth } = useAuth();
  
  const [state, setState] = useState<{
    debts: Debt[];
    isLoading: boolean;
    error: string | null;
  }>({
    debts: [],
    isLoading: false,
    error: null,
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
      debts: [],
      isLoading: false,
      error: null,
    });
    clearAuth();
  }, [clearAuth]);

  /**
   * Consulta débitos por CCP
   */
  const consultarDebitos = useCallback(
    async (ccpParam?: number, tokenParam?: string) => {
      const currentCCP = ccpParam || ccp;
      const currentToken = tokenParam || token;
      
      if (!currentToken || !currentCCP || currentCCP <= 0) {
        setState(prev => ({
          ...prev,
          error: 'Token ou CCP inválido.',
        }));
        return;
      }

      setState(prev => ({
        ...prev,
        isLoading: true,
        error: null,
      }));

      try {
        // Tenta usar o token fornecido
        let authToken = currentToken;
        try {
          const debtsData = await debitosService.consultarDebitosPorCCP(
            currentCCP,
            authToken
          );

          setState(prev => ({
            ...prev,
            debts: debtsData,
            isLoading: false,
          }));
        } catch (err: any) {
          // Se falhar, pode ser token expirado, tentar gerar novo
          authToken = await debitosService.gerarToken();

          const debtsData = await debitosService.consultarDebitosPorCCP(
            currentCCP,
            authToken
          );

          // Atualizar token no contexto (em memória)
          if (taxpayer) {
            setAuth(authToken, taxpayer, taxpayer.cpfCnpj);
          }

          setState(prev => ({
            ...prev,
            debts: debtsData,
            isLoading: false,
          }));
        }
      } catch (err: any) {
        const errorMessage =
          err?.message || 'Erro ao buscar débitos. Por favor, tente novamente.';
        setState(prev => ({
          ...prev,
          error: errorMessage,
          isLoading: false,
        }));
      }
    },
    [token, ccp, taxpayer, setAuth]
  );

  /**
   * Consulta contribuinte e salva no AuthContext (memória apenas)
   */
  const consultarContribuinte = useCallback(
    async (cpfCnpj: string) => {
      setState(prev => ({
        ...prev,
        isLoading: true,
        error: null,
      }));

      try {
        const result = await debitosService.consultarContribuinte({
          cpfCnpj,
        });

        // Salvar APENAS em memória (AuthContext) - NUNCA em storage
        setAuth(result.token, result.taxpayer, cpfCnpj);

        setState(prev => ({
          ...prev,
          isLoading: false,
        }));

        return result;
      } catch (err: any) {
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
        throw err;
      }
    },
    [setAuth]
  );

  return {
    // Estado do contexto (token, taxpayer, ccp)
    token,
    taxpayer,
    ccp,
    
    // Estado local (debts, loading, error)
    debts: state.debts,
    isLoading: state.isLoading,
    error: state.error,

    // Ações
    consultarDebitos,
    consultarContribuinte,
    clearError,
    reset,
  };
}
