import React, { useState } from 'react';
import { Input, Button, Card } from '../shared/components/ui';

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
    <Card padding="lg" className="mb-6">
      <h2 className="text-xl font-bold text-[var(--color-gray-800)] mb-2">
        Consultar Contribuinte
      </h2>
      <p className="text-sm text-[var(--color-gray-600)] mb-6">
        Digite o CPF ou CNPJ para consultar os débitos tributários
      </p>
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
            id="cpfCnpj"
            type="text"
          label="CPF ou CNPJ"
            placeholder="Digite o CPF ou CNPJ (apenas números ou com máscara)"
            value={inputValue}
            onChange={e => {
              setInputValue(e.target.value);
              setError(''); // Limpa erro ao digitar
            }}
            disabled={isLoading}
          error={error}
          helperText="Informe o documento para visualizar as DUAMs pendentes de pagamento."
          aria-label="CPF ou CNPJ do contribuinte"
        />
        <div className="flex justify-end">
          <Button
            type="submit"
            variant="primary"
            size="lg"
            isLoading={isLoading}
            disabled={!inputValue || isLoading}
            fullWidth={false}
          >
            Consultar
          </Button>
        </div>
      </form>
    </Card>
  );
};

export default SearchForm;
