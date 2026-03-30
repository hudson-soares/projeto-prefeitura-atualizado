/**
 * Página orchestrator para consulta de débitos por imóvel
 * Não contém regras de negócio nem chamadas diretas à API
 * Apenas orquestra componentes e hooks
 */

import { useLocation } from 'wouter';
import Header from '../components/Header';
import Footer from '../components/Footer';
import SearchForm from '../components/SearchForm';
import TaxpayerInfo from '../components/TaxpayerInfo';
import ImovelSelectionGrid from '../components/ImovelSelectionGrid';
import InstructionsSection from '../components/InstructionsSection';
import { DebitosTable } from '../modules/debitos/components/DebitosTable';
import { ErrorState } from '../shared/components/ErrorState';
import { LoadingState } from '../shared/components/LoadingState';
import { EmptyState } from '../shared/components/EmptyState';
import { useConsultaDebitosImovel } from '../modules/debitos/hooks/useConsultaDebitosImovel';

export default function ConsultaDebitosImovelPage() {
  const [, setLocation] = useLocation();

  // Hook centraliza toda a lógica de negócio e estado
  const {
    taxpayer,
    imoveis,
    selectedImovel,
    debts,
    token,
    isLoading,
    isLoadingDebts,
    error,
    hasSearched,
    hasSelectedImovel,
    consultarContribuinte,
    consultarDebitos,
    voltarParaSelecaoImovel,
    clearError,
  } = useConsultaDebitosImovel();

  // Handlers apenas delegam para o hook
  const handleSearch = (cpfCnpj: string) => {
    consultarContribuinte({ cpfCnpj });
  };

  const handleSelectImovel = (cci: number) => {
    if (!token) return;
    consultarDebitos({ cci, token });
  };

  return (
    <div className="min-h-screen flex flex-col bg-gray-100">
      <Header />

      <main className="flex-1 pt-[140px] md:pt-[150px] container mx-auto px-4 py-8 max-w-5xl">
        {/* Botão voltar */}
        <div className="mb-6">
          <button
            onClick={() => setLocation('/')}
            className="flex items-center gap-2 text-blue-600 hover:text-blue-800 font-medium transition-colors"
          >
            <svg
              className="w-5 h-5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M10 19l-7-7m0 0l7-7m-7 7h18"
              />
            </svg>
            Voltar para Serviços
          </button>
        </div>

        {/* Formulário de busca */}
        <SearchForm onSearch={handleSearch} isLoading={isLoading} />

        {/* Estado de erro */}
        {error && (
          <ErrorState message={error} onClose={clearError} />
        )}

        {/* Estado de carregamento inicial */}
        {isLoading && (
          <LoadingState message="Carregando dados do contribuinte..." />
        )}

        {/* Informações do contribuinte */}
        {taxpayer && !isLoading && (
          <div className="animate-fade-in-up mb-6">
            <TaxpayerInfo data={taxpayer} />
          </div>
        )}

        {/* Grid de seleção de imóveis */}
        {hasSearched && imoveis.length > 0 && !hasSelectedImovel && (
          <div className="animate-fade-in-up">
            {isLoadingDebts ? (
              <LoadingState message="Carregando débitos..." />
            ) : (
              <ImovelSelectionGrid
                imoveis={imoveis}
                onSelectImovel={handleSelectImovel}
                isLoading={isLoadingDebts}
              />
            )}
          </div>
        )}

        {/* Estado vazio - nenhum imóvel encontrado */}
        {hasSearched && imoveis.length === 0 && !isLoading && (
          <EmptyState
            title="Nenhum imóvel encontrado"
            message="Nenhum imóvel encontrado para o documento informado."
          />
        )}

        {/* Tabela de débitos */}
        {hasSelectedImovel && selectedImovel && taxpayer && token && (
          <div className="animate-fade-in-up">
            <div className="bg-blue-50 px-6 py-4 rounded-lg border border-blue-200 mb-6">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between mb-2">
                <h2 className="text-xl font-bold text-blue-900">
                  Débitos do Imóvel Selecionado
                </h2>
                <button
                  onClick={voltarParaSelecaoImovel}
                  className="inline-flex items-center gap-2 text-sm font-medium text-blue-700 hover:text-blue-900 transition-colors"
                >
                  <svg
                    className="w-4 h-4"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M10 19l-7-7m0 0l7-7m-7 7h18"
                    />
                  </svg>
                  Selecionar outro imóvel
                </button>
              </div>
              <p className="text-sm text-blue-700">
                <strong>Inscrição:</strong>{' '}
                {selectedImovel.inscricao_imovel || '-'} |<strong> CCI:</strong>{' '}
                {selectedImovel.cci}
              </p>
            </div>
            {debts.length === 0 ? (
              <EmptyState
                title="Nenhum débito encontrado"
                message="Não há débitos pendentes para este imóvel."
              />
            ) : (
              <DebitosTable
                debts={debts}
                ccp={taxpayer.ccp}
                token={token}
                taxpayer={taxpayer}
              />
            )}
          </div>
        )}

        {/* Instruções iniciais */}
        {!hasSearched && !isLoading && !error && !taxpayer && (
          <InstructionsSection />
        )}
      </main>

      <Footer />
    </div>
  );
}
