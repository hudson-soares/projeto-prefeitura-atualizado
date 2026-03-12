import React from 'react';
import { useLocation } from 'wouter';
import Header from '../components/Header';
import Footer from '../components/Footer';
import FAQ from '../components/FAQ';
import { Card, Container } from '../shared/components/ui';

interface ServiceCardProps {
  title: string;
  description: string;
  iconSrc: string;
  onClick: () => void;
}

const ServiceCard: React.FC<ServiceCardProps> = ({
  title,
  description,
  iconSrc,
  onClick,
}) => {
  return (
    <div className="relative pt-1">
      {/* Badge circular flutuante */}
      <div className="absolute top-0 left-1/2 transform -translate-x-1/2 -translate-y-1/2 z-10">
        <div className="w-[80px] h-[80px] bg-[#1E2F8A] rounded-full flex items-center justify-center shadow-lg">
          <img
            src={iconSrc}
            alt={`Ícone ${title}`}
            className="w-[48px] h-[48px] object-contain filter brightness-0 invert"
          />
        </div>
      </div>

      {/* Card */}
      <Card
        variant="outlined"
        padding="lg"
        onClick={onClick}
        className="!bg-[#AFCBE3] !pt-[56px] border-2 border-[#AFCBE3] hover:!bg-white hover:border-[var(--color-gray-300)] cursor-pointer transition-all duration-200 transform hover:scale-[1.02] hover:shadow-lg rounded-lg text-center h-full flex flex-col"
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
        <h3 className="text-lg font-bold text-[var(--color-gray-800)] mb-3">
          {title}
        </h3>
        <p className="text-sm text-[var(--color-gray-700)] flex-grow">
          {description}
        </p>
      </Card>
    </div>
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
      iconSrc: '/icon-contribuinte-DJ0lR4rr.png',
    },
    {
      id: 'consulta-debitos-imovel',
      title: 'Consulta de Débitos de Imóvel',
      description:
        'Consulte débitos tributários ou Certidão Negativa de Débitos (CND) vinculados a um imóvel específico',
      iconSrc: '/icon-imovel-BcX79qj5.png',
    },
    {
      id: 'servico-3',
      title: 'Espelho do Imóvel',
      description: 'Consulte informações detalhadas sobre o imóvel',
      iconSrc: '/icon-espelho-Bwdv6Z2k.png',
    },
    // {
    //   id: 'servico-4',
    //   title: 'Andamento de Processo',
    //   description: 'Consulte o andamento de processos administrativos',
    //   iconSrc: '/icon-contribuinte-DJ0lR4rr.png', // Usando o mesmo ícone por enquanto, pode ser substituído quando houver ícone específico
    // },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[var(--color-gray-50)]">
      <Header />
      <main className="flex-1 pt-[140px] md:pt-[150px]">
        {/* Banner com imagem de fundo */}
        <div className="relative w-full overflow-hidden bg-gray-100">
          <img
            src="/iptu_hero_photo.png"
            alt="Araguaína"
            className="w-full h-auto object-contain hero-banner-image"
          />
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

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mb-12">
            {services.map(service => (
              <ServiceCard
                key={service.id}
                title={service.title}
                description={service.description}
                iconSrc={service.iconSrc}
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
