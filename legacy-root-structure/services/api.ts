import { API_CREDENTIALS, ENDPOINTS } from '../constants';
import { AuthResponse, Taxpayer, Debt, DadosImovel } from '../types';

/**
 * Removes non-numeric characters from a string
 */
export const cleanCpfCnpj = (value: string): string => {
  return value.replace(/\D/g, '');
};

/**
 * Step 1: Authenticate and get JWT Token
 */
export const gerarToken = async (): Promise<string> => {
  try {
    const response = await fetch(ENDPOINTS.AUTH, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify(API_CREDENTIALS),
    });

    if (!response.ok) {
      throw new Error(`Falha na autenticação: ${response.status} ${response.statusText}`);
    }

    // The API returns the token directly in the body or inside an object?
    // Based on standard JWT flows and the prompt: "Authorization: Bearer <TOKEN_JWT>"
    // Usually the response body is the token string or a JSON with the token.
    // We will assume it returns a generic object that we can extract the text from or JSON.
    const text = await response.text();
    
    // Try parsing as JSON first
    try {
        const json = JSON.parse(text);
        // Common patterns: json.token, json.accessToken, or just the string if the header is text/plain
        return json.token || json.accessToken || text; 
    } catch (e) {
        // If not JSON, return raw text (sometimes tokens are sent as raw string)
        return text;
    }

  } catch (error: any) {
    console.error('Erro ao gerar token:', error);
    throw new Error(error.message || 'Erro de conexão na etapa de autenticação.');
  }
};

/**
 * Step 2: Query Taxpayer details using the Token
 */
export const consultarContribuinte = async (cpfCnpj: string, token: string): Promise<Taxpayer> => {
  const cleanDoc = cleanCpfCnpj(cpfCnpj);
  
  const response = await fetch(`${ENDPOINTS.CONSULTA_CONTRIBUINTE}?cpfCnpj=${cleanDoc}`, {
    method: 'GET',
    headers: {
      'Accept': 'application/json',
      'Authorization': `Bearer ${token}`
    }
  });

  if (!response.ok) {
    if (response.status === 404) {
      throw new Error('Contribuinte não encontrado para o documento informado.');
    }
    throw new Error(`Erro ao consultar contribuinte: ${response.status}`);
  }

  const data = await response.json();
  
  // A API retorna um array com um objeto dentro
  if (Array.isArray(data)) {
    if (data.length === 0) {
      throw new Error('Contribuinte não encontrado para o documento informado.');
    }
    return data[0] as Taxpayer;
  }
  
  // Se não for array, retorna diretamente
  return data as Taxpayer;
};

/**
 * Step 3: Query Debts (DUAMs) using the CCP and Token
 */
export const consultarDebitos = async (ccp: number, token: string): Promise<Debt[]> => {
  const url = `${ENDPOINTS.CONSULTA_DUAMS}?ccp=${ccp}&cci=0&inscricao=0&somenteDivida=true`;
  
  const response = await fetch(url, {
    method: 'GET',
    headers: {
      'Accept': 'application/json',
      'Authorization': `Bearer ${token}`
    }
  });

  if (!response.ok) {
    throw new Error(`Erro ao consultar débitos: ${response.status}`);
  }

  const data = await response.json();
  
  // Verify if data is an array or wrapped in an object
  if (Array.isArray(data)) {
    return data as Debt[];
  } else if (data && Array.isArray(data.duams)) {
      return data.duams as Debt[];
  }
  
  // Fallback if empty or different structure
  return [];
};

/**
 * Query Debts (DUAMs) using the CCI (Cadastro de Contribuinte Imobiliário)
 */
export const consultarDebitosPorCCI = async (cci: number, token: string): Promise<Debt[]> => {
  const url = `${ENDPOINTS.CONSULTA_DUAMS}?ccp=0&cci=${cci}&inscricao=0&somenteDivida=true`;
  
  const response = await fetch(url, {
    method: 'GET',
    headers: {
      'Accept': 'application/json',
      'Authorization': `Bearer ${token}`
    }
  });

  if (!response.ok) {
    throw new Error(`Erro ao consultar débitos do imóvel: ${response.status}`);
  }

  const data = await response.json();
  
  // Verify if data is an array or wrapped in an object
  if (Array.isArray(data)) {
    return data as Debt[];
  } else if (data && Array.isArray(data.duams)) {
      return data.duams as Debt[];
  }
  
  // Fallback if empty or different structure
  return [];
};

