/**
 * Componente presentational para exibição de débitos
 * Recebe props e callbacks, não faz chamadas diretas à API
 */

import React from 'react';
import DebtTable from '../../../components/DebtTable';
import { Debt, Taxpayer } from '../types';

export interface DebitosTableProps {
  debts: Debt[];
  ccp: number;
  token: string;
  taxpayer?: Taxpayer | null;
}

/**
 * Componente wrapper que mantém compatibilidade com DebtTable existente
 * Em uma refatoração futura, este componente pode ser reescrito para ser totalmente presentational
 * 
 * Para consulta de débitos de imóvel, usa o link específico: debito-imovel
 */
export const DebitosTable: React.FC<DebitosTableProps> = ({
  debts,
  ccp,
  token,
  taxpayer,
}) => {
  // URL específica para consulta de débitos de imóvel
  const cndUrlImovel =
    'https://araguaina.prodataweb.inf.br/sig/app.html#/servicosonline/debito-imovel';

  return (
    <DebtTable
      debts={debts}
      ccp={ccp}
      token={token}
      taxpayer={taxpayer}
      cndUrl={cndUrlImovel}
    />
  );
};

export default DebitosTable;

