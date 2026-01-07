/**
 * Utilitário para sanitização e mascaramento de dados sensíveis (PII)
 * Remove ou mascara informações pessoais identificáveis antes de logar
 */

const isDevelopment = import.meta.env.DEV;

/**
 * Mascara CPF/CNPJ mantendo apenas últimos dígitos
 * CPF: XXX.XXX.XXX-12
 * CNPJ: XX.XXX.XXX/XXXX-12
 */
export function maskCpfCnpj(value: string | number | undefined | null): string {
  if (!value) return '[REDACTED]';
  
  const str = String(value).replace(/\D/g, '');
  
  if (str.length === 11) {
    // CPF: 11 dígitos
    const lastDigits = str.slice(-2);
    return `***.***.***-${lastDigits}`;
  } else if (str.length === 14) {
    // CNPJ: 14 dígitos
    const lastDigits = str.slice(-2);
    return `**.***.***/****-${lastDigits}`;
  }
  
  // Outros formatos: mostrar apenas últimos 4 dígitos
  if (str.length > 4) {
    return `***${str.slice(-4)}`;
  }
  
  return '[REDACTED]';
}

/**
 * Mascara identificadores (CCP, CCI, DUAM) mostrando apenas últimos dígitos
 */
export function maskIdentifier(value: number | string | undefined | null): string {
  if (value === null || value === undefined) return '[REDACTED]';
  
  const str = String(value);
  if (str.length <= 4) return '[REDACTED]';
  
  // Mostrar apenas últimos 4 dígitos
  return `***${str.slice(-4)}`;
}

/**
 * Remove query parameters sensíveis de URLs
 */
export function sanitizeUrl(url: string): string {
  try {
    const urlObj = new URL(url);
    const sensitiveParams = ['token', 'cpf', 'cnpj', 'cpfCnpj', 'authorization', 'bearer', 'password', 'senha'];
    
    sensitiveParams.forEach(param => {
      urlObj.searchParams.delete(param);
    });
    
    // Se ainda houver parâmetros sensíveis no path, mascarar
    let pathname = urlObj.pathname;
    if (pathname.includes('cpf') || pathname.includes('cnpj') || pathname.includes('token')) {
      pathname = pathname.replace(/(cpf|cnpj|token)=[^&]+/gi, '$1=[REDACTED]');
    }
    
    return `${urlObj.origin}${pathname}${urlObj.search}`;
  } catch {
    // Se não for URL válida, mascarar partes sensíveis
    return url
      .replace(/token=[^&\s]+/gi, 'token=[REDACTED]')
      .replace(/cpf[cnpj]*=[^&\s]+/gi, 'cpfCnpj=[REDACTED]')
      .replace(/authorization=[^&\s]+/gi, 'authorization=[REDACTED]');
  }
}

/**
 * Sanitiza objeto removendo ou mascarando campos sensíveis
 */
export function sanitizeData(data: any, depth: number = 0): any {
  // Limitar profundidade para evitar loops infinitos
  if (depth > 10) return '[MAX_DEPTH]';
  
  if (data === null || data === undefined) {
    return data;
  }

  // Strings: verificar se é CPF/CNPJ ou URL
  if (typeof data === 'string') {
    // Verificar se é URL
    if (data.startsWith('http://') || data.startsWith('https://')) {
      return sanitizeUrl(data);
    }
    
    // Verificar se parece CPF/CNPJ (apenas números, 11 ou 14 dígitos)
    const clean = data.replace(/\D/g, '');
    if (clean.length === 11 || clean.length === 14) {
      return maskCpfCnpj(clean);
    }
    
    // Verificar se contém token/authorization
    if (data.toLowerCase().includes('bearer') || data.toLowerCase().includes('token')) {
      return '[REDACTED_TOKEN]';
    }
    
    return data;
  }

  // Números: podem ser identificadores
  if (typeof data === 'number') {
    // Se for número grande, pode ser identificador (CCP, CCI, DUAM)
    if (data > 1000 && !isDevelopment) {
      return maskIdentifier(data);
    }
    return data;
  }

  // Arrays
  if (Array.isArray(data)) {
    return data.map(item => sanitizeData(item, depth + 1));
  }

  // Objetos
  if (typeof data === 'object') {
    const sensitiveFields = [
      'cpfCnpj', 'cpf', 'cnpj',
      'token', 'accessToken', 'refreshToken', 'authorization', 'bearer',
      'password', 'senha', 'secret',
      'taxpayer', 'contribuinte',
      'nome', 'name', 'razão', 'razao',
      'endereco', 'address', 'endereço',
      'email', 'e-mail',
      'telefone', 'phone', 'celular',
      'rg', 'identidade',
      'ccp', 'cci', 'duam',
      'inscricao', 'inscrição',
      'body', 'payload', 'data', // Campos genéricos que podem conter PII
    ];

    const sanitized: any = {};
    for (const [key, value] of Object.entries(data)) {
      const lowerKey = key.toLowerCase();
      const isSensitive = sensitiveFields.some(field =>
        lowerKey.includes(field.toLowerCase())
      );

      if (isSensitive) {
        if (!isDevelopment) {
          // Em produção: sempre redactar
          if (lowerKey.includes('cpf') || lowerKey.includes('cnpj')) {
            sanitized[key] = maskCpfCnpj(value as string);
          } else if (lowerKey.includes('ccp') || lowerKey.includes('cci') || lowerKey.includes('duam')) {
            sanitized[key] = maskIdentifier(value);
          } else if (lowerKey.includes('token') || lowerKey.includes('authorization') || lowerKey.includes('bearer')) {
            sanitized[key] = '[REDACTED_TOKEN]';
          } else {
            sanitized[key] = '[REDACTED]';
          }
        } else {
          // Em desenvolvimento: mascarar mas manter parcialmente visível
          if (lowerKey.includes('cpf') || lowerKey.includes('cnpj')) {
            sanitized[key] = maskCpfCnpj(value as string);
          } else if (lowerKey.includes('token') || lowerKey.includes('authorization')) {
            sanitized[key] = '[REDACTED_TOKEN]';
          } else {
            sanitized[key] = sanitizeData(value, depth + 1);
          }
        }
      } else {
        sanitized[key] = sanitizeData(value, depth + 1);
      }
    }

    return sanitized;
  }

  return data;
}

