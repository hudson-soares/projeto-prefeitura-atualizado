# Refatoração: Separação de Responsabilidades

## Resumo

Refatoração da página `ConsultaDebitosImovelPage` aplicando o padrão de **Separação de Responsabilidades**, transformando a página em um **orchestrator** sem regras de negócio ou integrações diretas com API.

## Estrutura Criada

### 1. Camada de Serviços (`src/shared/services/`)

#### `api-client.ts`
- Cliente base HTTP centralizado
- Métodos: `getAuthToken()`, `get()`, `post()`, `getBlob()`
- Tratamento de erros padronizado
- Configuração de headers e autenticação

### 2. Módulo de Débitos (`src/modules/debitos/`)

#### `hooks/useConsultaDebitos.ts`
- Hook para consulta de débitos por CCP
- Usado em `ResultsPage` e `LandingPage`
- Gerencia sessionStorage e recarregamento de token

### 3. Módulo de Imóveis (`src/modules/imoveis/`)

#### `services/imoveis.service.ts`
- Service singleton para operações de imóveis
- Métodos:
  - `consultarImovel()`: Busca detalhes de imóvel por CCI
  - `converterImoveisParaDadosImovel()`: Converte tipos de imóveis

#### `hooks/useEspelhoImovel.ts`
- Hook para gerenciar espelho de imóvel
- Usado em `EspelhoImovelPage`
- Gerencia estado de contribuinte e lista de imóveis

### 4. Módulo de Débitos (`src/modules/debitos/`) - Continuação

#### `types.ts`
- Tipos de domínio específicos do módulo
- Interfaces para estado, parâmetros e resultados
- Re-exporta tipos compartilhados (`Debt`, `Taxpayer`, `Imovel`)

#### `services/debitos.service.ts`
- Service singleton para operações de débitos
- Métodos:
  - `gerarToken()`: Autenticação
  - `consultarContribuinte()`: Busca contribuinte por CPF/CNPJ
  - `consultarDebitosPorCCI()`: Busca débitos por CCI
  - `consultarDebitos()`: Busca completa com validações
  - `imprimirDuam()`: Geração de PDF
- Centraliza todas as chamadas de API do domínio

#### `hooks/useConsultaDebitosImovel.ts`
- Hook customizado que gerencia estado e lógica de negócio
- Preparado para migração futura para TanStack Query
- Funções:
  - `consultarContribuinte()`: Consulta contribuinte
  - `consultarDebitos()`: Consulta débitos
  - `clearError()`: Limpa erros
  - `reset()`: Reseta estado
- Retorna estado completo e ações

#### `components/DebitosTable.tsx`
- Componente presentational (wrapper do `DebtTable` existente)
- Recebe props e não faz chamadas diretas à API
- Mantém compatibilidade com componente existente

### 5. Componentes Compartilhados (`src/shared/components/`)

#### `LoadingState.tsx`
- Componente padronizado para estado de carregamento
- Props: `message`, `size`

#### `ErrorState.tsx`
- Componente padronizado para exibição de erros
- Props: `message`, `onRetry`, `onClose`

#### `EmptyState.tsx`
- Componente padronizado para estado vazio
- Props: `title`, `message`, `icon`

## Páginas Refatoradas

### `ConsultaDebitosImovelPage.tsx`

**Antes:**
- ❌ Chamadas diretas à API (`gerarToken`, `consultarContribuinte`, `consultarDebitosPorCCI`)
- ❌ Gerenciamento de estado local com múltiplos `useState`
- ❌ Lógica de negócio misturada com UI
- ❌ Tratamento de erros inline

**Depois:**
- ✅ Usa hook `useConsultaDebitosImovel` para toda lógica
- ✅ Apenas orquestra componentes e handlers
- ✅ Estados padronizados (LoadingState, ErrorState, EmptyState)
- ✅ Sem chamadas diretas à API
- ✅ Código limpo e fácil de testar

### `EspelhoImovelPage.tsx`

**Antes:**
- ❌ Chamadas diretas à API (`gerarToken`, `consultarContribuinte`, `consultarImovel`)
- ❌ Lógica de conversão de imóveis inline
- ❌ Gerenciamento de estado local

**Depois:**
- ✅ Usa hook `useEspelhoImovel` para toda lógica
- ✅ Service de imóveis centraliza conversões
- ✅ Apenas orquestra componentes

