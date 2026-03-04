import React, { useState, useEffect } from 'react';
import { Container } from '../shared/components/ui';
import { WHATSAPP_CONFIG } from '../lib/constants';

const Header: React.FC = () => {
  const [highContrast, setHighContrast] = useState(false);

  useEffect(() => {
    if (highContrast) {
      document.body.classList.add('high-contrast-mode');
    } else {
      document.body.classList.remove('high-contrast-mode');
    }
    return () => {
      document.body.classList.remove('high-contrast-mode');
    };
  }, [highContrast]);

  const handleWhatsAppClick = () => {
    const whatsappUrl = `https://wa.me/${WHATSAPP_CONFIG.NUMBER}?text=${encodeURIComponent(WHATSAPP_CONFIG.DEFAULT_MESSAGE)}`;
    window.open(whatsappUrl, '_blank');
  };

  const handleAccessibilityClick = () => {
    setHighContrast(!highContrast);
  };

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
                  Secretaria da Fazenda
                </h1>
               
              </div>
            </div>
            <div className="flex items-center gap-4">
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
              {/* Ícones de utilidade */}
              <div className="flex items-center gap-2 border-l border-[var(--color-gray-300)] pl-4">
                {/* Ícone WhatsApp */}
                <button
                  onClick={handleWhatsAppClick}
                  className="p-2 hover:bg-[var(--color-gray-100)] rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-[var(--color-primary-500)] focus:ring-offset-2"
                  aria-label="Falar no WhatsApp"
                  title="Falar no WhatsApp"
                >
                  <svg
                    className="w-6 h-6 text-green-600"
                    fill="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" />
                  </svg>
                </button>
                {/* Ícone de Acessibilidade */}
                <button
                  onClick={handleAccessibilityClick}
                  className="p-2 hover:bg-[var(--color-gray-100)] rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-[var(--color-primary-500)] focus:ring-offset-2"
                  aria-label="Modo Alto Contraste"
                  title="Modo Alto Contraste"
                >
                  <img
                    src="/modo escuro.png"
                    alt="Modo Alto Contraste"
                    className="w-6 h-6 object-contain"
                  />
                </button>
              </div>
            </div>
          </div>
        </Container>
      </div>
    </header>
  );
};

export default Header;
