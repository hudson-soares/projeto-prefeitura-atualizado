# 📚 Guia: React Hook Form + Zod - Como Funciona e Benefícios

## 📋 Visão Geral

**React Hook Form** é uma biblioteca performática para gerenciar formulários em React, enquanto **Zod** é uma biblioteca de validação TypeScript-first. Juntos, eles oferecem:

- ✅ Validação declarativa e type-safe
- ✅ Performance otimizada (menos re-renders)
- ✅ Mensagens de erro automáticas
- ✅ Integração perfeita com TypeScript
- ✅ Validação em tempo real ou no submit
- ✅ Menos código boilerplate

---

## 🏗️ Arquitetura no Projeto IPTU9

### **1. Estrutura Preparada**

O projeto IPTU9 tem React Hook Form e Zod instalados, com componentes UI preparados para integração:

**Dependências instaladas:**

```json
{
  "react-hook-form": "^7.55.0",
  "zod": "^3.24.2",
  "@hookform/resolvers": "^3.10.0"
}
```

**Componente de Formulário (`components/ui/form.tsx`):**

- Integração com React Hook Form via `FormProvider`
- Componentes: `Form`, `FormField`, `FormItem`, `FormLabel`, `FormControl`, `FormMessage`
- Integração com Radix UI para acessibilidade
- Suporte automático a mensagens de erro

### **2. Estado Atual**

No projeto IPTU9, os formulários ainda usam validação manual (como no projeto atual), mas a estrutura está preparada para migração. O componente `form.tsx` mostra como integrar React Hook Form com shadcn/ui.

---

## 🔄 Comparação: Validação Manual vs React Hook Form + Zod

### **❌ Projeto Atual - Validação Manual**

```typescript
// SearchForm.tsx
const [inputValue, setInputValue] = useState('');
const [error, setError] = useState<string>('');

const validarCPF = (cpf: string): boolean => {
  if (cpf.length !== 11) return false;
  // ... 40+ linhas de validação manual
  return true;
};

const validarCNPJ = (cnpj: string): boolean => {
  if (cnpj.length !== 14) return false;
  // ... 30+ linhas de validação manual
  return true;
};

const handleSubmit = (e: React.FormEvent) => {
  e.preventDefault();
  setError('');

  const cpfCnpjClean = removeMask(inputValue);

  if (cpfCnpjClean.length === 0) {
    setError('Por favor, digite um CPF ou CNPJ válido.');
    return;
  }

  if (cpfCnpjClean.length === 11) {
    if (!validarCPF(cpfCnpjClean)) {
      setError('CPF inválido. Por favor, verifique o número digitado.');
      return;
    }
  } else if (cpfCnpjClean.length === 14) {
    if (!validarCNPJ(cpfCnpjClean)) {
      setError('CNPJ inválido. Por favor, verifique o número digitado.');
      return;
    }
  } else {
    setError('CPF deve ter 11 dígitos ou CNPJ deve ter 14 dígitos.');
    return;
  }

  onSearch(cpfCnpjClean);
};
```

**Problemas:**

- ❌ Muitas linhas de código para validação
- ❌ Lógica de validação misturada com lógica de UI
- ❌ Difícil reutilizar validações
- ❌ Sem type-safety em tempo de compilação
- ❌ Gerenciamento manual de estados de erro
- ❌ Validação só no submit (sem feedback em tempo real)

### **✅ Com React Hook Form + Zod**

```typescript
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';

// Schema de validação (declarativo e reutilizável)
const cpfCnpjSchema = z.string()
  .min(1, 'Por favor, digite um CPF ou CNPJ válido.')
  .refine((value) => {
    const clean = value.replace(/\D/g, '');
    if (clean.length === 11) {
      return validarCPF(clean);
    } else if (clean.length === 14) {
      return validarCNPJ(clean);
    }
    return false;
  }, {
    message: 'CPF deve ter 11 dígitos ou CNPJ deve ter 14 dígitos.'
  });

const formSchema = z.object({
  cpfCnpj: cpfCnpjSchema,
});

type FormData = z.infer<typeof formSchema>;

function SearchForm({ onSearch }: SearchFormProps) {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({
    resolver: zodResolver(formSchema),
    mode: 'onBlur', // Validação ao perder foco
  });

  const onSubmit = (data: FormData) => {
    const clean = removeMask(data.cpfCnpj);
    onSearch(clean);
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      <input
        {...register('cpfCnpj')}
        placeholder="Digite o CPF ou CNPJ"
      />
      {errors.cpfCnpj && (
        <p className="text-red-600">{errors.cpfCnpj.message}</p>
      )}
      <button type="submit" disabled={isSubmitting}>
        {isSubmitting ? 'Consultando...' : 'Consultar'}
      </button>
    </form>
  );
}
```

