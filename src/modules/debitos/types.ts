/**
 * Tipos de domínio para o módulo de débitos
 * Separação entre DTOs da API e tipos de domínio
 */

import { Debt, Taxpayer, Imovel } from '../../types';

/**
 * DTOs da API (mantém compatibilidade com tipos existentes)
 */
export type { Debt, Taxpayer, Imovel };

/**
 * Estado da consulta de débitos
 */
export interface ConsultaDebitosState {
  taxpayer: Taxpayer | null;
  imoveis: Imovel[];
  selectedImovel: Imovel | null;
  debts: Debt[];
  token: string | null;
  isLoading: boolean;
  isLoadingDebts: boolean;
  error: string | null;
  hasSearched: boolean;
  hasSelectedImovel: boolean;
}

/**
 * Parâmetros para consulta de contribuinte
 */
export interface ConsultaContribuinteParams {
  cpfCnpj: string;
}

/**
 * Parâmetros para consulta de débitos por CCI
 */
export interface ConsultaDebitosParams {
  cci: number;
  token: string;
}

/**
 * Resultado da consulta de contribuinte
 */
export interface ConsultaContribuinteResult {
  taxpayer: Taxpayer;
  imoveis: Imovel[];
  token: string;
}

/**
 * Resultado da consulta de débitos
 */
export interface ConsultaDebitosResult {
  debts: Debt[];
  imovel: Imovel;
}

