import React from 'react';
import { Container } from '../shared/components/ui';

const Footer: React.FC = () => {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="bg-white border-t-2 border-[var(--color-gray-200)] mt-auto">
      <Container>
        <div className="py-12">
          {/* Identidade Institucional */}
          <div className="flex flex-col items-center text-center space-y-6 mb-8">
            <div className="space-y-2">
              <p className="text-xs md:text-sm tracking-[0.3em] text-[var(--color-gray-500)] font-light uppercase">
              PREFEITURA
            </p>
              <h3 className="text-2xl md:text-3xl font-bold tracking-wide text-[var(--color-institutional)]">
                ARAGUAÍNA
            </h3>
          </div>

            <div className="flex items-center gap-2 text-[var(--color-gray-600)]">
            <svg
                className="h-4 w-4 text-[var(--color-primary-600)]"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
                aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M13 7l5 5m0 0l-5 5m5-5H6"
              />
            </svg>
              <span className="text-sm font-medium tracking-wide">
                CIDADE QUE NÃO PARA
            </span>
            </div>
          </div>

          {/* Redes Sociais */}
          <div className="flex items-center justify-center gap-4 mb-8">
            <a
              href="https://www.facebook.com/share/1DqakueJQa/?mibextid=wwXIfr"
              target="_blank"
              rel="noopener noreferrer"
              className="w-11 h-11 rounded-full bg-[var(--color-gray-800)] text-white flex items-center justify-center hover:bg-[var(--color-institutional)] transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-[var(--color-primary-600)] focus:ring-offset-2"
              aria-label="Facebook da Prefeitura de Araguaína"
            >
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
              </svg>
            </a>
            <a
              href="https://x.com/nossaaraguaina"
              target="_blank"
              rel="noopener noreferrer"
              className="w-11 h-11 rounded-full bg-[var(--color-gray-800)] text-white flex items-center justify-center hover:bg-[var(--color-institutional)] transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-[var(--color-primary-600)] focus:ring-offset-2"
              aria-label="Twitter/X da Prefeitura de Araguaína"
            >
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
              </svg>
            </a>
            <a
              href="https://www.youtube.com/channel/UC23zoz6bSBR2PU_IFl7VzKQ"
              target="_blank"
              rel="noopener noreferrer"
              className="w-11 h-11 rounded-full bg-[var(--color-gray-800)] text-white flex items-center justify-center hover:bg-[var(--color-institutional)] transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-[var(--color-primary-600)] focus:ring-offset-2"
              aria-label="YouTube da Prefeitura de Araguaína"
            >
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
              </svg>
            </a>
            <a
              href="https://www.instagram.com/nossaaraguaina/?hl=pt"
              target="_blank"
              rel="noopener noreferrer"
              className="w-11 h-11 rounded-full bg-[var(--color-gray-800)] text-white flex items-center justify-center hover:bg-[var(--color-institutional)] transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-[var(--color-primary-600)] focus:ring-offset-2"
              aria-label="Instagram da Prefeitura de Araguaína"
            >
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
              </svg>
            </a>
          </div>

          {/* Informações da Prefeitura */}
          <div className="border-t border-[var(--color-gray-200)] pt-8">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8">
              <div>
                <h4 className="font-bold text-lg text-[var(--color-institutional)] mb-4">
                  Informações da Prefeitura
                </h4>
                <p className="text-sm text-[var(--color-gray-700)] mb-2">
                  <strong>Palácio Tancredo Neves</strong>
                </p>
                <p className="text-sm text-[var(--color-gray-700)] mb-2">
                  Rua 25 de Dezembro, 52 - Centro
                </p>
                <p className="text-sm text-[var(--color-gray-700)] mb-2">
                  CEP 77804-030, Araguaína - Tocantins
                </p>
                <p className="text-sm text-[var(--color-gray-700)]">
                  <strong>Telefone:</strong> (63) 3412-5572
                </p>
              </div>

              <div>
                <h4 className="font-bold text-lg text-[var(--color-institutional)] mb-4">
                  Canais de Atendimento
                </h4>
                <div className="space-y-3">
                  <div className="flex items-center gap-3 text-sm text-[var(--color-gray-700)]">
                    <div className="flex-shrink-0 w-10 h-10 rounded-full bg-green-100 flex items-center justify-center">
              <svg
                        className="h-5 w-5 text-green-600"
                fill="currentColor"
                viewBox="0 0 24 24"
                        aria-hidden="true"
              >
                <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982a.5.5 0 01-.63-.616l.883-3.544-.214-.361a9.87 9.87 0 01-1.516-5.031c0-5.449 4.436-9.884 9.884-9.884 2.64 0 5.122 1.03 6.98 2.898a9.825 9.825 0 012.893 6.98c0 5.449-4.436 9.884-9.884 9.884m8.884-11.532h-.01a.5.5 0 00-.5.5v.01a.5.5 0 00.5.5h.01a.5.5 0 00.5-.5v-.01a.5.5 0 00-.5-.5m-1.5 0h-.01a.5.5 0 00-.5.5v.01a.5.5 0 00.5.5h.01a.5.5 0 00.5-.5v-.01a.5.5 0 00-.5-.5m-1.5 0h-.01a.5.5 0 00-.5.5v.01a.5.5 0 00.5.5h.01a.5.5 0 00.5-.5v-.01a.5.5 0 00-.5-.5" />
              </svg>
                    </div>
                    <span className="font-medium">WhatsApp: (63) 3412-5572</span>
            </div>

                  <div className="flex items-center gap-3 text-sm text-[var(--color-gray-700)]">
                    <div className="flex-shrink-0 w-10 h-10 rounded-full bg-red-100 flex items-center justify-center">
              <svg
                        className="h-5 w-5 text-red-600"
                fill="none"
                        viewBox="0 0 24 24"
                stroke="currentColor"
                        aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
                />
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
                />
              </svg>
                    </div>
              <span>Rua Ademar Vicente Ferreira, 1155 - Centro</span>
                  </div>
                </div>
            </div>
          </div>
        </div>

          {/* Copyright */}
          <div className="mt-8 pt-6 border-t border-[var(--color-gray-200)] text-center">
            <p className="text-sm text-[var(--color-gray-500)]">
              © {currentYear} Prefeitura Municipal de Araguaína. Todos os direitos reservados.
          </p>
        </div>
      </div>
      </Container>
    </footer>
  );
};

export default Footer;