**Vantagens:**

- ✅ Validação declarativa e type-safe
- ✅ Menos código (validação separada da UI)
- ✅ Reutilizável (schemas podem ser compartilhados)
- ✅ Type-safety em tempo de compilação
- ✅ Estados de erro gerenciados automaticamente
- ✅ Validação em tempo real (onChange, onBlur, onSubmit)
- ✅ Performance otimizada (menos re-renders)

---

## 🎯 Como Funciona: Conceitos Principais

### **1. Zod - Schema de Validação**

Zod permite criar schemas de validação que também geram tipos TypeScript:

```typescript
import { z } from 'zod';

// Schema simples
const emailSchema = z.string().email('Email inválido');

// Schema complexo
const userSchema = z.object({
  name: z.string().min(3, 'Nome deve ter pelo menos 3 caracteres'),
  email: z.string().email('Email inválido'),
  age: z.number().min(18, 'Idade mínima é 18 anos'),
  cpf: z.string().regex(/^\d{11}$/, 'CPF deve ter 11 dígitos'),
});

// Tipo inferido automaticamente
type User = z.infer<typeof userSchema>;
// Resultado: { name: string; email: string; age: number; cpf: string; }
```

**Validações comuns:**

```typescript
z.string().min(1)                    // Não vazio
z.string().email()                   // Email válido
z.string().regex(/pattern/)          // Regex
z.number().min(0).max(100)           // Range numérico
z.string().refine((val) => ...)      // Validação customizada
z.union([z.string(), z.number()])    // Múltiplos tipos
```

### **2. React Hook Form - Gerenciamento de Formulário**

```typescript
import { useForm } from 'react-hook-form';

const {
  register, // Registra campos no formulário
  handleSubmit, // Handler para submit
  watch, // Observa valores de campos
  formState: {
    errors, // Objeto com erros de validação
    isSubmitting, // Estado de loading durante submit
    isValid, // Se o formulário é válido
    touchedFields, // Campos que foram tocados
  },
  reset, // Reseta o formulário
  setValue, // Define valor programaticamente
  getValues, // Obtém valores atuais
} = useForm({
  resolver: zodResolver(schema), // Integração com Zod
  mode: 'onBlur', // Quando validar
  defaultValues: {
    // Valores padrão
    cpfCnpj: '',
  },
});
```

**Modos de validação:**

- `onChange` - Valida a cada mudança (mais feedback, mais performance)
- `onBlur` - Valida ao perder foco (balanceado)
- `onSubmit` - Valida só no submit (melhor performance)
- `onTouched` - Valida após primeiro blur, depois onChange

### **3. Integração com zodResolver**

```typescript
import { zodResolver } from '@hookform/resolvers/zod';

useForm({
  resolver: zodResolver(schema), // Conecta Zod com React Hook Form
});
```

O `zodResolver` traduz automaticamente:

- Erros do Zod → Erros do React Hook Form
- Mensagens de erro → `errors.fieldName.message`
- Validação → Executada automaticamente

---

## 🚀 Como Implementar no Projeto Atual

### **Passo 1: Instalar Dependências**

```bash
npm install react-hook-form zod @hookform/resolvers
```

### **Passo 2: Criar Schemas de Validação**

```typescript
// src/lib/validations.ts
import { z } from 'zod';

// Funções auxiliares (podem ser mantidas)
function validarCPF(cpf: string): boolean {
  // ... código existente
}

function validarCNPJ(cnpj: string): boolean {
  // ... código existente
}

// Schema para CPF/CNPJ
export const cpfCnpjSchema = z
  .string()
  .min(1, 'Por favor, digite um CPF ou CNPJ válido.')
  .refine(
    value => {
      const clean = value.replace(/\D/g, '');
      if (clean.length === 11) {
        return validarCPF(clean);
      } else if (clean.length === 14) {
        return validarCNPJ(clean);
      }
      return false;
    },
    {
      message: 'CPF deve ter 11 dígitos ou CNPJ deve ter 14 dígitos.',
    }
  );

// Schema para formulário de busca
export const searchFormSchema = z.object({
  cpfCnpj: cpfCnpjSchema,
});

export type SearchFormData = z.infer<typeof searchFormSchema>;
```

