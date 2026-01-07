# 🔍 Auditoria de Logs com PII - Inventário Completo

## 📊 Resumo

**Total de ocorrências**: 78 console.log/warn/error/info  
**Arquivos afetados**: 11 arquivos  
**Risco identificado**: 🔴 **ALTO/MÉDIO** - Logs podem conter PII, tokens e dados sensíveis

---

## 📋 Inventário Detalhado

### 1. **src/lib/api.ts** (22 ocorrências)

#### Linha 47: `console.error('Erro ao gerar token:', error)`
- **Nível**: error
- **Risco**: ⚠️ MÉDIO - Pode conter detalhes de erro com URL/credenciais
- **PII**: Potencial (erro pode conter dados da requisição)

#### Linha 184: `console.log(\`⚠️ CCP inválido: ${ccp}\`)`
- **Nível**: log
- **Risco**: ⚠️ MÉDIO - CCP é identificador
- **PII**: Sim (CCP)

#### Linha 189: `console.log(\`🔍 Consultando imóveis para CCP ${ccp} - URL: ${url}\`)`
- **Nível**: log
- **Risco**: 🔴 ALTO - URL pode conter token na query string
- **PII**: Sim (URL com token potencial)

#### Linha 200-203: `console.log(\`📡 Resposta da API para CCP ${ccp}:...\`)`
- **Nível**: log
- **Risco**: ⚠️ MÉDIO - CCP é identificador
- **PII**: Sim (CCP)

#### Linha 207-211: `console.warn(\`❌ Erro ao consultar imóveis para CCP ${ccp}:...\`)`
- **Nível**: warn
- **Risco**: ⚠️ MÉDIO - CCP + conteúdo de erro
- **PII**: Sim (CCP, possivelmente dados no erro)

#### Linha 216: `console.log(\`📦 Dados retornados para CCP ${ccp}:\`, data)`
- **Nível**: log
- **Risco**: 🔴 ALTO - `data` pode conter PII completo (endereços, nomes, etc.)
- **PII**: Sim (dados completos de imóveis com endereços)

#### Linha 217-220: `console.log(\`📊 Tipo dos dados:\`, ...)`
- **Nível**: log
- **Risco**: ⚠️ BAIXO - Apenas tipo
- **PII**: Não

#### Linha 253: `console.log(\`✅ Retornado ${imoveis.length} imóveis para CCP ${ccp}\`)`
- **Nível**: log
- **Risco**: ⚠️ MÉDIO - CCP
- **PII**: Sim (CCP)

#### Linha 282: `console.log(\`✅ Retornado 1 imóvel para CCP ${ccp}\`)`
- **Nível**: log
- **Risco**: ⚠️ MÉDIO - CCP
- **PII**: Sim (CCP)

#### Linha 284: `console.warn(\`⚠️ Estrutura desconhecida para CCP ${ccp}:\`, data)`
- **Nível**: warn
- **Risco**: 🔴 ALTO - CCP + dados brutos
- **PII**: Sim (CCP, dados)

#### Linha 288-290: `console.log(\`🗺️ Total de imóveis mapeados para CCP ${ccp}:...\`)`
- **Nível**: log
- **Risco**: ⚠️ MÉDIO - CCP
- **PII**: Sim (CCP)

#### Linha 293: `console.error(\`❌ Erro ao consultar imóveis para CCP ${ccp}:\`, error)`
- **Nível**: error
- **Risco**: ⚠️ MÉDIO - CCP + erro
- **PII**: Sim (CCP)

#### Linha 306: `console.log(\`⚠️ CCI inválido: ${cci}\`)`
- **Nível**: log
- **Risco**: ⚠️ MÉDIO - CCI é identificador
- **PII**: Sim (CCI)

#### Linha 311: `console.log(\`🔍 Consultando imóvel CCI ${cci} - URL: ${url}\`)`
- **Nível**: log
- **Risco**: 🔴 ALTO - URL pode conter token
- **PII**: Sim (CCI, URL com token)

