import * as XLSX from 'xlsx';
import { Debt, Taxpayer, DuamParcela, DadosImovel } from '../types';

interface ExcelRow {
  DUAM: number | string;
  Receita: string;
  'Código Receita': number | string;
  CCI: number | string;
  'Inscrição Imóvel': string;
  'Referência (Mês/Ano)': string;
  Parcela: number | string;
  'Data Vencimento': string;
  'Data Vencimento Atualizado': string;
  'Data Pagamento': string;
  'Valor Saldo': number;
  'Valor Juros': number;
  'Valor Multa': number;
  'Valor Atualização': number;
  'Valor Desconto': number;
  'Valor Pago': number;
  'Valor da Dívida': number;
  'Flag Pagamento': string;
  'Status': string;
  'Logradouro': string;
  'Bairro': string;
  'Quadra': string;
  'Lote': string;
  'Apartamento': string;
  'Nome Contribuinte': string;
  'CPF/CNPJ': string;
  'CCP': number | string;
}

const formatCurrency = (value: number): number => {
  if (!value || isNaN(value)) return 0;
  return Number(value.toFixed(2));
};

const formatDate = (dateString?: string): string => {
  if (!dateString) return '-';
  try {
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return dateString;
    return new Intl.DateTimeFormat('pt-BR').format(date);
  } catch (e) {
    return dateString;
  }
};

