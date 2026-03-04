export const API_BASE_URL =
  'https://araguaina.prodataweb.inf.br/sigintegracaorest';

// Credenciais carregadas do arquivo .env por questões de segurança
export const API_CREDENTIALS = {
  username: import.meta.env.VITE_API_USERNAME || '',
  senha: import.meta.env.VITE_API_SENHA || '',
};

export const ENDPOINTS = {
  AUTH: `${API_BASE_URL}/auth`,
  CONSULTA_CONTRIBUINTE: `${API_BASE_URL}/arrecadacao/consultaContribuinte`,
  CONSULTA_DUAMS: `${API_BASE_URL}/arrecadacao/consultaDuams`,
  CONSULTA_IMOBILIARIA: `${API_BASE_URL}/arrecadacao/consultaImobiliaria`,
  IMPRIMIR_DUAM: `${API_BASE_URL}/arrecadacao/imprimirDuam`,
};

// Configurações do WhatsApp
// Formato: código do país + DDD + número (sem caracteres especiais)
// Exemplo: 5562999999999 (55 = Brasil, 62 = DDD de Araguaína, 999999999 = número)
export const WHATSAPP_CONFIG = {
  NUMBER: import.meta.env.VITE_WHATSAPP_NUMBER || '556334125572',
  DEFAULT_MESSAGE:
    'Olá! Gostaria de obter mais informações sobre débitos tributários.',
};
