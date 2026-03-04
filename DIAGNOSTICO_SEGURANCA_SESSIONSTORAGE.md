# 🔒 Diagnóstico de Segurança: Uso de sessionStorage

## 📋 Resumo Executivo

**Risco Identificado**: Armazenamento de dados sensíveis (PII) em `sessionStorage`, vulnerável a XSS e acessível em máquinas compartilhadas.

**Severidade**: 🔴 **ALTA** - Dados pessoais identificáveis (CPF/CNPJ, taxpayer completo, tokens de autenticação) estão sendo persistidos no navegador.

---

## 🔍 Mapeamento Completo de Uso de sessionStorage

### 1. **src/modules/debitos/hooks/useConsultaDebitos.ts**

#### Linhas 47-66: `loadFromSessionStorage()`
```typescript
const loadFromSessionStorage = useCallback(() => {
  const taxpayerData = sessionStorage.getItem('taxpayer');  // ❌ PII
  const tokenData = sessionStorage.getItem('token');         // ❌ Token sensível
  
  if (taxpayerData && tokenData) {
    const parsedTaxpayer = JSON.parse(taxpayerData);
    // ...
  }
}, []);
```
**Classificação**: 🔴 **DADOS SENSÍVEIS**
- `taxpayer`: Objeto completo com CPF/CNPJ, nome, endereço, etc.
- `token`: Token JWT de autenticação

#### Linha 105: Salvamento de token
```typescript
sessionStorage.setItem('token', authToken);  // ❌ Token sensível
```
**Classificação**: 🔴 **DADOS SENSÍVEIS**

#### Linhas 150-153: Salvamento múltiplo
```typescript
sessionStorage.setItem('taxpayer', JSON.stringify(result.taxpayer));  // ❌ PII
sessionStorage.setItem('token', result.token);                         // ❌ Token
sessionStorage.setItem('cpfCnpj', cpfCnpj);                           // ❌ PII
sessionStorage.setItem('ccp', String(result.taxpayer.ccp || ''));      // ⚠️ Identificador
```
**Classificação**: 🔴 **DADOS SENSÍVEIS**
- `taxpayer`: Dados pessoais completos
- `token`: Credencial de autenticação
- `cpfCnpj`: Dado pessoal identificável
- `ccp`: Identificador (menos sensível, mas ainda PII)

---

### 2. **src/pages/ResultsPage.tsx**

#### Linha 39: Leitura de CCP
```typescript
const ccpData = sessionStorage.getItem('ccp');  // ⚠️ Identificador
```
**Classificação**: ⚠️ **IDENTIFICADOR** (menos sensível, mas ainda PII)

#### Linha 38: Uso de `loadFromSessionStorage()`
```typescript
const sessionData = loadFromSessionStorage();  // Carrega taxpayer e token
```
**Classificação**: 🔴 **DADOS SENSÍVEIS** (via função)

---

### 3. **src/components/DebtTable.tsx**

#### Linha 688: Salvamento de CPF/CNPJ
```typescript
sessionStorage.setItem('cnd_cpfCnpj', cpfCnpjLimpo);  // ❌ PII
```
**Classificação**: 🔴 **DADOS SENSÍVEIS**
- **Contexto**: Armazenado para possível uso por página externa (SIG)
- **Risco**: CPF/CNPJ exposto no storage do navegador

---

## 📊 Matriz de Classificação de Dados

| Dado | Localização | Tipo | Sensibilidade | Risco XSS | Risco Compartilhamento |
|------|-------------|------|---------------|-----------|------------------------|
| `token` | useConsultaDebitos.ts (105, 151) | Credencial | 🔴 CRÍTICO | ✅ ALTO | ✅ ALTO |
| `taxpayer` | useConsultaDebitos.ts (150) | PII Completo | 🔴 CRÍTICO | ✅ ALTO | ✅ ALTO |
| `cpfCnpj` | useConsultaDebitos.ts (152), DebtTable.tsx (688) | PII | 🔴 CRÍTICO | ✅ ALTO | ✅ ALTO |
| `ccp` | useConsultaDebitos.ts (153), ResultsPage.tsx (39) | Identificador | ⚠️ MÉDIO | ⚠️ MÉDIO | ⚠️ MÉDIO |
| `cnd_cpfCnpj` | DebtTable.tsx (688) | PII | 🔴 CRÍTICO | ✅ ALTO | ✅ ALTO |

---

