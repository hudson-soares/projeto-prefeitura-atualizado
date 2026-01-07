import React from 'react';
import { Container } from '../shared/components/ui';

const Header: React.FC = () => {
  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-white shadow-md">
      {/* Header principal */}
      <div className="border-b-2 border-white">
        <Container>
          <div className="flex flex-col md:flex-row items-center justify-between gap-4 py-4 md:py-6">
            <div className="flex items-center gap-4 w-full md:w-auto">
              {/* Logo da Prefeitura */}
              <div className="flex-shrink-0">
                <img
                  src="/logo-araguaina.png"
                  alt="Logo Prefeitura Municipal de Araguaína"
                  className="h-16 md:h-20 w-auto object-contain"
                  loading="eager"
                />
              </div>
              <div className="flex-1 min-w-0">
                <h1 className="text-xl md:text-2xl font-bold tracking-tight leading-tight text-[var(--color-institutional)]">
                  Prefeitura Municipal de Araguaína
                </h1>
                <p className="text-sm md:text-base text-[var(--color-gray-600)] mt-1">
                  Portal de Consulta de Débitos Tributários
                </p>
              </div>
            </div>
            <div className="hidden md:flex flex-col items-end text-right">
              <div className="flex items-center gap-2 mb-1">
                <svg
                  className="w-4 h-4 text-green-600"
                  fill="currentColor"
                  viewBox="0 0 20 20"
                  aria-hidden="true"
                >
                  <path
                    fillRule="evenodd"
                    d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                    clipRule="evenodd"
                  />
                </svg>
                <p className="text-xs font-medium text-[var(--color-gray-700)]">
                  Ambiente Seguro
                </p>
              </div>
              <p className="text-xs text-[var(--color-gray-600)]">Integração Prodata</p>
            </div>
          </div>
        </Container>
      </div>
    </header>
  );
};

export default Header;
