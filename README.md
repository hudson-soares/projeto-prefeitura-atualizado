# Portal do Contribuinte - Município de Araguaína

Sistema web para consulta de débitos tributários, informações de contribuintes e espelho de imóveis do Município de Araguaína-TO.

## 📋 Índice

- [Sobre o Projeto](#sobre-o-projeto)
- [Funcionalidades](#funcionalidades)
- [Tecnologias Utilizadas](#tecnologias-utilizadas)
- [Pré-requisitos](#pré-requisitos)
- [Instalação](#instalação)
- [Configuração](#configuração)
- [Como Usar](#como-usar)
- [Estrutura do Projeto](#estrutura-do-projeto)
- [Scripts Disponíveis](#scripts-disponíveis)
- [Variáveis de Ambiente](#variáveis-de-ambiente)
- [API e Endpoints](#api-e-endpoints)
- [Desenvolvimento](#desenvolvimento)

## 🎯 Sobre o Projeto

O Portal do Contribuinte é uma aplicação web desenvolvida para facilitar o acesso dos cidadãos às informações fiscais e tributárias do Município de Araguaína. O sistema permite consultar débitos tributários, informações de contribuintes e dados de imóveis de forma simples e intuitiva.

## ✨ Funcionalidades

### 1. Consulta de Débitos Tributários

- Consulta de débitos por CPF/CNPJ
- Visualização detalhada de DUAMs (Débitos Únicos de Arrecadação Municipal)
- Filtros avançados:
  - Por receita
  - Por CCI (Código Cadastral do Imóvel)
  - Por intervalo de data de vencimento
  - Por dados do imóvel (logradouro, bairro, quadra, lote, apartamento)
- Geração de extrato em PDF com todas as informações
- Exclusão automática de débitos totalmente pagos
- Cálculo de totais considerando filtros aplicados

### 2. Espelho do Imóvel

- Consulta de informações detalhadas do imóvel por CPF/CNPJ
- Visualização de dados cadastrais do imóvel
- Detalhes completos do imóvel via API
- Geração de PDF com todas as informações do imóvel

### 3. Outros Serviços

- Emissão de Certidões
- Andamento de Processo
- Consulta de Alvarás
- Consulta de Taxas

## 🛠 Tecnologias Utilizadas

- **React 19.2.3** - Biblioteca JavaScript para construção de interfaces
- **TypeScript 5.8.2** - Superset do JavaScript com tipagem estática
- **Vite 6.2.0** - Build tool e dev server
- **Tailwind CSS** - Framework CSS utilitário
- **jsPDF 3.0.4** - Biblioteca para geração de PDFs
- **html2canvas 1.4.1** - Captura de elementos HTML como imagens

## 📦 Pré-requisitos

Antes de começar, certifique-se de ter instalado:

- **Node.js** (versão 18 ou superior)
- **npm** ou **yarn** (gerenciador de pacotes)
- Credenciais de acesso à API do Município de Araguaína

## 🚀 Instalação

1. Clone o repositório:

```bash
git clone <url-do-repositorio>
cd araguaína-tax-debt-consultant
```

2. Instale as dependências:

```bash
npm install
```

3. Configure as variáveis de ambiente (veja seção [Configuração](#configuração))

4. Inicie o servidor de desenvolvimento:

```bash
npm run dev
```

5. Acesse a aplicação em `http://localhost:3000`

## ⚙️ Configuração

### Variáveis de Ambiente

Crie um arquivo `.env` na raiz do projeto com as seguintes variáveis:

```env
VITE_API_USERNAME=seu_usuario
VITE_API_SENHA=sua_senha
```

**⚠️ Importante:**

- O arquivo `.env` não deve ser commitado no repositório (já está no `.gitignore`)
- Use o arquivo `.env.example` como referência
- As credenciais são necessárias para autenticação na API

### Estrutura do arquivo .env

```env
# Credenciais da API
VITE_API_USERNAME=HUDSON
VITE_API_SENHA=01554583101
```

## 📖 Como Usar

### Consulta de Débitos Tributários

1. Na tela inicial, clique em **"Consulta de Débitos Tributários"**
2. Digite o CPF ou CNPJ (com ou sem máscara)
3. Clique em **"Consultar"**
4. Visualize os dados do contribuinte e os débitos encontrados
5. Use os filtros para refinar a busca:
   - Filtrar por Receita
   - Filtrar por CCI (dropdown)
   - Filtrar por Data de Vencimento (intervalo)
   - Filtrar por dados do imóvel
6. Para gerar um extrato em PDF, clique em **"Gerar Extrato PDF"**

### Espelho do Imóvel

1. Na tela inicial, clique em **"Espelho do Imóvel"**
2. Digite o CPF ou CNPJ do proprietário
3. Clique em **"Consultar"**
4. Visualize os dados do contribuinte e a lista de imóveis
5. Para ver detalhes completos, clique em **"Detalhes do imóvel"**
6. Para gerar PDF, clique em **"Gerar PDF"**

## 📁 Estrutura do Projeto

```
araguaína-tax-debt-consultant/
├── src/
│   ├── components/          # Componentes React reutilizáveis
│   │   ├── DebtTable.tsx    # Tabela de débitos e filtros
│   │   ├── SearchForm.tsx   # Formulário de busca
│   │   ├── TaxpayerInfo.tsx # Informações do contribuinte
│   │   ├── ImovelInfo.tsx   # Informações do imóvel
│   │   ├── ImoveisList.tsx  # Lista de imóveis
│   │   ├── ImovelSelectionGrid.tsx # Grid de seleção de imóveis
│   │   ├── Header.tsx       # Cabeçalho da aplicação
│   │   ├── Footer.tsx       # Rodapé da aplicação
│   │   ├── ErrorMessage.tsx # Mensagens de erro
│   │   ├── FAQ.tsx          # Seção de perguntas frequentes
│   │   ├── FloatingButtons.tsx # Botões flutuantes (WhatsApp, scroll)
│   │   ├── InstructionsSection.tsx # Seção "Como Funciona"
│   │   ├── Toast.tsx        # Componente de notificação
│   │   └── ToastContainer.tsx # Container de notificações
│   ├── pages/               # Páginas da aplicação
│   │   ├── LandingPage.tsx  # Página inicial (consulta contribuinte)
│   │   ├── ResultsPage.tsx  # Página de resultados
│   │   ├── ConsultaDebitosImovelPage.tsx # Consulta débitos por imóvel
│   │   ├── EspelhoImovelPage.tsx # Espelho do imóvel
│   │   ├── HomePage.tsx     # Homepage
│   │   └── not-found.tsx    # Página 404
│   ├── lib/                 # Bibliotecas e utilitários
│   │   ├── api.ts          # Funções de API
│   │   └── constants.ts    # Constantes da aplicação
│   ├── types/               # Definições de tipos TypeScript
│   │   ├── index.ts        # Tipos principais
│   │   └── toast.ts        # Tipos de toast
│   ├── contexts/            # Contextos React
│   │   └── ToastContext.tsx # Contexto de notificações
│   ├── hooks/               # Custom hooks
│   │   └── useToast.ts     # Hook para notificações
│   └── App.tsx              # Componente principal
├── public/                  # Arquivos estáticos
│   └── logo-araguaina.png  # Logo da prefeitura
├── legacy-root-structure/   # Estrutura antiga (arquivada)
├── index.tsx                # Ponto de entrada
├── index.html               # HTML principal
├── vite.config.ts           # Configuração do Vite
├── tsconfig.json            # Configuração do TypeScript
├── .eslintrc.cjs            # Configuração do ESLint
├── .prettierrc              # Configuração do Prettier
├── .prettierignore          # Arquivos ignorados pelo Prettier
├── .env                     # Variáveis de ambiente (não commitado)
└── package.json             # Dependências e scripts
```

## 📜 Scripts Disponíveis

### `npm run dev`

Inicia o servidor de desenvolvimento na porta 3000.

### `npm run build`

Gera a build de produção na pasta `dist/`.

### `npm run preview`

Visualiza a build de produção localmente.

### `npm run lint`

Executa o ESLint para verificar problemas de código.

### `npm run lint:fix`

Executa o ESLint e corrige automaticamente os problemas possíveis.

### `npm run format`

Formata todos os arquivos com Prettier.

### `npm run format:check`

Verifica se os arquivos estão formatados corretamente.

## 🔐 Variáveis de Ambiente

| Variável            | Descrição                        | Obrigatória |
| ------------------- | -------------------------------- | ----------- |
| `VITE_API_USERNAME` | Usuário para autenticação na API | Sim         |
| `VITE_API_SENHA`    | Senha para autenticação na API   | Sim         |

## 🌐 API e Endpoints

O sistema se conecta à API do Município de Araguaína através dos seguintes endpoints:

### Base URL

```
https://araguaina.prodataweb.inf.br/sigintegracaorest
```

### Endpoints Disponíveis

1. **Autenticação**
   - `POST /auth` - Autenticação e obtenção de token

2. **Consulta de Contribuinte**
   - `GET /arrecadacao/consultaContribuinte` - Consulta dados do contribuinte por CPF/CNPJ

3. **Consulta de Débitos**
   - `GET /arrecadacao/consultaDuams` - Consulta DUAMs do contribuinte

4. **Consulta Imobiliária**
   - `GET /arrecadacao/consultaImobiliaria` - Consulta dados detalhados do imóvel por CCI

5. **Impressão de DUAM**
   - `GET /arrecadacao/imprimirDuam` - Gera documento de impressão do DUAM

## 🔧 Desenvolvimento

### Validações Implementadas

- **CPF/CNPJ**: Validação de formato e dígitos verificadores
- **Máscaras**: Remoção automática de máscaras antes da consulta
- **Campos obrigatórios**: Validação de campos antes do envio

### Funcionalidades de PDF

- Geração de PDFs com jsPDF
- Cabeçalho personalizado com logo da prefeitura
- Dados do contribuinte formatados
- Tabelas responsivas com paginação automática
- Totais calculados por coluna
- Agrupamento de débitos por imóvel

### Filtros Disponíveis

- **Receita**: Filtro por tipo de receita
- **CCI**: Dropdown com CCIs disponíveis
- **Data de Vencimento**: Intervalo de datas (início e fim)
- **Dados do Imóvel**: Logradouro, Bairro, Quadra, Lote, Apartamento

## 📝 Notas Importantes

- O sistema filtra automaticamente DUAMs totalmente pagos (`flagPagamentoTotal = 1`)
- Parcelas com `flagPagamento = 1` não exibem a parcela 0
- Os totais são calculados considerando os filtros aplicados
- O PDF gerado inclui todas as informações do contribuinte e débitos/imóveis

## 🤝 Contribuindo

1. Faça um fork do projeto
2. Crie uma branch para sua feature (`git checkout -b feature/AmazingFeature`)
3. Commit suas mudanças (`git commit -m 'Add some AmazingFeature'`)
4. Push para a branch (`git push origin feature/AmazingFeature`)
5. Abra um Pull Request

## 📄 Licença

Este projeto é propriedade do Município de Araguaína-TO.

## 👥 Contato

Para dúvidas ou suporte, entre em contato com a Secretaria Municipal da Fazenda.

---

**Desenvolvido para o Município de Araguaína-TO** 🏛️
