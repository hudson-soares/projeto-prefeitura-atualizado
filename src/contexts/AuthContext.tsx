/**
 * Contexto de Autenticação Seguro
 * Gerencia token e dados do contribuinte APENAS em memória
 * NUNCA persiste dados sensíveis em storage
 */

import React, { createContext, useContext, useState, useCallback, ReactNode } from 'react';
import { Taxpayer } from '../types';

interface AuthState {
  token: string | null;
  taxpayer: Taxpayer | null;
  cpfCnpj: string | null;
  ccp: number | null;
}

interface AuthContextType extends AuthState {
  setAuth: (token: string, taxpayer: Taxpayer, cpfCnpj: string) => void;
  clearAuth: () => void;
  isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface AuthProviderProps {
  children: ReactNode;
}

/**
 * Provider de autenticação que mantém dados APENAS em memória
 */
export function AuthProvider({ children }: AuthProviderProps) {
  const [state, setState] = useState<AuthState>({
    token: null,
    taxpayer: null,
    cpfCnpj: null,
    ccp: null,
  });

  /**
   * Define dados de autenticação (em memória apenas)
   */
  const setAuth = useCallback((token: string, taxpayer: Taxpayer, cpfCnpj: string) => {
    setState({
      token,
      taxpayer,
      cpfCnpj,
      ccp: taxpayer.ccp || null,
    });
  }, []);

  /**
   * Limpa todos os dados de autenticação
   */
  const clearAuth = useCallback(() => {
    setState({
      token: null,
      taxpayer: null,
      cpfCnpj: null,
      ccp: null,
    });
  }, []);

  const value: AuthContextType = {
    ...state,
    setAuth,
    clearAuth,
    isAuthenticated: !!state.token && !!state.taxpayer,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

/**
 * Hook para acessar o contexto de autenticação
 * @throws Error se usado fora do AuthProvider
 */
export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth deve ser usado dentro de um AuthProvider');
  }
  return context;
}

