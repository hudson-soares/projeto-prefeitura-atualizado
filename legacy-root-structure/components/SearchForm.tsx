import React, { useState } from 'react';

interface SearchFormProps {
  onSearch: (cpfCnpj: string) => void;
  isLoading: boolean;
}

const SearchForm: React.FC<SearchFormProps> = ({ onSearch, isLoading }) => {
  const [inputValue, setInputValue] = useState('');
  const [error, setError] = useState<string>('');

  // Função para remover máscara e deixar apenas números
  const removeMask = (value: string): string => {
    return value.replace(/\D/g, '');
  };

  // Função para validar CPF
  const validarCPF = (cpf: string): boolean => {
    if (cpf.length !== 11) return false;
    
    // Verifica se todos os dígitos são iguais
    if (/^(\d)\1{10}$/.test(cpf)) return false;

    // Validação dos dígitos verificadores
    let soma = 0;
    let resto;

    // Valida primeiro dígito verificador
    for (let i = 1; i <= 9; i++) {
      soma += parseInt(cpf.substring(i - 1, i)) * (11 - i);
    }
    resto = (soma * 10) % 11;
    if (resto === 10 || resto === 11) resto = 0;
    if (resto !== parseInt(cpf.substring(9, 10))) return false;

    // Valida segundo dígito verificador
    soma = 0;
    for (let i = 1; i <= 10; i++) {
      soma += parseInt(cpf.substring(i - 1, i)) * (12 - i);
    }
    resto = (soma * 10) % 11;
    if (resto === 10 || resto === 11) resto = 0;
    if (resto !== parseInt(cpf.substring(10, 11))) return false;

    return true;
  };

  // Função para validar CNPJ
  const validarCNPJ = (cnpj: string): boolean => {
    if (cnpj.length !== 14) return false;

    // Verifica se todos os dígitos são iguais
    if (/^(\d)\1{13}$/.test(cnpj)) return false;

    // Validação dos dígitos verificadores
    let tamanho = cnpj.length - 2;
    let numeros = cnpj.substring(0, tamanho);
    const digitos = cnpj.substring(tamanho);
    let soma = 0;
    let pos = tamanho - 7;

    // Valida primeiro dígito verificador
    for (let i = tamanho; i >= 1; i--) {
      soma += parseInt(numeros.charAt(tamanho - i)) * pos--;
      if (pos < 2) pos = 9;
    }
    let resultado = soma % 11 < 2 ? 0 : 11 - (soma % 11);
    if (resultado !== parseInt(digitos.charAt(0))) return false;

    // Valida segundo dígito verificador
    tamanho = tamanho + 1;
    numeros = cnpj.substring(0, tamanho);
    soma = 0;
    pos = tamanho - 7;
    for (let i = tamanho; i >= 1; i--) {
      soma += parseInt(numeros.charAt(tamanho - i)) * pos--;
      if (pos < 2) pos = 9;
    }
    resultado = soma % 11 < 2 ? 0 : 11 - (soma % 11);
    if (resultado !== parseInt(digitos.charAt(1))) return false;

    return true;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    
    if (inputValue.trim().length > 0) {
      // Remove máscara antes de enviar, deixando apenas números
      const cpfCnpjClean = removeMask(inputValue);
      
      if (cpfCnpjClean.length === 0) {
        setError('Por favor, digite um CPF ou CNPJ válido.');
        return;
      }

      // Valida CPF ou CNPJ
      if (cpfCnpjClean.length === 11) {
        if (!validarCPF(cpfCnpjClean)) {
          setError('CPF inválido. Por favor, verifique o número digitado.');
          return;
        }
      } else if (cpfCnpjClean.length === 14) {
        if (!validarCNPJ(cpfCnpjClean)) {
          setError('CNPJ inválido. Por favor, verifique o número digitado.');
          return;
        }
      } else {
        setError('CPF deve ter 11 dígitos ou CNPJ deve ter 14 dígitos.');
        return;
      }

      // Se passou na validação, faz a consulta
      onSearch(cpfCnpjClean);
    }
  };

  return (
    <div className="bg-white p-6 rounded-lg shadow-md mb-6">
      <h2 className="text-lg font-semibold text-gray-700 mb-4">Consultar Contribuinte</h2>
      <form onSubmit={handleSubmit} className="flex flex-col md:flex-row gap-4">
        <div className="flex-grow">
          <label htmlFor="cpfCnpj" className="sr-only">CPF ou CNPJ</label>
          <input
            id="cpfCnpj"
            type="text"
            className="w-full px-4 py-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
            placeholder="Digite o CPF ou CNPJ (apenas números ou com máscara)"
            value={inputValue}
            onChange={(e) => {
              setInputValue(e.target.value);
              setError(''); // Limpa erro ao digitar
            }}
            disabled={isLoading}
          />
          {error && (
            <p className="mt-2 text-sm text-red-600">{error}</p>
          )}
        </div>
        <button
          type="submit"
          disabled={isLoading || !inputValue}
          className={`px-6 py-3 rounded-md font-medium text-white transition-colors flex items-center justify-center min-w-[140px] ${
            isLoading || !inputValue 
              ? 'bg-blue-300 cursor-not-allowed' 
              : 'bg-blue-600 hover:bg-blue-700 shadow-sm'
          }`}
        >
          {isLoading ? (
            <>
              <svg className="animate-spin -ml-1 mr-2 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              Processando
            </>
          ) : (
            'Consultar'
          )}
        </button>
      </form>
      <p className="mt-2 text-xs text-gray-500">
        Informe o documento para visualizar as DUAMs pendentes de pagamento.
      </p>
    </div>
  );
};

export default SearchForm;