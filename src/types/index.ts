export interface AuthResponse {
  type: string;
  token: string;
  // The API might return other fields, but we only need the token
}

export interface Imovel {
  apartamentoImovel?: string;
  blocoImovel?: string;
  cci: number;
  ccp: number;
  cdBairroImovel?: number;
  cdLograImovel?: number;
  cepImovel?: string;
  complementoImovel?: string;
  dsBairroImovel?: string;
  dsLograImovel?: string;
  endereco?: string;
  estadoImovel?: string;
  inscricao_imovel?: string;
  loteImovel?: string;
  numeroImovel?: string;
  proprietario?: string;
  quadraImovel?: string;
  telefoneImovel?: string;
}

export interface Taxpayer {
  apartamento?: string;
  bloco?: string;
  ccp: number;
  cdBairro?: number;
  cdCidade?: number;
  cdLogra?: number;
  cep?: string;
  cnh?: string;
  complemento?: string;
  cpfCnpj: string;
  dataAlteracao?: string;
  dataCadastro?: string;
  dataEmissaoIdentidade?: string;
  dataNascimento?: string;
  bairro?: string;
  dsBairro?: string;
  dsCidade?: string;
  email?: string;
  endereco?: string;
  estado?: string;
  identidade?: string;
  imoveis?: Imovel[];
  lote?: string;
  nome: string;
  nomeFantasia?: string;
  nomeMae?: string;
  nomePai?: string;
  numero?: string;
  orgaoExpIdentidade?: string;
  quadra?: string;
  sexo?: string;
  telefone?: string;
  tipoPessoa?: string;
}

export interface DuamParcelaReceita {
  alqta: number;
  base: number;
  codigoReceita: number;
  duam: number;
  nomeReceita: string;
  parcela: number;
  qtde: number;
  valor: number;
  valorAtualizacao: number;
  valorConvertido: number;
  valorDesconto: number;
  valorDivida: number;
  valorJuros: number;
  valorMulta: number;
}

export interface DuamParcela {
  aviso: number;
  cdBarra: string;
  dataPgto?: string;
  dataVenc: string;
  dataVencAtu?: string;
  dataVencPgto?: string;
  duam: number;
  duamParcelasReceita: DuamParcelaReceita[];
  duamRepacto?: number;
  parcela: number;
  processoDivida?: string;
  strBarra?: string;
  valor: number;
  valorAtualizacao: number;
  valorConvertido: number;
  valorDesconto: number;
  valorDivida: number;
  valorJuros: number;
  valorMulta: number;
  valorPago: number;
}

export interface Debt {
  anoRef: number;
  cci: number;
  ccp: number;
  codigoReceita: number;
  duam: number;
  duamParcelas: DuamParcela[];
  flagPagamento: number;
  flagPagamentoTotal: number;
  inscMunicipal?: number;
  matriculaSaae?: string;
  mesRef: number;
  nomeContribuinte: string;
  nomeReceita: string;
  nrLancamento?: string;
  pagamentoParcelado: number;
  parcelas: number;
}

export interface DebtResponse {
  duams: Debt[];
}

export interface EnderecoImovel {
  apto?: string;
  area?: number;
  areaNome?: string;
  bloco?: string;
  box?: string;
  casa?: string;
  cep?: string;
  codigoBairro?: number;
  codigoLogra?: number;
  complemento?: string;
  edificio?: number;
  lote?: string;
  nomeBairro?: string;
  nomeEdificio?: string;
  nomeLogra?: string;
  numero?: string;
  quadra?: string;
  tipoLogra?: string;
  unidade?: number;
}

export interface DadosImovel {
  codigoImovel?: number;
  endereco?: EnderecoImovel;
  // Campos diretos (para compatibilidade)
  nomeLogra?: string;
  nomeBairro?: string;
  quadra?: string;
  lote?: string;
  apto?: string;
  // Campos alternativos que a API pode retornar
  dsLograImovel?: string;
  dsBairroImovel?: string;
  quadraImovel?: string;
  loteImovel?: string;
  apartamentoImovel?: string;
  nomeLogradouro?: string;
  logradouro?: string;
  bairro?: string;
  apartamento?: string;
  [key: string]: any; // Para outros campos que possam vir da API
}
