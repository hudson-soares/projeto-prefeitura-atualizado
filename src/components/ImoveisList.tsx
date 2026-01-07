import React from 'react';
import { DadosImovel } from '../types';
import ImovelInfo from './ImovelInfo';

interface ImoveisListProps {
  imoveis: DadosImovel[];
  token?: string | null;
  onGerarEspelho?: (cci: number) => Promise<void>;
  taxpayer?: any;
}

const ImoveisList: React.FC<ImoveisListProps> = ({
  imoveis,
  token,
  onGerarEspelho,
  taxpayer,
}) => {
  if (imoveis.length === 0) {
    return (
      <div className="bg-white p-8 rounded-lg shadow-md text-center">
        <div className="mx-auto h-12 w-12 text-purple-400 mb-3">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"
            />
          </svg>
        </div>
        <h3 className="text-lg font-medium text-gray-900">
          Nenhum imóvel encontrado
        </h3>
        <p className="text-gray-500 mt-1">
          Não foram localizados imóveis para o contribuinte consultado.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-purple-50 px-6 py-4 rounded-lg border border-purple-200">
        <h2 className="text-xl font-bold text-purple-900">
          Imóveis Encontrados
        </h2>
        <p className="text-sm text-purple-700 mt-1">
          {imoveis.length}{' '}
          {imoveis.length === 1 ? 'imóvel encontrado' : 'imóveis encontrados'}
        </p>
      </div>

      {imoveis.map((imovel, index) => (
        <div key={imovel.codigoImovel || index} className="animate-fade-in-up">
          <ImovelInfo
            data={imovel}
            token={token}
            onGerarEspelho={onGerarEspelho}
            taxpayer={taxpayer}
          />
        </div>
      ))}
    </div>
  );
};

export default ImoveisList;
