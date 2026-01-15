import React from 'react';
import { useLocation } from 'wouter';
import Header from '../components/Header';
import Footer from '../components/Footer';
import FAQ from '../components/FAQ';
import { Card, Container } from '../shared/components/ui';

interface ServiceCardProps {
  title: string;
  description: string;
  icon: React.ReactNode;
  onClick: () => void;
  color?: 'blue' | 'green' | 'purple' | 'orange' | 'red';
}

const ServiceCard: React.FC<ServiceCardProps> = ({
  title,
  description,
  icon,
  onClick,
  color = 'blue',
}) => {
  const colorClasses = {
    blue: 'bg-[var(--color-primary-50)] border-[var(--color-primary-200)] hover:bg-[var(--color-primary-100)] hover:border-[var(--color-primary-300)]',
    green:
      'bg-[var(--color-success-light)] border-[var(--color-success)]/30 hover:bg-[var(--color-success-light)]/80 hover:border-[var(--color-success)]/50',
    purple:
      'bg-purple-50 border-purple-200 hover:bg-purple-100 hover:border-purple-300',
    orange:
      'bg-[var(--color-warning-light)] border-[var(--color-warning)]/30 hover:bg-[var(--color-warning-light)]/80 hover:border-[var(--color-warning)]/50',
    red: 'bg-[var(--color-error-light)] border-[var(--color-error)]/30 hover:bg-[var(--color-error-light)]/80 hover:border-[var(--color-error)]/50',
  };

  const iconColorClasses = {
    blue: 'text-[var(--color-primary-600)]',
    green: 'text-[var(--color-success-dark)]',
    purple: 'text-purple-600',
    orange: 'text-[var(--color-warning-dark)]',
    red: 'text-[var(--color-error-dark)]',
  };

  return (
    <Card
      variant="outlined"
      padding="lg"
      onClick={onClick}
      className={`${colorClasses[color]} cursor-pointer transition-all duration-200 transform hover:scale-[1.02] hover:shadow-lg border-2`}
      role="button"
      tabIndex={0}
      onKeyDown={(e: React.KeyboardEvent) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onClick();
        }
      }}
      aria-label={`Acessar serviço: ${title}`}
    >
      <div className={`${iconColorClasses[color]} mb-4`}>{icon}</div>
      <h3 className="text-lg font-bold text-[var(--color-gray-800)] mb-2">
        {title}
      </h3>
      <p className="text-sm text-[var(--color-gray-600)]">{description}</p>
    </Card>
  );
};

export default function HomePage() {
  const [, setLocation] = useLocation();

  const handleNavigateToService = (serviceId: string) => {
    if (serviceId === 'consulta-debitos') {
      setLocation('/consulta-debitos');
    } else if (serviceId === 'consulta-debitos-imovel') {
      setLocation('/consulta-debitos-imovel');
    } else if (serviceId === 'servico-3') {
      setLocation('/espelho-imovel');
    } else {
      alert(`Serviço "${serviceId}" em desenvolvimento`);
    }
  };
  const services = [
    {
      id: 'consulta-debitos',
      title: 'Consulta de Débitos do Contribuinte',
      description:
        'Consulte débitos tributários, DUAMs, Certidão Negativa de Débitos (CND) e informações de contribuintes',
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
      color: 'blue' as const,
    },
    {
      id: 'consulta-debitos-imovel',
      title: 'Consulta de Débitos de Imóvel',
      description:
        'Consulte débitos tributários ou Certidão Negativa de Débitos (CND) vinculados a um imóvel específico',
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
            d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"
          />
        </svg>
      ),
      color: 'blue' as const,
    },
    {
      id: 'servico-3',
      title: 'Espelho do Imóvel',
      description: 'Consulte informações detalhadas sobre o imóvel',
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
            d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"
          />
        </svg>
      ),
      color: 'purple' as const,
    },
    {
      id: 'servico-4',
      title: 'Andamento de Processo',
      description: 'Consulte o andamento de processos administrativos',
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
            d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
          />
        </svg>
      ),
      color: 'orange' as const,
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[var(--color-gray-50)]">
      <Header />
      <main className="flex-1 pt-[140px] md:pt-[150px]">
        {/* Banner com imagem de fundo */}
        <div className="relative w-full h-[400px] md:h-[500px] overflow-hidden">
          <img
            src="/iptu_hero_photo.png"
            alt="Araguaína"
            className="w-full h-full object-cover hero-banner-image"
          />
          {/* Elementos decorativos no canto superior direito */}
          <div className="absolute top-4 right-4 md:top-6 md:right-6 flex gap-2">
            <div className="w-3 h-3 bg-yellow-400 transform rotate-45"></div>
            <div className="w-3 h-3 bg-red-500 transform rotate-45"></div>
            <div className="w-3 h-3 bg-green-500 transform rotate-45"></div>
            <div className="w-3 h-3 bg-blue-500 transform rotate-45"></div>
          </div>
          {/* Texto sobreposto centralizado */}
          <div className="absolute inset-0 flex items-start justify-center pt-8 md:pt-12">
            <h1 className="text-2xl md:text-3xl lg:text-4xl font-bold text-[var(--color-primary-800)] text-center px-4 max-w-4xl drop-shadow-[0_2px_4px_rgba(255,255,255,0.9)]">
              Acesse os serviços disponíveis da Secretaria da Fazenda
            </h1>
          </div>
        </div>
        {/* Barra azul abaixo do banner */}
        <div className="w-full h-4 bg-[var(--color-primary-900)] mb-12"></div>

        <Container maxWidth="xl" className="py-8 md:py-12">

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-12">
            {services.map(service => (
              <ServiceCard
                key={service.id}
                title={service.title}
                description={service.description}
                icon={service.icon}
                color={service.color}
                onClick={() => handleNavigateToService(service.id)}
              />
            ))}
          </div>

          <div className="text-center mb-8">
            <p className="text-sm text-[var(--color-gray-500)]">
              Selecione um serviço acima para começar
            </p>
          </div>

          {/* Seção FAQ */}
          <div className="mt-16">
            <FAQ />
          </div>
        </Container>
      </main>
      <Footer />
    </div>
  );
}