## 🎯 Estratégia Escolhida: **PRIORIDADE B** (Fallback sem Backend)

### Justificativa

**Não há backend/proxy disponível** no projeto atual. A aplicação faz chamadas diretas à API externa (`araguaina.prodataweb.inf.br`).

**Solução**: Implementar gerenciamento de sessão **100% em memória** usando React Context API.

### Arquitetura Proposta

```
┌─────────────────────────────────────────┐
│         AuthContext (React Context)     │
│  - token: string | null                 │
│  - taxpayer: Taxpayer | null            │
│  - cpfCnpj: string | null               │
│  - Tudo em memória (state)              │
│  - Expira ao recarregar página          │
└─────────────────────────────────────────┘
              │
              ├───> useAuth() hook
              │
              ├───> LandingPage (consulta)
              │
              ├───> ResultsPage (consome)
              │
              └───> DebtTable (consome)
```

### Benefícios

1. ✅ **Zero persistência**: Nada é salvo em storage
2. ✅ **Proteção XSS**: Dados não ficam acessíveis via JavaScript malicioso
3. ✅ **Proteção máquinas compartilhadas**: Dados são limpos ao fechar aba
4. ✅ **Simplicidade**: Não requer backend
5. ✅ **Compatibilidade**: Funciona com arquitetura atual

### Trade-offs Aceitos

- ⚠️ **Perda de estado ao recarregar**: Usuário precisa fazer nova consulta
- ⚠️ **Não funciona entre abas**: Cada aba tem seu próprio estado
- ⚠️ **Não funciona após fechar**: Dados são perdidos

**Justificativa**: Esses trade-offs são aceitáveis para um portal público de consulta, onde a segurança dos dados pessoais é mais importante que a conveniência de persistência.

---

## 🔧 Plano de Refatoração

### Fase 1: Criar Camada de Autenticação Segura
- [ ] Criar `src/contexts/AuthContext.tsx`
- [ ] Criar `src/hooks/useAuth.ts`
- [ ] Implementar gerenciamento de token em memória

### Fase 2: Refatorar Hooks
- [ ] Remover `loadFromSessionStorage()` de `useConsultaDebitos.ts`
- [ ] Remover `sessionStorage.setItem()` de `useConsultaDebitos.ts`
- [ ] Integrar hooks com `AuthContext`

### Fase 3: Refatorar Páginas
- [ ] `LandingPage.tsx`: Usar `AuthContext` em vez de sessionStorage
- [ ] `ResultsPage.tsx`: Carregar dados do `AuthContext` em vez de sessionStorage
- [ ] Ajustar navegação para passar dados via estado/contexto

### Fase 4: Refatorar Componentes
- [ ] `DebtTable.tsx`: Remover `sessionStorage.setItem('cnd_cpfCnpj')`
- [ ] Passar CPF/CNPJ via props se necessário para página externa

### Fase 5: Limpeza e Validação
- [ ] Remover todas as referências a `sessionStorage` relacionadas a PII
- [ ] Validar build
- [ ] Testar fluxo completo
- [ ] Verificar que nenhum dado sensível aparece no DevTools

---

## ✅ Critérios de Aceitação

- [ ] Nenhuma ocorrência de `sessionStorage.setItem/getItem` para token/taxpayer/cpfCnpj/cci
- [ ] Build do Vite sem erros
- [ ] Fluxo funcional de consulta permanece operando
- [ ] Token e PII não aparecem em storage do navegador após uso normal
- [ ] Ao recarregar página, usuário é redirecionado para nova consulta (comportamento esperado)

---

## 📝 Notas Adicionais

### Sobre `cnd_cpfCnpj` no DebtTable

O código atual salva CPF/CNPJ para "possível uso pela página externa" (SIG). Como não temos controle sobre essa página externa, a solução será:

1. **Opção 1**: Passar CPF/CNPJ via URL query parameter (se a página externa suportar)
2. **Opção 2**: Remover a funcionalidade de pré-preenchimento (usuário digita manualmente)
3. **Opção 3**: Usar `postMessage` para comunicação entre janelas (se suportado)

**Decisão**: Implementar Opção 1 (query parameter) como primeira tentativa, com fallback para Opção 2.

### Sobre Logs com PII

Foram identificados 74 ocorrências de `console.log/error/warn`. Será criada uma função utilitária para sanitizar logs em produção, removendo PII antes de logar.

---

**Próximo Passo**: Iniciar implementação da Fase 1.