/**
 * Step 3.5: Query Properties (Imóveis) by CCP
 */
export const consultarImoveisPorCCP = async (ccp: number, token: string): Promise<DadosImovel[]> => {
  if (ccp <= 0) {
    console.log(`⚠️ CCP inválido: ${ccp}`);
    return [];
  }

  const url = `${ENDPOINTS.CONSULTA_IMOBILIARIA}?ccp=${ccp}`;
  console.log(`🔍 Consultando imóveis para CCP ${ccp} - URL: ${url}`);
  
  try {
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
        'Authorization': `Bearer ${token}`
      }
    });

    console.log(`📡 Resposta da API para CCP ${ccp}:`, response.status, response.statusText);

    if (!response.ok) {
      console.warn(`❌ Erro ao consultar imóveis para CCP ${ccp}: ${response.status} ${response.statusText}`);
      const errorText = await response.text();
      console.warn(`📄 Conteúdo do erro:`, errorText);
      return [];
    }

    const data = await response.json();
    console.log(`📦 Dados retornados para CCP ${ccp}:`, data);
    console.log(`📊 Tipo dos dados:`, Array.isArray(data) ? 'Array' : typeof data);
    
    let imoveis: DadosImovel[] = [];
    
    if (Array.isArray(data)) {
      imoveis = data.map((rawData: any) => {
        const endereco = rawData.endereco || {};
        
        return {
          codigoImovel: rawData.codigoImovel,
          endereco: endereco,
          // Mapear campos do endereco para o nível superior (para facilitar o acesso)
          nomeLogra: endereco.nomeLogra || rawData.nomeLogra || rawData.dsLograImovel || rawData.nomeLogradouro || rawData.logradouro,
          nomeBairro: endereco.nomeBairro || rawData.nomeBairro || rawData.dsBairroImovel || rawData.bairro,
          quadra: endereco.quadra || rawData.quadra || rawData.quadraImovel,
          lote: endereco.lote || rawData.lote || rawData.loteImovel,
          apto: endereco.apto || rawData.apto || rawData.apartamentoImovel || rawData.apartamento,
          ...rawData // Incluir todos os outros campos
        };
      });
      console.log(`✅ Retornado ${imoveis.length} imóveis para CCP ${ccp}`);
    } else if (data && typeof data === 'object') {
      // Se retornar um único objeto, converter para array
      const endereco = data.endereco || {};
      imoveis = [{
        codigoImovel: data.codigoImovel,
        endereco: endereco,
        nomeLogra: endereco.nomeLogra || data.nomeLogra || data.dsLograImovel || data.nomeLogradouro || data.logradouro,
        nomeBairro: endereco.nomeBairro || data.nomeBairro || data.dsBairroImovel || data.bairro,
        quadra: endereco.quadra || data.quadra || data.quadraImovel,
        lote: endereco.lote || data.lote || data.loteImovel,
        apto: endereco.apto || data.apto || data.apartamentoImovel || data.apartamento,
        ...data
      }];
      console.log(`✅ Retornado 1 imóvel para CCP ${ccp}`);
    } else {
      console.warn(`⚠️ Estrutura desconhecida para CCP ${ccp}:`, data);
      return [];
    }
    
    console.log(`🗺️ Total de imóveis mapeados para CCP ${ccp}: ${imoveis.length}`);
    return imoveis;
  } catch (error) {
    console.error(`❌ Erro ao consultar imóveis para CCP ${ccp}:`, error);
    return [];
  }
};

/**
 * Step 3.6: Query Property (Imóvel) details using CCI
 */
