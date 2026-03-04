/**
 * Página orchestrator para espelho de imóvel
 * Não contém regras de negócio nem chamadas diretas à API
 */

import { useLocation } from 'wouter';
import Header from '../components/Header';
import Footer from '../components/Footer';
import SearchForm from '../components/SearchForm';
import TaxpayerInfo from '../components/TaxpayerInfo';
import ImoveisList from '../components/ImoveisList';
import InstructionsSection from '../components/InstructionsSection';
import { ErrorState } from '../shared/components/ErrorState';
import { LoadingState } from '../shared/components/LoadingState';
import { EmptyState } from '../shared/components/EmptyState';
import { useEspelhoImovel } from '../modules/imoveis/hooks/useEspelhoImovel';

export default function EspelhoImovelPage() {
  const [, setLocation] = useLocation();

  // Hook centraliza toda a lógica de negócio e estado
  const {
    taxpayer,
    imoveis,
    token,
    isLoading,
    error,
    hasSearched,
    consultarContribuinte,
    gerarEspelhoImovel,
    clearError,
  } = useEspelhoImovel();

  // Handler apenas delega para o hook
  const handleSearch = (cpfCnpj: string) => {
    consultarContribuinte({ cpfCnpj });
  };

  return (
    <div className="min-h-screen flex flex-col bg-gray-100">
      <Header />

      <main className="flex-1 pt-[140px] md:pt-[150px] container mx-auto px-4 py-8 max-w-5xl">
        {/* Botão voltar */}
        <div className="mb-6">
          <button
            onClick={() => setLocation('/')}
            className="flex items-center gap-2 text-purple-600 hover:text-purple-800 font-medium transition-colors"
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
        {error && <ErrorState message={error} onClose={clearError} />}

        {/* Estado de carregamento */}
        {isLoading && (
          <LoadingState message="Carregando dados do contribuinte..." />
        )}

        {/* Informações do contribuinte */}
        {taxpayer && !isLoading && (
          <div className="animate-fade-in-up">
            <TaxpayerInfo data={taxpayer} />
          </div>
        )}

        {/* Lista de imóveis */}
        {hasSearched && taxpayer && (
          <div className="animate-fade-in-up">
            {imoveis.length === 0 ? (
              <EmptyState
                title="Nenhum imóvel encontrado"
                message="Nenhum imóvel encontrado para o documento informado."
              />
            ) : (
              <ImoveisList
                imoveis={imoveis}
                token={token}
                onGerarEspelho={gerarEspelhoImovel}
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
