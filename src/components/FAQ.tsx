import { useState } from 'react';

interface FAQItem {
  question: string;
  answer: string;
}

const faqData: FAQItem[] = [
  {
    question: 'Como consultar meus débitos tributários?',
    answer:
      'Para consultar seus débitos, acesse a opção "Consulta de Débitos Tributários" na página inicial, informe seu CPF ou CNPJ e clique em "Consultar". O sistema irá buscar e exibir todos os débitos vinculados ao seu cadastro.',
  },
  {
    question: 'O que é uma DUAM?',
    answer:
      'DUAM significa "Débito Único de Arrecadação Municipal". É um documento que consolida os débitos tributários de um contribuinte, incluindo impostos, taxas e contribuições de melhoria devidos ao município.',
  },
  {
    question: 'Como posso gerar um extrato completo dos meus débitos?',
    answer:
      'Após realizar a consulta de débitos, na página de resultados você encontrará o botão "Gerar Extrato PDF" no topo da tabela. Clique nele para gerar um documento PDF completo com todas as informações dos débitos encontrados.',
  },
  {
    question: 'Como gerar uma Certidão Negativa de Débitos (CND)?',
    answer:
      'Na página de resultados dos débitos, clique no botão "Gerar CND". Uma nova aba será aberta com o sistema do SIG. Siga as instruções exibidas no modal: preencha o CPF/CNPJ, clique em "Pesquisar", depois em "Imprimir certidão", informe a finalidade e confirme.',
  },
  {
    question: 'Posso consultar débitos de um imóvel específico?',
    answer:
      'Sim! Acesse a opção "Consulta de Débitos de Imóvel" na página inicial. Informe o CPF ou CNPJ do proprietário e você poderá visualizar todos os imóveis vinculados e seus respectivos débitos.',
  },
  {
    question: 'O que é o Espelho do Imóvel?',
    answer:
      'O Espelho do Imóvel é um documento que contém todas as informações cadastrais detalhadas de um imóvel, incluindo dados do proprietário, características físicas, valores venais, área construída, entre outras informações relevantes.',
  },
  {
    question: 'Como imprimir uma DUAM específica?',
    answer:
      'Na tabela de débitos, localize a DUAM desejada e clique no botão "Imprimir" ao lado dela. Você pode escolher imprimir uma parcela específica ou todas as parcelas da DUAM. O PDF será gerado e aberto em uma nova aba.',
  },
  {
    question: 'Os débitos pagos aparecem na consulta?',
    answer:
      'Débitos totalmente pagos são automaticamente excluídos da visualização. Apenas débitos pendentes ou parcialmente pagos são exibidos na consulta, facilitando a identificação do que ainda precisa ser quitado.',
  },
  {
    question: 'Posso filtrar os débitos exibidos?',
    answer:
      'Sim! A tabela de débitos oferece vários filtros: por receita, por CCI (Código Cadastral do Imóvel), por intervalo de data de vencimento, e por dados do imóvel (logradouro, bairro, quadra, lote, apartamento). Use os filtros para encontrar rapidamente o que procura.',
  },
  {
    question: 'O que fazer se encontrar um erro na consulta?',
    answer:
      'Se encontrar algum erro, verifique se o CPF/CNPJ foi informado corretamente. Em caso de problemas persistentes, entre em contato através do WhatsApp (botão flutuante) ou procure a Secretaria Municipal da Fazenda da Prefeitura de Araguaína.',
  },
  {
    question: 'Os dados são atualizados em tempo real?',
    answer:
      'Sim, os dados são buscados diretamente do sistema da Prefeitura em tempo real. Cada consulta realiza uma busca atualizada, garantindo que você veja as informações mais recentes disponíveis.',
  },
  {
    question: 'Preciso fazer login para consultar?',
    answer:
      'Não! O sistema permite consultas públicas sem necessidade de cadastro ou login. Basta informar o CPF ou CNPJ para realizar a consulta de débitos e informações cadastrais.',
  },
];

interface FAQItemProps {
  item: FAQItem;
  isOpen: boolean;
  onToggle: () => void;
  index: number;
}

const FAQItemComponent: React.FC<FAQItemProps> = ({
  item,
  isOpen,
  onToggle,
  index,
}) => {
  return (
    <div className="border border-gray-200 rounded-lg mb-3 overflow-hidden transition-all duration-200 hover:shadow-md">
      <button
        onClick={onToggle}
        className="w-full px-6 py-4 text-left flex items-center justify-between bg-white hover:bg-gray-50 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-inset"
        aria-expanded={isOpen}
        aria-controls={`faq-answer-${index}`}
      >
        <span className="font-semibold text-gray-900 pr-4">
          {item.question}
        </span>
        <svg
          className={`w-5 h-5 text-gray-500 flex-shrink-0 transition-transform duration-200 ${
            isOpen ? 'transform rotate-180' : ''
          }`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M19 9l-7 7-7-7"
          />
        </svg>
      </button>
      <div
        id={`faq-answer-${index}`}
        className={`overflow-hidden transition-all duration-300 ease-in-out ${
          isOpen ? 'max-h-96 opacity-100' : 'max-h-0 opacity-0'
        }`}
      >
        <div className="px-6 py-4 bg-gray-50 border-t border-gray-200">
          <p className="text-gray-700 leading-relaxed">{item.answer}</p>
        </div>
      </div>
    </div>
  );
};

const FAQ: React.FC = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  const handleToggle = (index: number) => {
    setOpenIndex(openIndex === index ? null : index);
  };

  return (
    <div className="bg-white rounded-lg shadow-md p-6 md:p-8">
      <div className="mb-6">
        <h2 className="text-2xl md:text-3xl font-bold text-gray-900 mb-2">
          Perguntas Frequentes (FAQ)
        </h2>
        <p className="text-gray-600">
          Encontre respostas para as dúvidas mais comuns sobre o sistema de
          consulta de débitos
        </p>
      </div>

      <div className="space-y-0">
        {faqData.map((item, index) => (
          <FAQItemComponent
            key={index}
            item={item}
            isOpen={openIndex === index}
            onToggle={() => handleToggle(index)}
            index={index}
          />
        ))}
      </div>

      <div className="mt-8 p-4 bg-blue-50 border border-blue-200 rounded-lg">
        <div className="flex items-start gap-3">
          <svg
            className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          </svg>
          <div>
            <p className="text-sm font-semibold text-blue-900 mb-1">
              Ainda tem dúvidas?
            </p>
            <p className="text-sm text-blue-800">
              Entre em contato conosco através do WhatsApp ou procure a
              Secretaria Municipal da Fazenda da Prefeitura de Araguaína.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default FAQ;
