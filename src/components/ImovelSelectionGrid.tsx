import React, { useState, useMemo } from 'react';
import { Imovel } from '../types';

interface ImovelSelectionGridProps {
  imoveis: Imovel[];
  onSelectImovel: (cci: number) => void;
  isLoading?: boolean;
}

const ImovelSelectionGrid: React.FC<ImovelSelectionGridProps> = ({
  imoveis,
  onSelectImovel,
  isLoading,
}) => {
  const [filtros, setFiltros] = useState({
    bairro: '',
    quadra: '',
    lote: '',
    rua: '',
    apartamento: '',
  });

  // Filtrar imóveis baseado nos filtros
  const imoveisFiltrados = useMemo(() => {
    return imoveis.filter((imovel) => {
      // Filtro por Bairro
      if (filtros.bairro) {
        const bairro = (imovel.dsBairroImovel || '').toLowerCase();
        if (!bairro.includes(filtros.bairro.toLowerCase())) {
          return false;
        }
      }

      // Filtro por Quadra
      if (filtros.quadra) {
        const quadra = (imovel.quadraImovel || '').toString().toLowerCase();
        if (!quadra.includes(filtros.quadra.toLowerCase())) {
          return false;
        }
      }

      // Filtro por Lote
      if (filtros.lote) {
        const lote = (imovel.loteImovel || '').toString().toLowerCase();
        if (!lote.includes(filtros.lote.toLowerCase())) {
          return false;
        }
      }

      // Filtro por Rua/Logradouro
      if (filtros.rua) {
        const rua = (imovel.dsLograImovel || '').toLowerCase();
        if (!rua.includes(filtros.rua.toLowerCase())) {
          return false;
        }
      }

      // Filtro por Apartamento
      if (filtros.apartamento) {
        const apto = (imovel.apartamentoImovel || '').toString().toLowerCase();
        if (!apto.includes(filtros.apartamento.toLowerCase())) {
          return false;
        }
      }

      return true;
    });
  }, [imoveis, filtros]);

  const handleFiltroChange = (campo: keyof typeof filtros, valor: string) => {
    setFiltros((prev) => ({
      ...prev,
      [campo]: valor,
    }));
  };

  const limparFiltros = () => {
    setFiltros({
      bairro: '',
      quadra: '',
      lote: '',
      rua: '',
      apartamento: '',
    });
  };

  const temFiltrosAtivos = Object.values(filtros).some((valor) => valor !== '');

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
          Nenhum imóvel encontrado para o documento informado.
        </p>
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
        <h2 className="text-xl font-bold text-blue-900">Selecione um Imóvel</h2>
        <p className="text-sm text-blue-700 mt-1">
          {imoveisFiltrados.length} de {imoveis.length}{' '}
          {imoveis.length === 1 ? 'imóvel encontrado' : 'imóveis encontrados'}
          {temFiltrosAtivos && (
            <span className="ml-2 text-blue-600 font-semibold">
              (filtrado)
            </span>
          )}
        </p>
      </div>

      {/* Seção de Filtros */}
      <div className="bg-gray-50 px-6 py-4 border-b border-gray-200">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-semibold text-gray-700">
            Filtrar Imóveis
          </h3>
          {temFiltrosAtivos && (
            <button
              onClick={limparFiltros}
              className="text-xs text-blue-600 hover:text-blue-800 font-medium transition-colors"
            >
              Limpar filtros
            </button>
          )}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          {/* Filtro por Rua */}
          <div>
            <label
              htmlFor="filtro-rua"
              className="block text-xs font-medium text-gray-700 mb-1"
            >
              Rua/Logradouro
            </label>
            <input
              id="filtro-rua"
              type="text"
              value={filtros.rua}
              onChange={(e) => handleFiltroChange('rua', e.target.value)}
              placeholder="Digite a rua..."
              className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          {/* Filtro por Bairro */}
          <div>
            <label
              htmlFor="filtro-bairro"
              className="block text-xs font-medium text-gray-700 mb-1"
            >
              Bairro
            </label>
            <input
              id="filtro-bairro"
              type="text"
              value={filtros.bairro}
              onChange={(e) => handleFiltroChange('bairro', e.target.value)}
              placeholder="Digite o bairro..."
              className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          {/* Filtro por Quadra */}
          <div>
            <label
              htmlFor="filtro-quadra"
              className="block text-xs font-medium text-gray-700 mb-1"
            >
              Quadra
            </label>
            <input
              id="filtro-quadra"
              type="text"
              value={filtros.quadra}
              onChange={(e) => handleFiltroChange('quadra', e.target.value)}
              placeholder="Digite a quadra..."
              className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          {/* Filtro por Lote */}
          <div>
            <label
              htmlFor="filtro-lote"
              className="block text-xs font-medium text-gray-700 mb-1"
            >
              Lote
            </label>
            <input
              id="filtro-lote"
              type="text"
              value={filtros.lote}
              onChange={(e) => handleFiltroChange('lote', e.target.value)}
              placeholder="Digite o lote..."
              className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          {/* Filtro por Apartamento */}
          <div>
            <label
              htmlFor="filtro-apartamento"
              className="block text-xs font-medium text-gray-700 mb-1"
            >
              Apartamento
            </label>
            <input
              id="filtro-apartamento"
              type="text"
              value={filtros.apartamento}
              onChange={(e) =>
                handleFiltroChange('apartamento', e.target.value)
              }
              placeholder="Digite o apto..."
              className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
        </div>
      </div>

      <div className="p-6">
        {imoveisFiltrados.length === 0 ? (
          <div className="text-center py-8">
            <svg
              className="mx-auto h-12 w-12 text-gray-400 mb-3"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
              />
            </svg>
            <h3 className="text-lg font-medium text-gray-900 mb-1">
              Nenhum imóvel encontrado
            </h3>
            <p className="text-gray-500 text-sm">
              Nenhum imóvel corresponde aos filtros aplicados.
            </p>
            {temFiltrosAtivos && (
              <button
                onClick={limparFiltros}
                className="mt-4 text-blue-600 hover:text-blue-800 text-sm font-medium"
              >
                Limpar filtros
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4">
            {imoveisFiltrados.map((imovel, index) => (
            <div
              key={imovel.cci || index}
              className="bg-white border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow relative"
            >
              {/* Botão Ver Débitos no canto superior direito */}
              <button
                onClick={() => onSelectImovel(imovel.cci)}
                className="absolute top-4 right-4 inline-flex items-center px-3 py-1.5 text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors"
              >
                Ver Débitos
              </button>

              {/* CCI */}
              <div className="flex items-center gap-2 mb-3 pr-20">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-5 w-5 text-blue-600"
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
                <span className="text-base font-bold text-gray-900">
                  CCI: {imovel.cci || '-'}
                </span>
              </div>

              {/* Endereço */}
              <div className="flex items-start gap-2">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-5 w-5 text-blue-600 flex-shrink-0 mt-0.5"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
                  />
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
                  />
                </svg>
                <span className="text-sm text-gray-700">
                  {formatAddress(imovel)}
                </span>
              </div>
            </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default ImovelSelectionGrid;
