/**
 * Página orchestrator para consulta de débitos (landing)
 * Não contém regras de negócio nem chamadas diretas à API
 * 
 * SEGURANÇA: Dados salvos apenas em memória (AuthContext)
 */

import { useLocation } from 'wouter';
import Header from '../components/Header';
import Footer from '../components/Footer';
import SearchForm from '../components/SearchForm';
import InstructionsSection from '../components/InstructionsSection';
import { ErrorState } from '../shared/components/ErrorState';
import { LoadingState } from '../shared/components/LoadingState';
import { useConsultaDebitos } from '../modules/debitos/hooks/useConsultaDebitos';
import { useToast } from '../hooks/useToast';
import { Container, Button } from '../shared/components/ui';

export default function LandingPage() {
  const toast = useToast();
  const [, setLocation] = useLocation();

  // Hook centraliza toda a lógica de negócio e estado
  const {
    isLoading,
    error,
    consultarContribuinte,
    clearError,
  } = useConsultaDebitos();

  // Handler apenas delega para o hook
  const handleSearch = async (cpfCnpj: string) => {
    try {
      await consultarContribuinte(cpfCnpj);
      
      // Mostrar toast de sucesso
      toast.success('Contribuinte encontrado! Carregando débitos...');

      // Navegar para página de resultados
      // Dados já estão no AuthContext (memória)
      setLocation('/resultados');
    } catch (err: any) {
      // Erro já foi tratado pelo hook, apenas mostrar toast
      const errorMessage = err?.message || 'Erro ao consultar contribuinte';
      toast.error(errorMessage);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[var(--color-gray-50)]">
      <Header />

      <main className="flex-1 pt-[140px] md:pt-[150px]">
        <Container maxWidth="xl" className="py-8">
          {/* Botão voltar */}
          <div className="mb-6">
            <Button
              variant="ghost"
              size="md"
              onClick={() => setLocation('/')}
              className="flex items-center gap-2"
            >
              <svg
                className="w-5 h-5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M10 19l-7-7m0 0l7-7m-7 7h18"
                />
              </svg>
              Voltar para Serviços
            </Button>
          </div>

          <SearchForm onSearch={handleSearch} isLoading={isLoading} />

          {/* Estado de erro */}
          {error && <ErrorState message={error} onClose={clearError} />}

          {/* Instruções */}
          {!isLoading && !error && (
            <InstructionsSection
              steps={[
                {
                  title: '1. Consulte',
                  description:
                    'Digite seu CPF ou CNPJ e encontre seus débitos municipais',
                  icon: (
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      className="h-12 w-12"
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
                  ),
                },
                {
                  title: '2. Visualize os Débitos',
                  description:
                    'Confira todos os débitos tributários do contribuinte',
                  icon: (
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      className="h-12 w-12"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                      />
                    </svg>
                  ),
                },
                {
                  title: '3. Pague',
                  description:
                    'Gere o boleto e efetue o pagamento em qualquer banco',
                  icon: (
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      className="h-12 w-12"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z"
                      />
                    </svg>
                  ),
                },
              ]}
            />
          )}
        </Container>
      </main>

      <Footer />
    </div>
  );
}