### **Passo 3: Refatorar SearchForm**

```typescript
// src/components/SearchForm.tsx
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { searchFormSchema, type SearchFormData } from '../lib/validations';

interface SearchFormProps {
  onSearch: (cpfCnpj: string) => void;
  isLoading: boolean;
}

const SearchForm: React.FC<SearchFormProps> = ({ onSearch, isLoading }) => {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    watch,
    setValue,
  } = useForm<SearchFormData>({
    resolver: zodResolver(searchFormSchema),
    mode: 'onBlur', // Valida ao perder foco
  });

  // Observa o valor do campo para aplicar máscara
  const cpfCnpjValue = watch('cpfCnpj');

  // Função para aplicar máscara
  const formatCpfCnpj = (value: string) => {
    const numbers = value.replace(/\D/g, '');
    if (numbers.length <= 11) {
      return numbers
        .replace(/(\d{3})(\d)/, '$1.$2')
        .replace(/(\d{3})(\d)/, '$1.$2')
        .replace(/(\d{3})(\d{1,2})$/, '$1-$2');
    } else {
      return numbers
        .replace(/(\d{2})(\d)/, '$1.$2')
        .replace(/(\d{3})(\d)/, '$1.$2')
        .replace(/(\d{3})(\d)/, '$1/$2')
        .replace(/(\d{4})(\d{1,2})$/, '$1-$2');
    }
  };

  const onSubmit = (data: SearchFormData) => {
    const clean = data.cpfCnpj.replace(/\D/g, '');
    onSearch(clean);
  };

  return (
    <div className="bg-white p-6 rounded-lg shadow-md mb-6">
      <h2 className="text-lg font-semibold text-gray-700 mb-4">
        Consultar Contribuinte
      </h2>
      <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col md:flex-row gap-4">
        <div className="flex-grow">
          <label htmlFor="cpfCnpj" className="sr-only">CPF ou CNPJ</label>
          <input
            id="cpfCnpj"
            type="text"
            {...register('cpfCnpj', {
              onChange: (e) => {
                // Aplica máscara enquanto digita
                const formatted = formatCpfCnpj(e.target.value);
                setValue('cpfCnpj', formatted, { shouldValidate: false });
              },
            })}
            className={`w-full px-4 py-3 border rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all ${
              errors.cpfCnpj ? 'border-red-500' : 'border-gray-300'
            }`}
            placeholder="Digite o CPF ou CNPJ (apenas números ou com máscara)"
            disabled={isLoading || isSubmitting}
          />
          {errors.cpfCnpj && (
            <p className="mt-2 text-sm text-red-600">{errors.cpfCnpj.message}</p>
          )}
        </div>
        <button
          type="submit"
          disabled={isLoading || isSubmitting}
          className={`px-6 py-3 rounded-md font-medium text-white transition-colors flex items-center justify-center min-w-[140px] ${
            isLoading || isSubmitting
              ? 'bg-blue-300 cursor-not-allowed'
              : 'bg-blue-600 hover:bg-blue-700 shadow-sm'
          }`}
        >
          {isLoading || isSubmitting ? (
            <>
              <svg className="animate-spin -ml-1 mr-2 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              Carregando os dados...
            </>
          ) : (
            'Consultar'
          )}
        </button>
      </form>
      <p className="mt-2 text-xs text-gray-500">
        Informe o documento para visualizar as DUAMs pendentes de pagamento.
      </p>
    </div>
  );
};

export default SearchForm;
```

### **Passo 4: Integração com shadcn/ui (Opcional)**

Se quiser usar os componentes do shadcn/ui (como no IPTU9):

```typescript
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

function SearchForm() {
  const form = useForm<SearchFormData>({
    resolver: zodResolver(searchFormSchema),
  });

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)}>
        <FormField
          control={form.control}
          name="cpfCnpj"
          render={({ field }) => (
            <FormItem>
              <FormLabel>CPF / CNPJ</FormLabel>
              <FormControl>
                <Input {...field} placeholder="000.000.000-00" />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <Button type="submit">Consultar</Button>
      </form>
    </Form>
  );
}
```

---

## 📊 Benefícios Específicos para o Projeto

### **1. Validação de CPF/CNPJ Reutilizável**

```typescript
// src/lib/validations.ts
export const cpfCnpjSchema = z.string()...;

// Pode ser usado em múltiplos formulários:
// - SearchForm
// - TaxpayerForm
// - RegistrationForm
// etc.
```

