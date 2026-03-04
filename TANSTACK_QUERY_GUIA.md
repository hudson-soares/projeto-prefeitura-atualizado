# 📚 Guia: TanStack Query (React Query) - Como Funciona no Projeto IPTU9

## 📋 Visão Geral

O **TanStack Query** (anteriormente React Query) é uma biblioteca poderosa para gerenciar estado servidor, cache de requisições e sincronização de dados em aplicações React. No projeto IPTU9, ele é usado para:

- ✅ Cache automático de requisições API
- ✅ Gerenciamento automático de estados de loading/error
- ✅ Refetch automático quando necessário
- ✅ Invalidação inteligente de cache
- ✅ Redução de requisições duplicadas

---

## 🏗️ Arquitetura no Projeto IPTU9

### 1. **Configuração do QueryClient** (`lib/queryClient.ts`)

```typescript
import { QueryClient, QueryFunction } from '@tanstack/react-query';

// Função genérica para requisições GET
export const getQueryFn: <T>(options: {
  on401: 'returnNull' | 'throw';
}) => QueryFunction<T> =
  ({ on401: unauthorizedBehavior }) =>
  async ({ queryKey }) => {
    const url = queryKey.join('/') as string;
    const fullUrl = url.startsWith('/') ? `${API_BASE_URL}${url}` : url;

    const res = await fetch(fullUrl, {
      credentials: 'include',
      signal: controller.signal,
    });

    if (unauthorizedBehavior === 'returnNull' && res.status === 401) {
      return null;
    }

    await throwIfResNotOk(res);
    const data = await res.json();
    return data;
  };

// Instância do QueryClient com configurações padrão
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      queryFn: getQueryFn({ on401: 'throw' }),
      refetchInterval: false, // Não refaz requisições automaticamente
      refetchOnWindowFocus: false, // Não refaz ao focar na janela
      staleTime: Infinity, // Dados nunca ficam "stale" (sempre frescos)
      retry: false, // Não tenta novamente em caso de erro
    },
    mutations: {
      retry: false, // Mutations não tentam novamente
    },
  },
});
```

**Características importantes:**

- `staleTime: Infinity` - Os dados nunca são considerados "antigos", então não há refetch automático
- `retry: false` - Não tenta novamente em caso de erro (útil para APIs que já têm tratamento próprio)
- `refetchOnWindowFocus: false` - Não refaz requisições quando o usuário volta para a aba

### 2. **Provider no App** (`App.tsx`)

```typescript
import { QueryClientProvider } from "@tanstack/react-query";
import { queryClient } from "./lib/queryClient";

function App() {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <Router />
      </QueryClientProvider>
    </ErrorBoundary>
  );
}
```

O `QueryClientProvider` envolve toda a aplicação, permitindo que qualquer componente use hooks do TanStack Query.

---

## 🎯 Como Usar: Exemplos Práticos

### **Exemplo 1: useQuery - Buscar Dados (GET)**

```typescript
import { useQuery } from "@tanstack/react-query";

function WhatsAppButton() {
  // useQuery automaticamente:
  // - Faz a requisição GET para "/api/settings/whatsapp"
  // - Cacheia o resultado
  // - Gerencia estados de loading/error
  // - Retorna { data, isLoading, error, refetch }

  const { data, isLoading, error } = useQuery<{ whatsappNumber: string }>({
    queryKey: ["/api/settings/whatsapp"],
    // queryFn é opcional - usa o getQueryFn padrão configurado
  });

  if (isLoading) return <div>Carregando...</div>;
  if (error) return <div>Erro: {error.message}</div>;

  return <div>WhatsApp: {data?.whatsappNumber}</div>;
}
```

**Como funciona:**

- `queryKey` é usado como identificador único do cache
- A URL é construída automaticamente a partir do `queryKey`
- O resultado é cacheado automaticamente
- Se outro componente usar a mesma `queryKey`, recebe os dados do cache (sem nova requisição)

### **Exemplo 2: useMutation - Enviar Dados (POST/PUT/DELETE)**

