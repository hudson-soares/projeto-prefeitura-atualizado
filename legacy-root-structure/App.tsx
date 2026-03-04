import React, { useState } from 'react';
import Header from './components/Header';
import HomePage from './components/HomePage';
import SearchForm from './components/SearchForm';
import TaxpayerInfo from './components/TaxpayerInfo';
import DebtTable from './components/DebtTable';
import ImoveisList from './components/ImoveisList';
import ImovelSelectionGrid from './components/ImovelSelectionGrid';
import ErrorMessage from './components/ErrorMessage';
import { gerarToken, consultarContribuinte, consultarDebitos, consultarDebitosPorCCI, consultarImovel } from './services/api';
import { Taxpayer, Debt, DadosImovel, Imovel } from './types';

function App() {
  const [currentView, setCurrentView] = useState<'home' | 'consulta-debitos' | 'consulta-imovel' | 'consulta-debitos-imovel'>('home');
  const [loading, setLoading] = useState(false);
  const [loadingDebts, setLoadingDebts] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [taxpayer, setTaxpayer] = useState<Taxpayer | null>(null);
  const [taxpayerImovel, setTaxpayerImovel] = useState<Taxpayer | null>(null);
  const [taxpayerDebtImovel, setTaxpayerDebtImovel] = useState<Taxpayer | null>(null);
  const [debts, setDebts] = useState<Debt[]>([]);
  const [debtsImovel, setDebtsImovel] = useState<Debt[]>([]);
  const [imoveis, setImoveis] = useState<DadosImovel[]>([]);
  const [imoveisParaSelecao, setImoveisParaSelecao] = useState<Imovel[]>([]);
  const [selectedImovel, setSelectedImovel] = useState<Imovel | null>(null);
  const [imoveisDetalhados, setImoveisDetalhados] = useState<Map<number, DadosImovel>>(new Map());
  const [hasSearched, setHasSearched] = useState(false);
  const [hasSelectedImovel, setHasSelectedImovel] = useState(false);
  const [token, setToken] = useState<string | null>(null);

  const handleNavigateToService = (serviceId: string) => {
    if (serviceId === 'consulta-debitos') {
      setCurrentView('consulta-debitos');
      // Limpar dados anteriores
      setTaxpayer(null);
      setDebts([]);
      setHasSearched(false);
      setError(null);
    } else if (serviceId === 'consulta-debitos-imovel') {
      setCurrentView('consulta-debitos-imovel');
      // Limpar dados anteriores
      setTaxpayerDebtImovel(null);
      setImoveisParaSelecao([]);
      setSelectedImovel(null);
      setDebtsImovel([]);
      setHasSearched(false);
      setHasSelectedImovel(false);
      setError(null);
    } else if (serviceId === 'servico-3') {
      // Espelho do Imóvel
      setCurrentView('consulta-imovel');
      // Limpar dados anteriores
      setTaxpayer(null);
      setTaxpayerImovel(null);
      setDebts([]);
      setImoveis([]);
      setHasSearched(false);
      setError(null);
    } else {
      // Outros serviços podem ser implementados aqui
      alert(`Serviço "${serviceId}" em desenvolvimento`);
    }
  };

  const handleBackToHome = () => {
    setCurrentView('home');
    setTaxpayer(null);
    setTaxpayerImovel(null);
    setTaxpayerDebtImovel(null);
    setDebts([]);
    setDebtsImovel([]);
    setImoveis([]);
    setImoveisParaSelecao([]);
    setSelectedImovel(null);
    setHasSearched(false);
    setHasSelectedImovel(false);
    setError(null);
  };

  const handleSearch = async (cpfCnpj: string) => {
    setLoading(true);
    setError(null);
    setTaxpayer(null);
    setDebts([]);
    setHasSearched(false);

    try {
      // 1. Authenticate
      // Note: In a real app, we might check if a valid token exists in state/localStorage first.
      const authToken = await gerarToken();
      setToken(authToken);
      
      // 2. Query Taxpayer
      const taxpayerData = await consultarContribuinte(cpfCnpj, authToken);
      setTaxpayer(taxpayerData);

      // 3. Query Debts using CCP from Taxpayer data
      if (taxpayerData && taxpayerData.ccp) {
        const debtsData = await consultarDebitos(taxpayerData.ccp, authToken);
        setDebts(debtsData);
      } else {
         // Should ideally not happen if step 2 works, but good to handle
         setDebts([]);
      }
      
      setHasSearched(true);

    } catch (err: any) {
      console.error(err);
      let msg = "Ocorreu um erro inesperado.";
      if (err instanceof Error) {
        msg = err.message;
      }
      
      // Heuristic for CORS errors since JS can't read opaque network errors details
      if (msg === 'Failed to fetch' || msg.toLowerCase().includes('network error')) {
        msg = "Erro de conexão. Verifique se a API permite acesso direto (CORS) ou use um proxy. Detalhes no console.";
      }
      
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  // Função para converter Imovel[] (da API de contribuinte) para DadosImovel[] (formato do componente)
  const converterImoveisParaDadosImovel = (imoveis: any[]): DadosImovel[] => {
    return imoveis.map((imovel) => ({
      codigoImovel: imovel.cci,
      inscricaoImovel: imovel.inscricao_imovel,
      // Mapear campos do endereço
      nomeLogra: imovel.dsLograImovel,
      nomeBairro: imovel.dsBairroImovel,
      quadra: imovel.quadraImovel,
      lote: imovel.loteImovel,
      apto: imovel.apartamentoImovel,
      numero: imovel.numeroImovel,
      endereco: imovel.endereco,
      estado: imovel.estadoImovel,
      // Incluir todos os campos originais
      ...imovel
    }));
  };

  const handleSearchImovel = async (cpfCnpj: string) => {
    setLoading(true);
    setError(null);
    setTaxpayerImovel(null);
    setImoveis([]);
    setHasSearched(false);

    try {
      // 1. Authenticate
      const authToken = await gerarToken();
      setToken(authToken);
      
      // 2. Query Contribuinte by CPF/CNPJ - a API já retorna os imóveis
      const taxpayerData = await consultarContribuinte(cpfCnpj, authToken);
      
      if (!taxpayerData || !taxpayerData.ccp) {
        throw new Error('Contribuinte não encontrado ou sem CCP associado.');
      }
      
      // 3. Salvar dados do contribuinte para exibir primeiro
      setTaxpayerImovel(taxpayerData);
      
      // 4. Converter imóveis do formato da API para o formato esperado pelo componente
      if (taxpayerData.imoveis && taxpayerData.imoveis.length > 0) {
        const imoveisConvertidos = converterImoveisParaDadosImovel(taxpayerData.imoveis);
        setImoveis(imoveisConvertidos);
      } else {
        setImoveis([]);
      }
      
      setHasSearched(true);

    } catch (err: any) {
      console.error(err);
      let msg = "Ocorreu um erro inesperado.";
      if (err instanceof Error) {
        msg = err.message;
      }
      
      // Heuristic for CORS errors since JS can't read opaque network errors details
      if (msg === 'Failed to fetch' || msg.toLowerCase().includes('network error')) {
        msg = "Erro de conexão. Verifique se a API permite acesso direto (CORS) ou use um proxy. Detalhes no console.";
      }
      
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleGerarEspelhoImovel = async (cci: number) => {
    if (!token || !cci) {
      return;
    }

    try {
      const dadosDetalhados = await consultarImovel(cci, token);
      
      if (dadosDetalhados) {
        // Atualizar o mapa de imóveis detalhados
        setImoveisDetalhados(prev => {
          const novo = new Map(prev);
          novo.set(cci, dadosDetalhados);
          return novo;
        });

        // Atualizar o array de imóveis com os dados detalhados
        setImoveis(prev => prev.map(imovel => {
          if (imovel.codigoImovel === cci) {
            return dadosDetalhados;
          }
          return imovel;
        }));
      }
    } catch (error) {
      console.error('Erro ao gerar espelho do imóvel:', error);
      throw error;
    }
  };

  // Buscar imóveis por CPF/CNPJ para consulta de débitos de imóvel
  const handleSearchDebtImovel = async (cpfCnpj: string) => {
    setLoading(true);
    setError(null);
    setTaxpayerDebtImovel(null);
    setImoveisParaSelecao([]);
    setSelectedImovel(null);
    setDebtsImovel([]);
    setHasSearched(false);
    setHasSelectedImovel(false);

    try {
      // 1. Authenticate
      const authToken = await gerarToken();
      setToken(authToken);
      
      // 2. Query Contribuinte by CPF/CNPJ - a API já retorna os imóveis
      const taxpayerData = await consultarContribuinte(cpfCnpj, authToken);
      
      if (!taxpayerData || !taxpayerData.ccp) {
        throw new Error('Contribuinte não encontrado ou sem CCP associado.');
      }
      
      // 3. Salvar dados do contribuinte
      setTaxpayerDebtImovel(taxpayerData);
      
      // 4. Verificar se há imóveis
      if (taxpayerData.imoveis && taxpayerData.imoveis.length > 0) {
        setImoveisParaSelecao(taxpayerData.imoveis);
      } else {
        setImoveisParaSelecao([]);
        throw new Error('Nenhum imóvel encontrado para o documento informado.');
      }
      
      setHasSearched(true);

    } catch (err: any) {
      console.error(err);
      let msg = "Ocorreu um erro inesperado.";
      if (err instanceof Error) {
        msg = err.message;
      }
      
      // Heuristic for CORS errors since JS can't read opaque network errors details
      if (msg === 'Failed to fetch' || msg.toLowerCase().includes('network error')) {
        msg = "Erro de conexão. Verifique se a API permite acesso direto (CORS) ou use um proxy. Detalhes no console.";
      }
      
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  // Buscar débitos por CCI selecionado
  const handleSelectImovel = async (cci: number) => {
    if (!token || !cci) {
      return;
    }

    setLoadingDebts(true);
    setError(null);
    setDebtsImovel([]);
    setHasSelectedImovel(false);

    try {
      // Encontrar o imóvel selecionado
      const imovelSelecionado = imoveisParaSelecao.find(im => im.cci === cci);
      if (imovelSelecionado) {
        setSelectedImovel(imovelSelecionado);
      }

      // Consultar débitos do imóvel usando CCI
      const debtsData = await consultarDebitosPorCCI(cci, token);
      setDebtsImovel(debtsData);
      setHasSelectedImovel(true);

    } catch (err: any) {
      console.error(err);
      let msg = "Ocorreu um erro ao consultar os débitos do imóvel.";
      if (err instanceof Error) {
        msg = err.message;
      }
      
      if (msg === 'Failed to fetch' || msg.toLowerCase().includes('network error')) {
        msg = "Erro de conexão. Verifique se a API permite acesso direto (CORS) ou use um proxy. Detalhes no console.";
      }
      
      setError(msg);
    } finally {
      setLoadingDebts(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 flex flex-col font-sans">
      <Header />
      
      <main className="flex-grow">
        {currentView === 'home' ? (
          <HomePage onNavigateToService={handleNavigateToService} />
        ) : currentView === 'consulta-debitos' ? (
          <div className="container mx-auto px-4 py-8 max-w-5xl">
            {/* Botão para voltar */}
            <button
              onClick={handleBackToHome}
              className="mb-6 flex items-center gap-2 text-blue-600 hover:text-blue-800 font-medium transition-colors"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
              Voltar para Serviços
            </button>

            <SearchForm onSearch={handleSearch} isLoading={loading} />

            {error && (
              <ErrorMessage 
                message={error} 
                onClose={() => setError(null)} 
              />
            )}

            {taxpayer && (
              <div className="animate-fade-in-up">
                <TaxpayerInfo data={taxpayer} />
                
                {hasSearched && taxpayer && token && (
                  <DebtTable debts={debts} ccp={taxpayer.ccp} token={token} taxpayer={taxpayer} />
                )}
              </div>
            )}

            {!hasSearched && !loading && !error && !taxpayer && (
              <div className="text-center text-gray-400 mt-12">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-16 w-16 mx-auto mb-4 opacity-30" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
                <p className="text-lg">Digite o CPF ou CNPJ acima para iniciar a consulta.</p>
              </div>
            )}
          </div>
        ) : currentView === 'consulta-debitos-imovel' ? (
          <div className="container mx-auto px-4 py-8 max-w-5xl">
            {/* Botão para voltar */}
            <button
              onClick={handleBackToHome}
              className="mb-6 flex items-center gap-2 text-blue-600 hover:text-blue-800 font-medium transition-colors"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
              Voltar para Serviços
            </button>

            <SearchForm onSearch={handleSearchDebtImovel} isLoading={loading} />

            {error && (
              <ErrorMessage 
                message={error} 
                onClose={() => setError(null)} 
              />
            )}

            {taxpayerDebtImovel && (
              <div className="animate-fade-in-up mb-6">
                <TaxpayerInfo data={taxpayerDebtImovel} />
              </div>
            )}

            {hasSearched && imoveisParaSelecao.length > 0 && !hasSelectedImovel && (
              <div className="animate-fade-in-up">
                <ImovelSelectionGrid 
                  imoveis={imoveisParaSelecao} 
                  onSelectImovel={handleSelectImovel}
                  isLoading={loadingDebts}
                />
              </div>
            )}

            {hasSelectedImovel && selectedImovel && taxpayerDebtImovel && token && (
              <div className="animate-fade-in-up">
                <div className="bg-blue-50 px-6 py-4 rounded-lg border border-blue-200 mb-6">
                  <h2 className="text-xl font-bold text-blue-900 mb-2">
                    Débitos do Imóvel Selecionado
                  </h2>
                  <p className="text-sm text-blue-700">
                    <strong>Inscrição:</strong> {selectedImovel.inscricao_imovel || '-'} | 
                    <strong> CCI:</strong> {selectedImovel.cci}
                  </p>
                </div>
                <DebtTable 
                  debts={debtsImovel} 
                  ccp={taxpayerDebtImovel.ccp} 
                  token={token} 
                  taxpayer={taxpayerDebtImovel} 
                />
              </div>
            )}

            {!hasSearched && !loading && !error && !taxpayerDebtImovel && (
              <div className="text-center text-gray-400 mt-12">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-16 w-16 mx-auto mb-4 opacity-30" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
                <p className="text-lg">Digite o CPF ou CNPJ acima para iniciar a consulta de débitos de imóvel.</p>
              </div>
            )}
          </div>
        ) : (
          <div className="container mx-auto px-4 py-8 max-w-5xl">
            {/* Botão para voltar */}
            <button
              onClick={handleBackToHome}
              className="mb-6 flex items-center gap-2 text-purple-600 hover:text-purple-800 font-medium transition-colors"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
              Voltar para Serviços
            </button>

            <SearchForm onSearch={handleSearchImovel} isLoading={loading} />

            {error && (
              <ErrorMessage 
                message={error} 
                onClose={() => setError(null)} 
              />
            )}

            {taxpayerImovel && (
              <div className="animate-fade-in-up">
                <TaxpayerInfo data={taxpayerImovel} />
              </div>
            )}

            {hasSearched && taxpayerImovel && (
              <div className="animate-fade-in-up">
                <ImoveisList imoveis={imoveis} token={token} onGerarEspelho={handleGerarEspelhoImovel} taxpayer={taxpayerImovel} />
              </div>
            )}

            {!hasSearched && !loading && !error && !taxpayerImovel && (
              <div className="text-center text-gray-400 mt-12">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-16 w-16 mx-auto mb-4 opacity-30" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
                </svg>
                <p className="text-lg">Digite o CPF ou CNPJ acima para consultar os imóveis do contribuinte.</p>
              </div>
            )}
          </div>
        )}
      </main>

      <footer className="bg-gray-800 text-gray-400 py-6">
        <div className="container mx-auto px-4 text-center text-sm">
          <p>&copy; {new Date().getFullYear()} Município de Araguaína. Todos os direitos reservados.</p>
          <p className="mt-1 text-xs text-gray-500">Sistema desenvolvido para consulta pública.</p>
        </div>
      </footer>
    </div>
  );
}

export default App;