export const consultarImovel = async (cci: number, token: string): Promise<DadosImovel | null> => {
  if (cci <= 0) {
    console.log(`⚠️ CCI inválido: ${cci}`);
    return null;
  }

  const url = `${ENDPOINTS.CONSULTA_IMOBILIARIA}?codigoImovel=${cci}`;
  console.log(`🔍 Consultando imóvel CCI ${cci} - URL: ${url}`);
  
  try {
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
        'Authorization': `Bearer ${token}`
      }
    });

    console.log(`📡 Resposta da API para CCI ${cci}:`, response.status, response.statusText);

    if (!response.ok) {
      console.warn(`❌ Erro ao consultar imóvel CCI ${cci}: ${response.status} ${response.statusText}`);
      const errorText = await response.text();
      console.warn(`📄 Conteúdo do erro:`, errorText);
      return null;
    }

    const data = await response.json();
    console.log(`📦 Dados retornados para CCI ${cci}:`, data);
    console.log(`📊 Tipo dos dados:`, Array.isArray(data) ? 'Array' : typeof data);
    
    // A API pode retornar um array ou objeto direto
    let dadosImovel: DadosImovel | null = null;
    let rawData: any = null;
    
    if (Array.isArray(data)) {
      if (data.length > 0) {
        rawData = data[0];
        console.log(`✅ Retornado como array[0] para CCI ${cci}:`, rawData);
      } else {
        console.warn(`⚠️ Array vazio para CCI ${cci}`);
        return null;
      }
    } else if (data && typeof data === 'object') {
      rawData = data;
      console.log(`✅ Retornado como objeto para CCI ${cci}:`, rawData);
    } else {
      console.warn(`⚠️ Estrutura desconhecida para CCI ${cci}:`, data);
      return null;
    }
    
    // Mapear os campos da API para a interface DadosImovel
    // Os campos estão dentro de endereco: endereco.nomeLogra, endereco.nomeBairro, etc.
    const endereco = rawData.endereco || {};
    
    dadosImovel = {
      codigoImovel: rawData.codigoImovel,
      endereco: endereco,
      // Mapear campos do endereco para o nível superior (para facilitar o acesso)
      nomeLogra: endereco.nomeLogra || rawData.nomeLogra || rawData.dsLograImovel || rawData.nomeLogradouro || rawData.logradouro,
      nomeBairro: endereco.nomeBairro || rawData.nomeBairro || rawData.dsBairroImovel || rawData.bairro,
      quadra: endereco.quadra || rawData.quadra || rawData.quadraImovel,
      lote: endereco.lote || rawData.lote || rawData.loteImovel,
      apto: endereco.apto || rawData.apto || rawData.apartamentoImovel || rawData.apartamento,
      ...rawData // Incluir todos os outros campos
    };
    
    console.log(`🗺️ Dados mapeados para CCI ${cci}:`, dadosImovel);
    console.log(`📍 Endereço extraído:`, {
      nomeLogra: dadosImovel.nomeLogra,
      nomeBairro: dadosImovel.nomeBairro,
      quadra: dadosImovel.quadra,
      lote: dadosImovel.lote,
      apto: dadosImovel.apto
    });
    
    return dadosImovel;
  } catch (error) {
    console.error(`❌ Erro ao consultar imóvel CCI ${cci}:`, error);
    return null;
  }
};

/**
 * Step 4: Print/Download DUAM as PDF
 */
export const imprimirDuam = async (
  duam: number,
  ccp: number,
  parcela: number,
  token: string,
  isTodasParcela: boolean = false
): Promise<void> => {
  const url = `${ENDPOINTS.IMPRIMIR_DUAM}?duam=${duam}&parcelas=${parcela}&ccp=${ccp}&isTodasParcela=${isTodasParcela}`;
  
  const response = await fetch(url, {
    method: 'GET',
    headers: {
      'Accept': 'application/pdf',
      'Authorization': `Bearer ${token}`
    }
  });

  if (!response.ok) {
    throw new Error(`Erro ao gerar PDF da DUAM: ${response.status}`);
  }

  // Get the PDF blob
  const blob = await response.blob();
  
  // Create a URL for the blob
  const blobUrl = window.URL.createObjectURL(blob);
  
  // Abrir PDF em nova aba
  const newWindow = window.open(blobUrl, '_blank');
  
  if (newWindow) {
    // Limpar a URL do blob após um tempo para liberar memória
    setTimeout(() => {
      window.URL.revokeObjectURL(blobUrl);
    }, 1000);
  } else {
    // Se o popup foi bloqueado, fazer download como fallback
    console.warn('⚠️ Popup bloqueado, fazendo download do PDF');
    const link = document.createElement('a');
    link.href = blobUrl;
    link.download = `DUAM_${duam}_${parcela > 0 ? `Parcela_${parcela}` : 'Todas'}.pdf`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(blobUrl);
  }
};