```typescript
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "./lib/queryClient";

function SaveSettings() {
  const saveMutation = useMutation({
    mutationFn: async (data: { whatsappNumber: string; password: string }) => {
      // Função que faz a requisição POST
      const response = await apiRequest("POST", "/api/master/settings/whatsapp", data);
      return response.json();
    },
    onSuccess: () => {
      // Executado quando a mutation é bem-sucedida
      toast({
        title: "Configuração salva",
        description: "O número do WhatsApp foi atualizado com sucesso.",
      });
      // Invalidar cache para forçar refetch
      queryClient.invalidateQueries({ queryKey: ["/api/settings/whatsapp"] });
    },
    onError: (error: any) => {
      // Executado quando há erro
      toast({
        title: "Erro ao salvar",
        description: error.message || "Verifique a senha de administrador.",
        variant: "destructive",
      });
    },
  });

  const handleSave = () => {
    saveMutation.mutate({
      whatsappNumber: "63912345678",
      password: "senha123",
    });
  };

  return (
    <button
      onClick={handleSave}
      disabled={saveMutation.isPending}
    >
      {saveMutation.isPending ? "Salvando..." : "Salvar"}
    </button>
  );
}
```

**Estados disponíveis:**

- `isPending` - Mutation em andamento
- `isSuccess` - Mutation concluída com sucesso
- `isError` - Mutation falhou
- `data` - Dados retornados pela mutation
- `error` - Erro ocorrido

---

## 🔄 Diferenças: Projeto Atual vs IPTU9

### **Projeto Atual (Sem TanStack Query)**

```typescript
// LandingPage.tsx
const [isSearching, setIsSearching] = useState(false);
const [error, setError] = useState<string | null>(null);

const handleSearch = async (cpfCnpj: string) => {
  setIsSearching(true);
  setError(null);

  try {
    const authToken = await gerarToken();
    const taxpayerData = await consultarContribuinte(cpfCnpj, authToken);
    // ... salvar no sessionStorage
  } catch (err: any) {
    setError(err.message);
  } finally {
    setIsSearching(false);
  }
};
```

**Problemas:**

- ❌ Gerenciamento manual de loading/error em cada componente
- ❌ Sem cache - mesma requisição é feita múltiplas vezes
- ❌ Sem invalidação automática de cache
- ❌ Código repetitivo (try/catch em todo lugar)

### **Com TanStack Query (Como no IPTU9)**

```typescript
// LandingPage.tsx
const { data, isLoading, error, refetch } = useQuery({
  queryKey: ['contribuinte', cpfCnpj],
  queryFn: async () => {
    const authToken = await gerarToken();
    return await consultarContribuinte(cpfCnpj, authToken);
  },
  enabled: !!cpfCnpj, // Só executa se cpfCnpj existir
});

// Estados automáticos:
// - isLoading: true enquanto carrega
// - error: erro se houver
// - data: dados do contribuinte
// - refetch: função para buscar novamente
```

**Vantagens:**

- ✅ Estados de loading/error gerenciados automaticamente
- ✅ Cache automático - mesma requisição não é refeita
- ✅ Invalidação inteligente de cache
- ✅ Código mais limpo e declarativo
- ✅ Refetch automático quando necessário

---

## 🚀 Como Implementar no Projeto Atual

### **Passo 1: Instalar Dependência**

```bash
npm install @tanstack/react-query
```

### **Passo 2: Criar `src/lib/queryClient.ts`**