#### Linha 322-326: `console.log(\`📡 Resposta da API para CCI ${cci}:...\`)`
- **Nível**: log
- **Risco**: ⚠️ MÉDIO - CCI
- **PII**: Sim (CCI)

#### Linha 329-333: `console.warn(\`❌ Erro ao consultar imóvel CCI ${cci}:...\`)`
- **Nível**: warn
- **Risco**: ⚠️ MÉDIO - CCI + erro
- **PII**: Sim (CCI)

#### Linha 338: `console.log(\`📦 Dados retornados para CCI ${cci}:\`, data)`
- **Nível**: log
- **Risco**: 🔴 ALTO - Dados completos de imóvel (endereço, etc.)
- **PII**: Sim (dados completos)

#### Linha 339-342: `console.log(\`📊 Tipo dos dados:\`, ...)`
- **Nível**: log
- **Risco**: ⚠️ BAIXO
- **PII**: Não

#### Linha 351: `console.log(\`✅ Retornado como array[0] para CCI ${cci}:\`, rawData)`
- **Nível**: log
- **Risco**: 🔴 ALTO - CCI + dados brutos
- **PII**: Sim (CCI, dados completos)

#### Linha 353: `console.warn(\`⚠️ Array vazio para CCI ${cci}\`)`
- **Nível**: warn
- **Risco**: ⚠️ MÉDIO - CCI
- **PII**: Sim (CCI)

#### Linha 358: `console.log(\`✅ Retornado como objeto para CCI ${cci}:\`, rawData)`
- **Nível**: log
- **Risco**: 🔴 ALTO - CCI + dados brutos
- **PII**: Sim (CCI, dados completos)

#### Linha 360: `console.warn(\`⚠️ Estrutura desconhecida para CCI ${cci}:\`, data)`
- **Nível**: warn
- **Risco**: 🔴 ALTO - CCI + dados
- **PII**: Sim (CCI, dados)

#### Linha 393-400: `console.log(\`🗺️ Dados mapeados para CCI ${cci}:\`, dadosImovel)`
- **Nível**: log
- **Risco**: 🔴 ALTO - CCI + dados completos (endereço, etc.)
- **PII**: Sim (CCI, endereço completo)

#### Linha 404: `console.error(\`❌ Erro ao consultar imóvel CCI ${cci}:\`, error)`
- **Nível**: error
- **Risco**: ⚠️ MÉDIO - CCI + erro
- **PII**: Sim (CCI)

#### Linha 449: `console.warn('⚠️ Popup bloqueado, fazendo download do PDF')`
- **Nível**: warn
- **Risco**: ⚠️ BAIXO - Apenas mensagem
- **PII**: Não

---

### 2. **src/components/DebtTable.tsx** (14 ocorrências)

#### Linha 203: `console.error('Erro ao imprimir DUAM:', error)`
- **Nível**: error
- **Risco**: ⚠️ MÉDIO - Erro pode conter dados
- **PII**: Potencial

#### Linha 600-601: `console.log(\`🔍 Gerando filtros. Total de imóveis: ${dadosImoveis.size}\`)`
- **Nível**: log
- **Risco**: ⚠️ MÉDIO - `dadosImoveis` contém dados de imóveis
- **PII**: Sim (dados de imóveis com endereços)

#### Linha 664: `console.log(\`📊 Filtros gerados:\`, {...})`
- **Nível**: log
- **Risco**: ⚠️ MÉDIO - Pode conter filtros com dados
- **PII**: Potencial

#### Linha 708: `console.log(...)`
- **Nível**: log
- **Risco**: ⚠️ MÉDIO
- **PII**: Potencial

#### Linha 728: `console.error('Erro ao exportar para Excel:', error)`
- **Nível**: error
- **Risco**: ⚠️ MÉDIO - Erro pode conter dados
- **PII**: Potencial