### `ResultsPage.tsx`

**Antes:**
- ❌ Chamadas diretas à API (`gerarToken`, `consultarDebitos`)
- ❌ Lógica complexa de sessionStorage inline
- ❌ Tratamento de token expirado inline

**Depois:**
- ✅ Usa hook `useConsultaDebitos` para toda lógica
- ✅ Gerenciamento de sessionStorage no hook
- ✅ Recarregamento automático de token

### `LandingPage.tsx`

**Antes:**
- ❌ Chamadas diretas à API (`gerarToken`, `consultarContribuinte`)
- ❌ Gerenciamento de sessionStorage inline
- ❌ Lógica de navegação misturada

**Depois:**
- ✅ Usa hook `useConsultaDebitos` para toda lógica
- ✅ Apenas orquestra componentes e navegação
- ✅ Código limpo e focado em UI

## Fluxo de Dados

```
ConsultaDebitosImovelPage (Orchestrator)
    ↓
useConsultaDebitosImovel (Hook - Lógica de Negócio)
    ↓
DebitosService (Service - Integrações API)
    ↓
ApiClient (Cliente HTTP Base)
    ↓
API Externa
```

## Benefícios

1. **Separação de Responsabilidades**: Cada camada tem uma responsabilidade única
2. **Testabilidade**: Services e hooks podem ser testados isoladamente
3. **Reutilização**: Services podem ser usados em outras páginas
4. **Manutenibilidade**: Mudanças na API afetam apenas o service
5. **Escalabilidade**: Fácil adicionar novos módulos seguindo o mesmo padrão
6. **Preparado para TanStack Query**: Hook pode ser migrado facilmente

## Checklist de Validação

- [x] Página não faz chamadas diretas à API
- [x] Services criados e centralizados
- [x] Hook customizado gerencia estado e lógica
- [x] Componentes de estado padronizados
- [x] Tipos de domínio definidos
- [x] Build sem erros
- [x] Linter sem erros
- [x] Funcionalidade preservada

## Próximos Passos (Opcional)

1. ~~**Migrar outras páginas** para o mesmo padrão:~~
   - ~~`EspelhoImovelPage.tsx`~~ ✅ **CONCLUÍDO**
   - ~~`ResultsPage.tsx`~~ ✅ **CONCLUÍDO**
   - ~~`LandingPage.tsx`~~ ✅ **CONCLUÍDO**

2. **Refatorar `DebtTable.tsx`**:
   - Remover chamada direta a `imprimirDuam`
   - Receber callback via props
   - Ou criar service específico para impressão

3. **Adicionar TanStack Query**:
   - Instalar `@tanstack/react-query`
   - Migrar hook para usar `useQuery` e `useMutation`
   - Benefícios: cache, refetch automático, etc.

4. **Testes**:
   - Unit tests para services
   - Integration tests para hooks
   - Component tests para páginas

## Arquivos Criados/Modificados

### Criados:
- `src/shared/services/api-client.ts`
- `src/shared/components/LoadingState.tsx`
- `src/shared/components/ErrorState.tsx`
- `src/shared/components/EmptyState.tsx`
- `src/modules/debitos/types.ts`
- `src/modules/debitos/services/debitos.service.ts`
- `src/modules/debitos/hooks/useConsultaDebitosImovel.ts`
- `src/modules/debitos/hooks/useConsultaDebitos.ts`
- `src/modules/debitos/components/DebitosTable.tsx`
- `src/modules/imoveis/services/imoveis.service.ts`
- `src/modules/imoveis/hooks/useEspelhoImovel.ts`

### Modificados:
- `src/pages/ConsultaDebitosImovelPage.tsx` (refatorado completamente)
- `src/pages/EspelhoImovelPage.tsx` (refatorado completamente)
- `src/pages/ResultsPage.tsx` (refatorado completamente)
- `src/pages/LandingPage.tsx` (refatorado completamente)

## Notas Técnicas

- O componente `DebtTable` ainda usa `imprimirDuam` diretamente de `lib/api`. Isso foi mantido para não quebrar outras páginas que o utilizam. Em uma refatoração futura, pode ser migrado para usar o service.
- O hook está preparado para migração para TanStack Query, mas usa React state + async por enquanto.
- Todos os tipos estão fortemente tipados com TypeScript.