const formatCpfCnpj = (cpfCnpj: string): string => {
  if (!cpfCnpj) return '-';
  const clean = cpfCnpj.replace(/\D/g, '');
  if (clean.length === 11) {
    return clean.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4');
  } else if (clean.length === 14) {
    return clean.replace(
      /(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/,
      '$1.$2.$3/$4-$5'
    );
  }
  return cpfCnpj;
};

const getStatus = (debt: Debt, parcela?: DuamParcela): string => {
  if (debt.flagPagamentoTotal === 1) {
    return 'Pago';
  }
  if (parcela && parcela.valorPago > 0) {
    return 'Parcial';
  }
  return 'Pendente';
};

const getFlagPagamentoValue = (flagPagamento: number | string | undefined): number => {
  if (typeof flagPagamento === 'string') {
    return parseInt(flagPagamento, 10);
  }
  return flagPagamento ?? 0;
};

const formatFlagPagamento = (flagPagamento: number | string | undefined): string => {
  const value = getFlagPagamentoValue(flagPagamento);
  return value === 1 ? 'Sim' : 'Não';
};

const getImovelInfo = (
  debt: Debt,
  dadosImoveis: Map<number, DadosImovel>
): {
  logradouro: string;
  bairro: string;
  quadra: string;
  lote: string;
  apartamento: string;
  inscricao: string;
} => {
  const dadosImovel = debt.cci > 0 ? dadosImoveis.get(debt.cci) : null;

  const nomeLogra =
    dadosImovel?.nomeLogra ||
    dadosImovel?.dsLograImovel ||
    dadosImovel?.nomeLogradouro ||
    dadosImovel?.logradouro ||
    '-';

  const nomeBairro =
    dadosImovel?.nomeBairro ||
    dadosImovel?.dsBairroImovel ||
    dadosImovel?.bairro ||
    '-';

  const quadra =
    dadosImovel?.quadra || dadosImovel?.quadraImovel
      ? String(dadosImovel?.quadra || dadosImovel?.quadraImovel)
      : '-';

  const lote =
    dadosImovel?.lote || dadosImovel?.loteImovel
      ? String(dadosImovel?.lote || dadosImovel?.loteImovel)
      : '-';

  const apto =
    dadosImovel?.apto ||
    dadosImovel?.apartamentoImovel ||
    dadosImovel?.apartamento
      ? String(
          dadosImovel?.apto ||
            dadosImovel?.apartamentoImovel ||
            dadosImovel?.apartamento
        )
      : '-';

  const inscricao =
    dadosImovel?.inscricaoImovel ||
    (dadosImovel as any)?.inscricao_imovel ||
    '-';

  return {
    logradouro: nomeLogra,
    bairro: nomeBairro,
    quadra,
    lote,
    apartamento: apto,
    inscricao,
  };
};

export const exportDebtsToExcel = (
  debts: Debt[],
  taxpayer: Taxpayer | null | undefined,
  dadosImoveis: Map<number, DadosImovel>
): void => {
  const rows: ExcelRow[] = [];

  debts.forEach(debt => {
    const imovelInfo = getImovelInfo(debt, dadosImoveis);
    const referencia = debt.mesRef
      ? `${debt.mesRef.toString().padStart(2, '0')}/${debt.anoRef}`
      : String(debt.anoRef || '-');

    // Se não houver parcelas, criar uma linha com os dados do débito
    if (!debt.duamParcelas || debt.duamParcelas.length === 0) {
      rows.push({
        DUAM: debt.duam,
        Receita: debt.nomeReceita || '-',
        'Código Receita': debt.codigoReceita || '-',
        CCI: debt.cci || '-',
        'Inscrição Imóvel': imovelInfo.inscricao,
        'Referência (Mês/Ano)': referencia,
        Parcela: '-',
        'Data Vencimento': '-',
        'Data Vencimento Atualizado': '-',
        'Data Pagamento': '-',
        'Valor Saldo': 0,
        'Valor Juros': 0,
        'Valor Multa': 0,
        'Valor Atualização': 0,
        'Valor Desconto': 0,
        'Valor Pago': 0,
        'Valor da Dívida': 0,
        'Flag Pagamento': formatFlagPagamento(debt.flagPagamento),
        'Status': getStatus(debt),
        'Logradouro': imovelInfo.logradouro,
        'Bairro': imovelInfo.bairro,
        'Quadra': imovelInfo.quadra,
        'Lote': imovelInfo.lote,
        'Apartamento': imovelInfo.apartamento,
        'Nome Contribuinte': debt.nomeContribuinte || taxpayer?.nome || '-',
        'CPF/CNPJ': taxpayer?.cpfCnpj ? formatCpfCnpj(taxpayer.cpfCnpj) : '-',
        'CCP': debt.ccp || taxpayer?.ccp || '-',
      });
    } else {
      // Processar cada parcela
      const flagPagamentoNum = getFlagPagamentoValue(debt.flagPagamento);
      const isPago = flagPagamentoNum === 1;
      const isNaoPago = flagPagamentoNum === 0;
      
      debt.duamParcelas.forEach(parcela => {
        const isParcelaZero = parcela.parcela === 0;
        
        // Se flagPagamento = 0 ("Não"), mostrar APENAS parcela 0
        if (isNaoPago && !isParcelaZero) {
          return; // Pular todas as parcelas que não são 0 quando flagPagamento = 0
        }
        
        // Se flagPagamento = 1 ("Sim"), não mostrar parcela 0
        if (isPago && isParcelaZero) {
          return; // Pular parcela 0 quando flagPagamento = 1
        }

        const valorSaldo = formatCurrency(
          parcela.valorConvertido || parcela.valor || 0
        );
        const valorJuros = formatCurrency(parcela.valorJuros || 0);
        const valorMulta = formatCurrency(parcela.valorMulta || 0);
        const valorAtualizacao = formatCurrency(parcela.valorAtualizacao || 0);
        const valorDesconto = formatCurrency(parcela.valorDesconto || 0);
        const valorPago = formatCurrency(parcela.valorPago || 0);
        const valorDivida = formatCurrency(
          parcela.valorDivida || parcela.valor || 0
        );

        rows.push({
          DUAM: debt.duam,
          Receita: debt.nomeReceita || '-',
          'Código Receita': debt.codigoReceita || '-',
          CCI: debt.cci || '-',
          'Inscrição Imóvel': imovelInfo.inscricao,
          'Referência (Mês/Ano)': referencia,
          Parcela: parcela.parcela,
          'Data Vencimento': formatDate(parcela.dataVenc),
          'Data Vencimento Atualizado': formatDate(parcela.dataVencAtu),
          'Data Pagamento': formatDate(parcela.dataPgto),
          'Valor Saldo': valorSaldo,
          'Valor Juros': valorJuros,
          'Valor Multa': valorMulta,
          'Valor Atualização': valorAtualizacao,
          'Valor Desconto': valorDesconto,
          'Valor Pago': valorPago,
          'Valor da Dívida': valorDivida,
          'Flag Pagamento': formatFlagPagamento(debt.flagPagamento),
          'Status': getStatus(debt, parcela),
          'Logradouro': imovelInfo.logradouro,
          'Bairro': imovelInfo.bairro,
          'Quadra': imovelInfo.quadra,
          'Lote': imovelInfo.lote,
          'Apartamento': imovelInfo.apartamento,
          'Nome Contribuinte': debt.nomeContribuinte || taxpayer?.nome || '-',
          'CPF/CNPJ': taxpayer?.cpfCnpj ? formatCpfCnpj(taxpayer.cpfCnpj) : '-',
          'CCP': debt.ccp || taxpayer?.ccp || '-',
        });
      });
    }
  });

  // Criar workbook e worksheet
  const worksheet = XLSX.utils.json_to_sheet(rows);

  // Ajustar larguras das colunas
  const columnWidths = [
    { wch: 10 }, // DUAM
    { wch: 30 }, // Receita
    { wch: 15 }, // Código Receita
    { wch: 10 }, // CCI
    { wch: 15 }, // Inscrição Imóvel
    { wch: 15 }, // Referência
    { wch: 10 }, // Parcela
    { wch: 15 }, // Data Vencimento
    { wch: 20 }, // Data Vencimento Atualizado
    { wch: 15 }, // Data Pagamento
    { wch: 15 }, // Valor Saldo
    { wch: 15 }, // Valor Juros
    { wch: 15 }, // Valor Multa
    { wch: 15 }, // Valor Atualização
    { wch: 15 }, // Valor Desconto
    { wch: 15 }, // Valor Pago
    { wch: 15 }, // Valor da Dívida
    { wch: 12 }, // Flag Pagamento
    { wch: 12 }, // Status
    { wch: 30 }, // Logradouro
    { wch: 20 }, // Bairro
    { wch: 10 }, // Quadra
    { wch: 10 }, // Lote
    { wch: 12 }, // Apartamento
    { wch: 40 }, // Nome Contribuinte
    { wch: 18 }, // CPF/CNPJ
    { wch: 12 }, // CCP
  ];
  worksheet['!cols'] = columnWidths;

  // Criar workbook
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Débitos Tributários');

  // Gerar nome do arquivo com data e hora
  const now = new Date();
  const dateStr = now.toISOString().split('T')[0].replace(/-/g, '');
  const timeStr = now.toTimeString().split(' ')[0].replace(/:/g, '');
  const fileName = `debitos_tributarios_${dateStr}_${timeStr}.xlsx`;

  // Salvar arquivo
  XLSX.writeFile(workbook, fileName);
};