#### Linha 785: `console.error('Erro ao converter logo para base64:', e)`
- **Nível**: error
- **Risco**: ⚠️ BAIXO
- **PII**: Não

#### Linha 790: `console.error('Erro ao carregar imagem do logo')`
- **Nível**: error
- **Risco**: ⚠️ BAIXO
- **PII**: Não

#### Linha 796: `console.error('Erro em loadLogoAsBase64:', e)`
- **Nível**: error
- **Risco**: ⚠️ BAIXO
- **PII**: Não

#### Linha 810: `console.error('Erro ao adicionar logo:', e)`
- **Nível**: error
- **Risco**: ⚠️ BAIXO
- **PII**: Não

#### Linha 1553: `console.log('✅ PDF aberto em nova aba:', fileName)`
- **Nível**: log
- **Risco**: ⚠️ BAIXO - Apenas nome do arquivo
- **PII**: Não

#### Linha 1560: `console.warn('⚠️ Popup bloqueado, fazendo download do PDF')`
- **Nível**: warn
- **Risco**: ⚠️ BAIXO
- **PII**: Não

#### Linha 1565: `console.error('Erro ao gerar extrato PDF:', error)`
- **Nível**: error
- **Risco**: ⚠️ MÉDIO - Erro pode conter dados
- **PII**: Potencial

#### Linha 2233: `console.log(...)`
- **Nível**: log
- **Risco**: ⚠️ MÉDIO
- **PII**: Potencial

---

### 3. **src/components/ImovelInfo.tsx** (19 ocorrências)

#### Linha 94: `console.log(...)`
- **Nível**: log
- **Risco**: 🔴 ALTO - Pode conter dados do imóvel
- **PII**: Sim (dados completos)

#### Linha 105-106: `console.log('✅ Dados detalhados carregados...', ...)`
- **Nível**: log
- **Risco**: 🔴 ALTO - Dados completos do imóvel
- **PII**: Sim (dados completos)

#### Linha 112: `console.warn('⚠️ Erro ao atualizar estado...', error)`
- **Nível**: warn
- **Risco**: ⚠️ MÉDIO
- **PII**: Potencial

#### Linha 117-118: `console.log('📄 Gerando PDF...', {...})`
- **Nível**: log
- **Risco**: 🔴 ALTO - Dados completos para PDF
- **PII**: Sim (dados completos)

#### Linha 127: `console.log('✅ PDF gerado com sucesso...')`
- **Nível**: log
- **Risco**: ⚠️ BAIXO
- **PII**: Não

#### Linha 131: `console.error('❌ Erro ao gerar espelho:', error)`
- **Nível**: error
- **Risco**: ⚠️ MÉDIO
- **PII**: Potencial

#### Linha 145-146: `console.log('📄 Gerando PDF com dados:', dadosParaPDF)`
- **Nível**: log
- **Risco**: 🔴 ALTO - Dados completos
- **PII**: Sim (dados completos)

#### Linha 156: `console.error('Erro ao gerar PDF:', error)`
- **Nível**: error
- **Risco**: ⚠️ MÉDIO
- **PII**: Potencial

#### Linha 250: `console.warn('Não foi possível carregar o logo')`
- **Nível**: warn
- **Risco**: ⚠️ BAIXO
- **PII**: Não

#### Linha 1208: `console.log('✅ PDF aberto em nova aba:', fileName)`
- **Nível**: log
- **Risco**: ⚠️ BAIXO
- **PII**: Não

#### Linha 1215: `console.warn('⚠️ Popup bloqueado...')`
- **Nível**: warn
- **Risco**: ⚠️ BAIXO
- **PII**: Não

#### Linha 1220: `console.error('Erro ao gerar PDF com dados:', error)`
- **Nível**: error
- **Risco**: ⚠️ MÉDIO
- **PII**: Potencial

#### Linha 1233: `console.log('📥 Gerar PDF: Buscando dados...')`
- **Nível**: log
- **Risco**: ⚠️ BAIXO
- **PII**: Não

