import React from 'react';
import { Taxpayer } from '../types';
import { Card, Badge } from '../shared/components/ui';

interface TaxpayerInfoProps {
  data: Taxpayer;
}

const formatDate = (dateString?: string): string => {
  if (!dateString || dateString === '1980-01-01' || dateString === 'string')
    return '';
  try {
    const date = new Date(dateString);
    return date.toLocaleDateString('pt-BR');
  } catch {
    return dateString;
  }
};

const formatCpfCnpj = (cpfCnpj: string): string => {
  if (!cpfCnpj) return '-';
  const clean = cpfCnpj.replace(/\D/g, '');
  if (clean.length === 11) {
    // CPF: 000.000.000-00
    return clean.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4');
  } else if (clean.length === 14) {
    // CNPJ: 00.000.000/0000-00
    return clean.replace(
      /(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/,
      '$1.$2.$3/$4-$5'
    );
  }
  return cpfCnpj;
};

const getTipoContribuinte = (cpfCnpj: string): string => {
  if (!cpfCnpj) return 'OUTROS';
  const formatted = formatCpfCnpj(cpfCnpj);
  if (formatted.length === 14) {
    return 'PESSOA FÍSICA';
  } else if (formatted.length === 18) {
    return 'PESSOA JURÍDICA';
  }
  return 'OUTROS';
};

const formatAddress = (data: Taxpayer): string => {
  const parts: string[] = [];

  if (data.endereco) parts.push(data.endereco);
  if (data.numero) parts.push(`nº ${data.numero}`);
  if (data.complemento) parts.push(data.complemento);
  if (data.bairro || data.dsBairro) parts.push(data.dsBairro || data.bairro);
  if (data.quadra) parts.push(`Quadra ${data.quadra}`);
  if (data.lote) parts.push(`Lote ${data.lote}`);
  if (data.apartamento) parts.push(`Apt ${data.apartamento}`);
  if (data.bloco) parts.push(`Bloco ${data.bloco}`);
  if (data.dsCidade) parts.push(data.dsCidade);
  if (data.estado) parts.push(data.estado);
  if (data.cep) parts.push(`CEP: ${data.cep}`);

  return parts.filter(Boolean).join(', ');
};

const TaxpayerInfo: React.FC<TaxpayerInfoProps> = ({ data }) => {
  return (
    <Card
      padding="none"
      variant="elevated"
      className="mb-6 overflow-hidden border-t-4 border-t-[var(--color-primary-600)]"
    >
      <div className="px-6 py-4 bg-[var(--color-gray-50)] border-b border-[var(--color-gray-200)] flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
        <h3 className="text-lg md:text-xl font-bold text-[var(--color-gray-800)]">
          Dados do Contribuinte
        </h3>
        <Badge variant="info" size="md">
          CCP: {data.ccp}
        </Badge>
      </div>
      <div className="p-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <p className="text-xs font-semibold text-[var(--color-gray-500)] uppercase tracking-wider mb-2">
              Nome / Razão Social
            </p>
            <p className="text-lg md:text-xl text-[var(--color-gray-900)] font-semibold">
              {data.nome}
            </p>
          </div>
          <div>
            <p className="text-xs font-semibold text-[var(--color-gray-500)] uppercase tracking-wider mb-2">
              Documento (CPF/CNPJ)
            </p>
            <p className="text-base text-[var(--color-gray-900)] font-mono">
              {formatCpfCnpj(data.cpfCnpj)}
            </p>
          </div>
          <div>
            <p className="text-xs font-semibold text-[var(--color-gray-500)] uppercase tracking-wider mb-2">
              Tipo de Contribuinte
            </p>
            <p className="text-base text-[var(--color-gray-900)] font-semibold">
              {getTipoContribuinte(data.cpfCnpj)}
            </p>
          </div>

          {data.nomeFantasia && (
            <div>
              <p className="text-xs font-semibold text-[var(--color-gray-500)] uppercase tracking-wider mb-2">
                Nome Fantasia
              </p>
              <p className="text-base text-[var(--color-gray-900)]">
                {data.nomeFantasia}
              </p>
            </div>
          )}

          {formatAddress(data) && (
            <div className="md:col-span-2">
              <p className="text-xs font-semibold text-[var(--color-gray-500)] uppercase tracking-wider mb-2">
                Endereço
              </p>
              <p className="text-base text-[var(--color-gray-900)]">
                {formatAddress(data)}
              </p>
            </div>
          )}

          {data.email && (
            <div>
              <p className="text-xs font-semibold text-[var(--color-gray-500)] uppercase tracking-wider mb-2">
                E-mail
              </p>
              <p className="text-base text-[var(--color-gray-900)] break-all">
                {data.email}
              </p>
            </div>
          )}

          {data.cnh && (
            <div>
              <p className="text-xs font-semibold text-[var(--color-gray-500)] uppercase tracking-wider mb-2">
                CNH
              </p>
              <p className="text-base text-[var(--color-gray-900)] font-mono">
                {data.cnh}
              </p>
            </div>
          )}
        </div>
      </div>
    </Card>
  );
};

export default TaxpayerInfo;
