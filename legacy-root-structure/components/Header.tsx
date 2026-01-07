import React from 'react';

const Header: React.FC = () => {
  return (
    <header className="bg-blue-900 text-white shadow-md">
      <div className="container mx-auto px-4 py-6">
        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            {/* Logo da Prefeitura */}
            <img 
              src="/logo-araguaina.png" 
              alt="Logo Prefeitura de Araguaína" 
              className="h-20 w-auto object-contain"
            />
            <div>
              <h1 className="text-2xl font-bold tracking-tight">Município de Araguaína-TO</h1>
              <p className="text-blue-200 text-sm">Portal de Consulta de Débitos Tributários</p>
            </div>
          </div>
          <div className="text-right hidden md:block">
            <p className="text-xs text-blue-300">Ambiente Seguro</p>
            <p className="text-xs text-blue-300">Integração Prodata</p>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;