```typescript
import { QueryClient, QueryFunction } from '@tanstack/react-query';

const API_BASE_URL = import.meta.env.VITE_API_URL || '';

async function throwIfResNotOk(res: Response) {
  if (!res.ok) {
    const text = (await res.text()) || res.statusText;
    throw new Error(`${res.status}: ${text}`);
  }
}

// Função genérica para requisições GET
export const getQueryFn: <T>(options: {
  on401: 'returnNull' | 'throw';
}) => QueryFunction<T> =
  ({ on401: unauthorizedBehavior }) =>
  async ({ queryKey }) => {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 120000);

    const url = queryKey.join('/') as string;
    const fullUrl = url.startsWith('/') ? `${API_BASE_URL}${url}` : url;

    try {
      const res = await fetch(fullUrl, {
        credentials: 'include',
        signal: controller.signal,
      });

      if (unauthorizedBehavior === 'returnNull' && res.status === 401) {
        clearTimeout(timeoutId);
        return null;
      }

      await throwIfResNotOk(res);
      const data = await res.json();
      clearTimeout(timeoutId);
      return data;
    } catch (err) {
      clearTimeout(timeoutId);
      throw err;
    }
  };

// Função para requisições POST/PUT/DELETE
export async function apiRequest(
  method: string,
  url: string,
  data?: unknown
): Promise<Response> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 120000);

  const fullUrl = url.startsWith('/') ? `${API_BASE_URL}${url}` : url;

  try {
    const res = await fetch(fullUrl, {
      method,
      headers: data ? { 'Content-Type': 'application/json' } : {},
      body: data ? JSON.stringify(data) : undefined,
      credentials: 'include',
      signal: controller.signal,
    });

    clearTimeout(timeoutId);
    await throwIfResNotOk(res);
    return res;
  } catch (err) {
    clearTimeout(timeoutId);
    throw err;
  }
}

// Instância do QueryClient
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      queryFn: getQueryFn({ on401: 'throw' }),
      refetchInterval: false,
      refetchOnWindowFocus: false,
      staleTime: Infinity,
      retry: false,
    },
    mutations: {
      retry: false,
    },
  },
});
```

### **Passo 3: Adicionar Provider no `App.tsx`**

```typescript
import { QueryClientProvider } from "@tanstack/react-query";
import { queryClient } from "./lib/queryClient";

function App() {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <ToastProvider>
          <Router />
          <FloatingButtons />
          <ToastContainer />
        </ToastProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}
```

### **Passo 4: Criar Hooks Customizados**

```typescript
// src/hooks/useTaxpayer.ts
import { useQuery } from '@tanstack/react-query';
import { gerarToken, consultarContribuinte } from '../lib/api';

export function useTaxpayer(cpfCnpj: string | null) {
  return useQuery({
    queryKey: ['contribuinte', cpfCnpj],
    queryFn: async () => {
      if (!cpfCnpj) return null;
      const authToken = await gerarToken();
      return await consultarContribuinte(cpfCnpj, authToken);
    },
    enabled: !!cpfCnpj, // Só executa se cpfCnpj existir
    staleTime: Infinity, // Dados nunca ficam "antigos"
  });
}
```

```typescript
// src/hooks/useDebts.ts
import { useQuery } from '@tanstack/react-query';
import { consultarDebitos } from '../lib/api';

export function useDebts(ccp: number | null, token: string | null) {
  return useQuery({
    queryKey: ['debitos', ccp],
    queryFn: async () => {
      if (!ccp || !token) return null;
      return await consultarDebitos(ccp, token);
    },
    enabled: !!ccp && !!token,
    staleTime: Infinity,
  });
}
```

### **Passo 5: Usar nos Componentes**

```typescript
// LandingPage.tsx (antes)
const [isSearching, setIsSearching] = useState(false);
const [error, setError] = useState<string | null>(null);

const handleSearch = async (cpfCnpj: string) => {
  setIsSearching(true);
  // ... código manual
};

// LandingPage.tsx (depois)
import { useTaxpayer } from '../hooks/useTaxpayer';

const [cpfCnpj, setCpfCnpj] = useState<string | null>(null);
const { data: taxpayer, isLoading, error } = useTaxpayer(cpfCnpj);

const handleSearch = (cpfCnpj: string) => {
  setCpfCnpj(cpfCnpj); // TanStack Query faz o resto automaticamente
};
```

---

## 📊 Benefícios do TanStack Query

### **1. Cache Automático**

```typescript
// Componente A
const { data } = useQuery({ queryKey: ['contribuinte', '123'] });
// Faz requisição para API

// Componente B (mesma página ou outra)
const { data } = useQuery({ queryKey: ['contribuinte', '123'] });
// NÃO faz nova requisição - usa cache!
```

### **2. Estados Automáticos**

