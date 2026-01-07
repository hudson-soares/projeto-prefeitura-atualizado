/**
 * Página orchestrator para resultados de débitos
 * Não contém regras de negócio nem chamadas diretas à API
 * 
 * SEGURANÇA: Carrega dados do AuthContext (memória) em vez de sessionStorage
 */

import { useEffect } from 'react';
import { useLocation } from 'wouter';
import Header from '../components/Header';
import Footer from '../components/Footer';
import TaxpayerInfo from '../components/TaxpayerInfo';
import DebtTable from '../components/DebtTable';
import { ErrorState } from '../shared/components/ErrorState';
import { LoadingState } from '../shared/components/LoadingState';
import { EmptyState } from '../shared/components/EmptyState';
import { useConsultaDebitos } from '../modules/debitos/hooks/useConsultaDebitos';
import { logger } from '../shared/utils/logger';
import { Container, Button } from '../shared/components/ui';

export default function ResultsPage() {
  const [, setLocation] = useLocation();

  // Hook centraliza toda a lógica de negócio e estado
  const {
    taxpayer,
    debts,
    token,
    ccp,
    isLoading,
    error,
    consultarDebitos,
    clearError,
  } = useConsultaDebitos();

  useEffect(() => {
    let isMounted = true;

    const loadData = async () => {
      try {
        // SEGURANÇA: Carregar dados do AuthContext (memória) em vez de sessionStorage
        // Se não houver dados, redirecionar para nova consulta
        if (!taxpayer || !token || !ccp) {
          if (isMounted) {
            setLocation('/consulta-debitos');
          }
          return;
        }

        // Buscar débitos usando dados do contexto
        await consultarDebitos(ccp, token);
      } catch (err: any) {
        // Erro será tratado pelo hook
        if (isMounted && !taxpayer) {
          setLocation('/consulta-debitos');
        }
      }
    };

    loadData();

    return () => {
      isMounted = false;
    };
  }, [setLocation, consultarDebitos, taxpayer, token, ccp]);

  const handleRetry = () => {
    window.location.reload();
  };

  // Estado de erro completo
  if (error && !taxpayer) {
    return (
      <div className="min-h-screen flex flex-col bg-[var(--color-gray-50)]">
        <Header />
        <main className="flex-1 pt-[140px] md:pt-[150px]">
          <Container maxWidth="xl" className="py-8">
            <ErrorState message={error} onRetry={handleRetry} />
            <div className="mt-4">
              <Button
                variant="secondary"
                onClick={() => setLocation('/consulta-debitos')}
              >
                Nova Consulta
              </Button>
            </div>
          </Container>
        </main>
      </div>
    );
  }

  // Dados não encontrados - redirecionar para nova consulta
  if (!taxpayer || !token) {
    return (
      <div className="min-h-screen flex flex-col bg-[var(--color-gray-50)]">
        <Header />
        <main className="flex-1 pt-[140px] md:pt-[150px] flex items-center justify-center">
          <Container maxWidth="xl" className="py-8">
            <EmptyState
              title="Dados não encontrados"
              message="Não foi possível carregar os dados. Por favor, faça uma nova consulta."
            />
            <div className="mt-4 text-center">
              <Button
                variant="primary"
                onClick={() => setLocation('/consulta-debitos')}
              >
                Nova Consulta
              </Button>
            </div>
          </Container>
        </main>
      </div>
    );
  }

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
              onClick={() => setLocation('/consulta-debitos')}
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
              Nova Consulta
            </Button>
          </div>

          <div className="animate-fade-in">
            <TaxpayerInfo data={taxpayer} />

            {/* Estado de carregamento */}
            {isLoading ? (
              <LoadingState message="Carregando os débitos..." />
            ) : error ? (
              <ErrorState message={error} onRetry={handleRetry} />
            ) : debts.length === 0 ? (
              <EmptyState
                title="Nenhum débito encontrado"
                message="Não há débitos pendentes para este contribuinte."
              />
            ) : (
              <DebtTable
                debts={debts}
                ccp={taxpayer.ccp}
                token={token}
                taxpayer={taxpayer}
              />
            )}
          </div>
        </Container>
      </main>

      <Footer />
    </div>
  );
}