### **2. Validação em Tempo Real**

```typescript
useForm({
  mode: 'onBlur', // Valida ao perder foco
  // ou
  mode: 'onChange', // Valida a cada mudança
});
```

**Resultado:** Usuário vê erros imediatamente, melhor UX.

### **3. Type-Safety Completo**

```typescript
// Type inferido automaticamente do schema
type SearchFormData = z.infer<typeof searchFormSchema>;

// TypeScript sabe exatamente quais campos existem
const onSubmit = (data: SearchFormData) => {
  data.cpfCnpj; // ✅ TypeScript sabe que existe
  data.email; // ❌ Erro: não existe no tipo
};
```

### **4. Menos Código Boilerplate**

**Antes (validação manual):**

- ~100 linhas de código
- Lógica de validação misturada
- Estados manuais de erro

**Depois (React Hook Form + Zod):**

- ~50 linhas de código
- Validação declarativa
- Estados automáticos

### **5. Validação Complexa Fácil**

```typescript
// Validação condicional
const formSchema = z.object({
  tipoDocumento: z.enum(['CPF', 'CNPJ']),
  documento: z.string().refine(
    (val, ctx) => {
      if (ctx.parent.tipoDocumento === 'CPF') {
        return validarCPF(val.replace(/\D/g, ''));
      } else {
        return validarCNPJ(val.replace(/\D/g, ''));
      }
    },
    {
      message: 'Documento inválido para o tipo selecionado',
    }
  ),
});
```

### **6. Validação Assíncrona**

```typescript
// Verificar se CPF já existe no sistema
const cpfCnpjSchema = z.string().refine(
  async value => {
    const exists = await verificarDocumentoExistente(value);
    return !exists;
  },
  {
    message: 'Este documento já está cadastrado',
  }
);
```

---

## 🎯 Casos de Uso no Projeto

### **1. Formulário de Busca (SearchForm)**

**Benefícios:**

- Validação de CPF/CNPJ reutilizável
- Feedback imediato ao usuário
- Menos código

### **2. Formulário de Filtros (Futuro)**

```typescript
const filterSchema = z.object({
  ano: z.number().min(2000).max(new Date().getFullYear()),
  tipoDebito: z.enum(['TODOS', 'IPTU', 'ISS', 'TAXA']),
  valorMin: z.number().min(0).optional(),
  valorMax: z.number().min(0).optional(),
});
```

### **3. Formulário de Contato (Futuro)**

```typescript
const contactSchema = z.object({
  nome: z.string().min(3, 'Nome deve ter pelo menos 3 caracteres'),
  email: z.string().email('Email inválido'),
  telefone: z.string().regex(/^\d{10,11}$/, 'Telefone inválido'),
  mensagem: z.string().min(10, 'Mensagem deve ter pelo menos 10 caracteres'),
});
```

---

## ⚠️ Considerações Importantes

### **1. Migração Gradual**

Não precisa migrar tudo de uma vez:

- Começar com `SearchForm` (mais usado)
- Depois migrar outros formulários conforme necessário
- Manter validação manual onde faz sentido

### **2. Compatibilidade com Código Existente**

React Hook Form funciona bem com código existente:

- Pode usar `register()` em inputs normais
- Não precisa mudar toda a estrutura
- Pode migrar campo por campo

### **3. Performance**

React Hook Form é otimizado:

- Menos re-renders (só campos específicos)
- Validação sob demanda
- Não re-renderiza todo o formulário

### **4. Aprendizado**

Curva de aprendizado moderada:

- Conceitos simples (register, handleSubmit)
- Zod é intuitivo (similar a TypeScript)
- Documentação excelente

---

## 📚 Recursos Adicionais

- [Documentação React Hook Form](https://react-hook-form.com/)
- [Documentação Zod](https://zod.dev/)
- [zodResolver](https://github.com/react-hook-form/resolvers)
- [Exemplos Práticos](https://react-hook-form.com/get-started)

---

## 🎯 Conclusão

React Hook Form + Zod oferece:

✅ **Menos código** - Validação declarativa
✅ **Type-safety** - Tipos inferidos automaticamente
✅ **Melhor UX** - Validação em tempo real
✅ **Reutilização** - Schemas compartilhados
✅ **Performance** - Menos re-renders
✅ **Manutenibilidade** - Código mais limpo

**Recomendação:** Implementar gradualmente, começando pelo `SearchForm` que é o mais usado e tem validação complexa (CPF/CNPJ).

---

**Última atualização:** Janeiro 2025
