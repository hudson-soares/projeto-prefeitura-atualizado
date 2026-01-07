import React from 'react';

interface ServiceCardProps {
  title: string;
  description: string;
  icon: React.ReactNode;
  onClick: () => void;
  color?: 'blue' | 'green' | 'purple' | 'orange' | 'red';
}

const ServiceCard: React.FC<ServiceCardProps> = ({ title, description, icon, onClick, color = 'blue' }) => {
  const colorClasses = {
    blue: 'bg-blue-50 border-blue-200 hover:bg-blue-100 hover:border-blue-300',
    green: 'bg-green-50 border-green-200 hover:bg-green-100 hover:border-green-300',
    purple: 'bg-purple-50 border-purple-200 hover:bg-purple-100 hover:border-purple-300',
    orange: 'bg-orange-50 border-orange-200 hover:bg-orange-100 hover:border-orange-300',
    red: 'bg-red-50 border-red-200 hover:bg-red-100 hover:border-red-300',
  };

  const iconColorClasses = {
    blue: 'text-blue-600',
    green: 'text-green-600',
    purple: 'text-purple-600',
    orange: 'text-orange-600',
    red: 'text-red-600',
  };

  return (
    <div
      onClick={onClick}
      className={`${colorClasses[color]} border-2 rounded-lg p-6 cursor-pointer transition-all duration-200 transform hover:scale-105 hover:shadow-lg`}
    >
      <div className={`${iconColorClasses[color]} mb-4`}>
        {icon}
      </div>
      <h3 className="text-lg font-bold text-gray-800 mb-2">{title}</h3>
      <p className="text-sm text-gray-600">{description}</p>
    </div>
  );
};

interface HomePageProps {
  onNavigateToService: (service: string) => void;
}

const HomePage: React.FC<HomePageProps> = ({ onNavigateToService }) => {
  const services = [
    {
      id: 'consulta-debitos',
      title: 'Consulta de Débitos Tributários',
      description: 'Consulte débitos tributários, DUAMs e informações de contribuintes',
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" className="h-12 w-12" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
        </svg>
      ),
      color: 'blue' as const,
    },
    {
      id: 'consulta-debitos-imovel',
      title: 'Consulta de Débitos de Imóvel',
      description: 'Consulte débitos tributários vinculados a um imóvel específico',
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" className="h-12 w-12" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
        </svg>
      ),
      color: 'blue' as const,
    },
    {
      id: 'servico-2',
      title: 'Emissão de Certidões',
      description: 'Solicite e emita certidões negativas e positivas',
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" className="h-12 w-12" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      ),
      color: 'green' as const,
    },
    {
      id: 'servico-3',
      title: 'Espelho do Imóvel',
      description: 'Consulte informações detalhadas sobre o imóvel',
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" className="h-12 w-12" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
        </svg>
      ),
      color: 'purple' as const,
    },
    {
      id: 'servico-4',
      title: 'Andamento de Processo',
      description: 'Consulte o andamento de processos administrativos',
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" className="h-12 w-12" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
        </svg>
      ),
      color: 'orange' as const,
    },
    {
      id: 'servico-5',
      title: 'Consulta de Alvarás',
      description: 'Consulte informações sobre alvarás de funcionamento',
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" className="h-12 w-12" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
        </svg>
      ),
      color: 'red' as const,
    },
    {
      id: 'servico-6',
      title: 'Consulta de Taxas',
      description: 'Consulte informações sobre taxas municipais',
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" className="h-12 w-12" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      ),
      color: 'green' as const,
    },
  ];

  return (
    <div className="min-h-screen bg-gray-100">
      <div className="container mx-auto px-4 py-12">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-gray-800 mb-4">
            Serviços Municipais
          </h1>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto">
            Acesse os serviços disponíveis da Prefeitura Municipal de Araguaína
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {services.map((service) => (
            <ServiceCard
              key={service.id}
              title={service.title}
              description={service.description}
              icon={service.icon}
              color={service.color}
              onClick={() => onNavigateToService(service.id)}
            />
          ))}
        </div>

        <div className="mt-12 text-center">
          <p className="text-sm text-gray-500">
            Selecione um serviço acima para começar
          </p>
        </div>
      </div>
    </div>
  );
};

export default HomePage;