#### Linha 1240: `console.log('✅ Dados detalhados carregados. Gerando PDF...')`
- **Nível**: log
- **Risco**: ⚠️ BAIXO
- **PII**: Não

#### Linha 1243-1244: `console.error('Erro ao gerar PDF do espelho:', error, error?.stack)`
- **Nível**: error
- **Risco**: ⚠️ MÉDIO - Stack trace pode conter dados
- **PII**: Potencial

---

### 4. **src/modules/imoveis/services/imoveis.service.ts** (2 ocorrências)

#### Linha 15: `console.log(\`⚠️ CCI inválido: ${cci}\`)`
- **Nível**: log
- **Risco**: ⚠️ MÉDIO - CCI
- **PII**: Sim (CCI)

#### Linha 68: `console.error(\`❌ Erro ao consultar imóvel CCI ${cci}:\`, error)`
- **Nível**: error
- **Risco**: ⚠️ MÉDIO - CCI + erro
- **PII**: Sim (CCI)

---

### 5. **src/modules/debitos/services/debitos.service.ts** (1 ocorrência)

#### Linha 175: `console.warn('⚠️ Popup bloqueado, fazendo download do PDF')`
- **Nível**: warn
- **Risco**: ⚠️ BAIXO
- **PII**: Não

---

### 6. **src/modules/debitos/hooks/useConsultaDebitosImovel.ts** (2 ocorrências)

#### Linha 88: `console.error('Erro ao consultar contribuinte:', err)`
- **Nível**: error
- **Risco**: ⚠️ MÉDIO - Erro pode conter CPF/CNPJ
- **PII**: Potencial

#### Linha 154: `console.error('Erro ao consultar débitos:', err)`
- **Nível**: error
- **Risco**: ⚠️ MÉDIO
- **PII**: Potencial

---

### 7. **src/modules/imoveis/hooks/useEspelhoImovel.ts** (2 ocorrências)

#### Linha 79: `console.error('Erro ao consultar contribuinte:', err)`
- **Nível**: error
- **Risco**: ⚠️ MÉDIO
- **PII**: Potencial

#### Linha 131: `console.error('Erro ao gerar espelho do imóvel:', error)`
- **Nível**: error
- **Risco**: ⚠️ MÉDIO
- **PII**: Potencial

---

### 8. **src/shared/services/api-client.ts** (1 ocorrência)

#### Linha 47: `console.error('Erro ao gerar token:', error)`
- **Nível**: error
- **Risco**: ⚠️ MÉDIO - Erro pode conter URL/credenciais
- **PII**: Potencial

---

### 9. **src/App.tsx** (1 ocorrência)

#### Linha 38: `console.error('Erro capturado pelo Error Boundary:', error, errorInfo)`
- **Nível**: error
- **Risco**: ⚠️ MÉDIO - ErrorInfo pode conter dados
- **PII**: Potencial

---

### 10. **src/utils/logger.ts** (12 ocorrências)

#### Linhas 60-87: Uso interno de console.*
- **Nível**: log/error/warn/info
- **Risco**: ⚠️ BAIXO - Uso interno do logger
- **PII**: Não (já sanitizado)

---

## 📊 Classificação por Risco

### 🔴 ALTO (15 ocorrências)
- Logs com dados completos de imóveis/taxpayer
- Logs com URLs contendo token
- Logs com payloads brutos da API

### ⚠️ MÉDIO (45 ocorrências)
- Logs com identificadores (CCP, CCI)
- Logs de erro que podem conter dados
- Logs com dados parciais

### ⚠️ BAIXO (18 ocorrências)
- Logs apenas informativos sem dados
- Uso interno do logger

---

## 🎯 Próximos Passos

1. ✅ Criar logger aprimorado com mascaramento de CPF/CNPJ, CCI, CCP
2. ✅ Criar helper normalizeError
3. ✅ Substituir todos os console.* por logger.*
4. ✅ Adicionar regra ESLint
5. ✅ Validar em produção