```typescript
const {
  data,           // Dados retornados
  isLoading,       // true enquanto carrega
  isError,         // true se houver erro
  error,           // Objeto de erro
  isSuccess,       // true quando concluído com sucesso
  refetch,         // Função para buscar novamente
  isFetching,      // true durante qualquer fetch (incluindo refetch)
} = useQuery({ ... });
```

### **3. Invalidação de Cache**

```typescript
// Após uma mutation, invalidar cache para forçar refetch
const saveMutation = useMutation({
  mutationFn: async data => {
    await apiRequest('POST', '/api/save', data);
  },
  onSuccess: () => {
    // Invalidar todas as queries de "contribuinte"
    queryClient.invalidateQueries({ queryKey: ['contribuinte'] });
  },
});
```

### **4. Queries Dependentes**

```typescript
// Query 2 só executa quando Query 1 for bem-sucedida
const { data: taxpayer } = useTaxpayer(cpfCnpj);
const { data: debts } = useDebts(taxpayer?.ccp, token, {
  enabled: !!taxpayer?.ccp, // Só executa se taxpayer existir
});
```

---

## 🎯 Casos de Uso no Projeto Atual

### **1. Consulta de Contribuinte**

**Antes:**

```typescript
const [loading, setLoading] = useState(false);
const [taxpayer, setTaxpayer] = useState<Taxpayer | null>(null);

const handleSearch = async (cpfCnpj: string) => {
  setLoading(true);
  try {
    const token = await gerarToken();
    const data = await consultarContribuinte(cpfCnpj, token);
    setTaxpayer(data);
  } catch (err) {
    // tratamento de erro
  } finally {
    setLoading(false);
  }
};
```

**Depois:**

```typescript
const [cpfCnpj, setCpfCnpj] = useState<string | null>(null);
const { data: taxpayer, isLoading, error } = useTaxpayer(cpfCnpj);

// Busca automática quando cpfCnpj muda
```

### **2. Consulta de Débitos**

**Antes:**

```typescript
const [debts, setDebts] = useState<Debt[]>([]);
const [loadingDebts, setLoadingDebts] = useState(false);

useEffect(() => {
  if (taxpayer?.ccp && token) {
    setLoadingDebts(true);
    consultarDebitos(taxpayer.ccp, token)
      .then(setDebts)
      .catch(handleError)
      .finally(() => setLoadingDebts(false));
  }
}, [taxpayer?.ccp, token]);
```

**Depois:**

```typescript
const { data: debts, isLoading: loadingDebts } = useDebts(
  taxpayer?.ccp || null,
  token
);
// Busca automática quando taxpayer.ccp ou token mudam
```

---

## ⚠️ Considerações Importantes

### **1. Adaptação da API Atual**

O projeto atual usa funções como `gerarToken()` e `consultarContribuinte()` que precisam ser adaptadas para trabalhar com TanStack Query. Duas opções:

**Opção A:** Manter funções existentes e usar dentro de `queryFn`

```typescript
queryFn: async () => {
  const token = await gerarToken();
  return await consultarContribuinte(cpfCnpj, token);
};
```

**Opção B:** Refatorar para usar `apiRequest` do queryClient

```typescript
// Criar endpoints que usam apiRequest diretamente
```

### **2. SessionStorage vs Cache**

O projeto atual usa `sessionStorage` para persistir dados entre páginas. Com TanStack Query:

- O cache é em memória (perde ao recarregar)
- Para persistir, pode usar `persistQueryClient` ou manter sessionStorage para dados críticos

### **3. Token Management**

O projeto atual gera token a cada requisição. Com TanStack Query:

- Pode cachear o token também
- Ou gerar token dentro de cada `queryFn`

---

## 📚 Recursos Adicionais

- [Documentação Oficial TanStack Query](https://tanstack.com/query/latest)
- [Guia de Migração](https://tanstack.com/query/latest/docs/react/guides/migrating-to-react-query-4)
- [Exemplos Práticos](https://tanstack.com/query/latest/docs/react/examples/react/basic)

---

**Última atualização:** Janeiro 2025
