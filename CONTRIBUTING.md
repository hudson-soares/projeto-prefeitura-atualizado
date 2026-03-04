# Guia de Contribuição

Obrigado por considerar contribuir com o Portal do Contribuinte do Município de Araguaína!

## 🚀 Como Contribuir

### 1. Configuração do Ambiente

1. Faça um fork do repositório
2. Clone seu fork localmente:

```bash
git clone <url-do-seu-fork>
cd araguaína-tax-debt-consultant
```

3. Instale as dependências:

```bash
npm install
```

4. Configure o arquivo `.env`:

```bash
cp .env.example .env
# Edite o arquivo .env com suas credenciais
```

### 2. Padrões de Código

- Use **TypeScript** para todos os novos arquivos
- Siga os padrões de código existentes
- Use **ESLint** e **Prettier** para formatação
- Escreva código limpo e bem documentado

### 3. Estrutura de Commits

Use mensagens de commit descritivas:

```
feat: adiciona nova funcionalidade de filtro
fix: corrige erro na validação de CPF
docs: atualiza documentação do README
style: ajusta formatação do código
refactor: refatora função de geração de PDF
test: adiciona testes para componente X
```

### 4. Processo de Pull Request

1. Crie uma branch para sua feature:

```bash
git checkout -b feature/nome-da-feature
```

2. Faça suas alterações e commits:

```bash
git add .
git commit -m "feat: descrição da feature"
```

3. Envie para seu fork:

```bash
git push origin feature/nome-da-feature
```

4. Abra um Pull Request no repositório principal

### 5. Checklist antes de enviar PR

- [ ] Código segue os padrões do projeto
- [ ] Testes foram executados localmente
- [ ] Documentação foi atualizada se necessário
- [ ] Não há erros de lint ou TypeScript
- [ ] Funcionalidade foi testada manualmente

## 📋 Áreas que Precisam de Contribuição

- Testes automatizados
- Melhorias de acessibilidade
- Otimizações de performance
- Novas funcionalidades
- Correção de bugs
- Melhorias na documentação

## 🐛 Reportando Bugs

Ao reportar um bug, inclua:

1. Descrição clara do problema
2. Passos para reproduzir
3. Comportamento esperado vs. comportamento atual
4. Screenshots (se aplicável)
5. Informações do ambiente (navegador, OS, etc.)

## 💡 Sugerindo Funcionalidades

Para sugerir novas funcionalidades:

1. Abra uma issue descrevendo a funcionalidade
2. Explique o caso de uso
3. Descreva o comportamento esperado
4. Se possível, forneça exemplos de interface

## 📞 Dúvidas?

Entre em contato com a equipe de desenvolvimento através das issues do projeto.

Obrigado por contribuir! 🎉
