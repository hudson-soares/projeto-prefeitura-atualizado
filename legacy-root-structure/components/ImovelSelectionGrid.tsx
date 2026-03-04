import React from 'react';
import { Imovel } from '../types';

interface ImovelSelectionGridProps {
  imoveis: Imovel[];
  onSelectImovel: (cci: number) => void;
  isLoading?: boolean;
}

const ImovelSelectionGrid: React.FC<ImovelSelectionGridProps> = ({ imoveis, onSelectImovel, isLoading }) => {
  if (isLoading) {
    return (
      <div className="bg-white p-8 rounded-lg shadow-md text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
        <p className="text-gray-600">Carregando imóveis...</p>
      </div>
    );
  }

  if (imoveis.length === 0) {
    return (
      <div className="bg-white p-8 rounded-lg shadow-md text-center">
        <div className="mx-auto h-12 w-12 text-gray-400 mb-3">
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
          </svg>
        </div>
        <h3 className="text-lg font-medium text-gray-900">Nenhum imóvel encontrado</h3>
        <p className="text-gray-500 mt-1">Nenhum imóvel encontrado para o documento informado.</p>
      </div>
    );
  }

  const formatAddress = (imovel: Imovel): string => {
    const parts: string[] = [];
    if (imovel.dsLograImovel) parts.push(imovel.dsLograImovel);
    if (imovel.numeroImovel) parts.push(`nº ${imovel.numeroImovel}`);
    if (imovel.complementoImovel) parts.push(imovel.complementoImovel);
    if (imovel.dsBairroImovel) parts.push(imovel.dsBairroImovel);
    if (imovel.quadraImovel) parts.push(`Quadra ${imovel.quadraImovel}`);
    if (imovel.loteImovel) parts.push(`Lote ${imovel.loteImovel}`);
    if (imovel.apartamentoImovel) parts.push(`Apt ${imovel.apartamentoImovel}`);
    if (imovel.blocoImovel) parts.push(`Bloco ${imovel.blocoImovel}`);
    return parts.filter(Boolean).join(', ') || imovel.endereco || '-';
  };

  return (
    <div className="bg-white rounded-lg shadow-md overflow-hidden">
      <div className="bg-blue-50 px-6 py-4 border-b border-blue-200">
        <h2 className="text-xl font-bold text-blue-900">
          Selecione um Imóvel
        </h2>
        <p className="text-sm text-blue-700 mt-1">
          {imoveis.length} {imoveis.length === 1 ? 'imóvel encontrado' : 'imóveis encontrados'}
        </p>
      </div>

      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Inscrição Imobiliária
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Endereço
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Proprietário
              </th>
              <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                Ação
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {imoveis.map((imovel, index) => (
              <tr key={imovel.cci || index} className="hover:bg-gray-50 transition-colors">
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="text-sm font-medium text-gray-900">
                    {imovel.inscricao_imovel || '-'}
                  </div>
                </td>
                <td className="px-6 py-4">
                  <div className="text-sm text-gray-900">
                    {formatAddress(imovel)}
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="text-sm text-gray-900">
                    {imovel.proprietario || '-'}
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-center">
                  <button
                    onClick={() => onSelectImovel(imovel.cci)}
                    className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors"
                  >
                    Consultar Débitos
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default ImovelSelectionGrid;

