import React, { useState, useMemo, useEffect } from 'react';
import { Debt, DuamParcela, Taxpayer, DadosImovel, Imovel } from '../types';
import { imprimirDuam } from '../lib/api';
import { jsPDF } from 'jspdf';
import { useToast } from '../hooks/useToast';
import { exportDebtsToExcel } from '../lib/excelExport';
import { logger } from '../shared/utils/logger';

interface DebtTableProps {
  debts: Debt[];
  ccp: number;
  token: string;
  taxpayer?: Taxpayer | null;
  cndUrl?: string; // URL para gerar CND (opcional, padrão: debito-contribuinte)
}

const formatCurrency = (value: number) => {
  if (!value || isNaN(value)) return 'R$ 0,00';
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value);
};

const parseDateSafe = (value?: string): Date | null => {
  if (!value) return null;

  // Evita deslocamento de fuso em datas no formato YYYY-MM-DD
  const dateOnlyMatch = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (dateOnlyMatch) {
    const [, year, month, day] = dateOnlyMatch;
    return new Date(Number(year), Number(month) - 1, Number(day));
  }

  // Evita deslocamento de fuso em datetime sem timezone explícito
  const dateTimeNoTzMatch = value.match(
    /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/
  );
  if (dateTimeNoTzMatch) {
    const [, year, month, day, hour, minute, second] = dateTimeNoTzMatch;
    return new Date(
      Number(year),
      Number(month) - 1,
      Number(day),
      Number(hour),
      Number(minute),
      Number(second || 0)
    );
  }

  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
};

const formatDate = (dateString?: string) => {
  if (!dateString) return '-';
  try {
    const date = parseDateSafe(dateString);
    if (!date) return dateString;
    return new Intl.DateTimeFormat('pt-BR').format(date);
  } catch (e) {
    return dateString;
  }
};

const formatCpfCnpj = (cpfCnpj: string): string => {
  if (!cpfCnpj) return '-';
  const clean = cpfCnpj.replace(/\D/g, '');
  if (clean.length === 11) {
    // CPF: 000.000.000-00
    return clean.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4');
  } else if (clean.length === 14) {
    // CNPJ: 00.000.000/0000-00
    return clean.replace(
      /(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/,
      '$1.$2.$3/$4-$5'
    );
  }
  return cpfCnpj;
};

const formatAddress = (taxpayer: Taxpayer): string => {
  const parts: string[] = [];
  if (taxpayer.endereco) parts.push(taxpayer.endereco);
  if (taxpayer.numero) parts.push(`nº ${taxpayer.numero}`);
  if (taxpayer.complemento) parts.push(taxpayer.complemento);
  if (taxpayer.dsBairro || taxpayer.bairro)
    parts.push(taxpayer.dsBairro || taxpayer.bairro);
  if (taxpayer.quadra) parts.push(`Quadra ${taxpayer.quadra}`);
  if (taxpayer.lote) parts.push(`Lote ${taxpayer.lote}`);
  if (taxpayer.apartamento) parts.push(`Apt ${taxpayer.apartamento}`);
  if (taxpayer.bloco) parts.push(`Bloco ${taxpayer.bloco}`);
  if (taxpayer.dsCidade) parts.push(taxpayer.dsCidade);
  if (taxpayer.estado) parts.push(taxpayer.estado);
  if (taxpayer.cep) parts.push(`CEP: ${taxpayer.cep}`);
  return parts.filter(Boolean).join(', ') || '-';
};

const isVencimentoEmAtraso = (
  dataVenc?: string,
  dataPgto?: string
): boolean => {
  if (!dataVenc) return false;
  if (dataPgto) return false; // Se já foi pago, não está em atraso

  try {
    const vencimento = parseDateSafe(dataVenc);
    if (!vencimento) return false;
    const hoje = new Date();
    hoje.setHours(0, 0, 0, 0);
    vencimento.setHours(0, 0, 0, 0);

    return vencimento < hoje;
  } catch (e) {
    return false;
  }
};

const getStatusBadge = (debt: Debt, parcela?: DuamParcela) => {
  if (debt.flagPagamentoTotal === 1) {
    return (
      <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-green-100 text-green-800">
        Pago
      </span>
    );
  }
  if (parcela && parcela.valorPago > 0) {
    return (
      <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-yellow-100 text-yellow-800">
        Parcial
      </span>
    );
  }
  return (
    <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-red-100 text-red-800">
      Pendente
    </span>
  );
};

// Função para converter Imovel[] (da API de contribuinte) para Map<CCI, DadosImovel>
const converterImoveisParaMap = (
  imoveis: Imovel[] | undefined
): Map<number, DadosImovel> => {
  const map = new Map<number, DadosImovel>();

  if (!imoveis || imoveis.length === 0) {
    return map;
  }

  imoveis.forEach(imovel => {
    if (imovel.cci > 0) {
      const dadosImovel: DadosImovel = {
        codigoImovel: imovel.cci,
        inscricaoImovel: imovel.inscricao_imovel,
        // Mapear campos do endereço
        nomeLogra: imovel.dsLograImovel,
        nomeBairro: imovel.dsBairroImovel,
        quadra: imovel.quadraImovel,
        lote: imovel.loteImovel,
        apto: imovel.apartamentoImovel,
        numero: imovel.numeroImovel,
        endereco: imovel.endereco,
        estado: imovel.estadoImovel,
        // Campos alternativos para compatibilidade
        dsLograImovel: imovel.dsLograImovel,
        dsBairroImovel: imovel.dsBairroImovel,
        quadraImovel: imovel.quadraImovel,
        loteImovel: imovel.loteImovel,
        apartamentoImovel: imovel.apartamentoImovel,
        blocoImovel: imovel.blocoImovel,
        cepImovel: imovel.cepImovel,
        complementoImovel: imovel.complementoImovel,
        cdBairroImovel: imovel.cdBairroImovel,
        cdLograImovel: imovel.cdLograImovel,
        proprietario: imovel.proprietario,
        telefoneImovel: imovel.telefoneImovel,
        // Incluir todos os campos originais
        ...imovel,
      };
      map.set(imovel.cci, dadosImovel);
    }
  });

  return map;
};

const DebtTable: React.FC<DebtTableProps> = ({
  debts,
  ccp,
  token,
  taxpayer,
  cndUrl,
}) => {
  const toast = useToast();
  const [expandedDuams, setExpandedDuams] = useState<Set<number>>(new Set());
  const [printingDuams, setPrintingDuams] = useState<Set<string>>(new Set());
  const [generatingExtract, setGeneratingExtract] = useState(false);
  const [exportingExcel, setExportingExcel] = useState(false);
  const [itemsPerPage, setItemsPerPage] = useState(20); // Quantidade inicial de itens a mostrar
  const [showCNDModal, setShowCNDModal] = useState(false);
  const [showWhatsAppAlert, setShowWhatsAppAlert] = useState(false);
  const [hoveredGroup, setHoveredGroup] = useState<string | null>(null);
  const [expandedDuamDetails, setExpandedDuamDetails] = useState<Set<number>>(new Set());

  // Converter imoveis do taxpayer para Map<CCI, DadosImovel>
  const dadosImoveis = useMemo(() => {
    return converterImoveisParaMap(taxpayer?.imoveis);
  }, [taxpayer?.imoveis]);

  // Filtros
  const [filtroReceita, setFiltroReceita] = useState<string>('');
  const [filtroCCI, setFiltroCCI] = useState<string>('');
  const [filtroDataVencimentoInicio, setFiltroDataVencimentoInicio] =
    useState<string>('');
  const [filtroDataVencimentoFim, setFiltroDataVencimentoFim] =
    useState<string>('');
  const [filtroNomeLogra, setFiltroNomeLogra] = useState<string>('');
  const [filtroNomeBairro, setFiltroNomeBairro] = useState<string>('');
  const [filtroQuadra, setFiltroQuadra] = useState<string>('');
  const [filtroLote, setFiltroLote] = useState<string>('');
  const [filtroApto, setFiltroApto] = useState<string>('');

  const handlePrintDuam = async (
    e: React.MouseEvent,
    duam: number,
    parcela: number = 0,
    isTodasParcela: boolean = false
  ) => {
    e.stopPropagation(); // Previne o toggle do expand

    const printKey = `${duam}_${parcela}_${isTodasParcela}`;
    setPrintingDuams(prev => new Set(prev).add(printKey));

    try {
      await imprimirDuam(duam, ccp, parcela, token, isTodasParcela);
    } catch (error: any) {
      logger.errorSafe(error, 'imprimirDUAM');
      const errorMessage = error?.message || error?.toString() || 'Erro desconhecido';
      
      // Verificar se é erro "Failed to fetch" e mostrar alerta com WhatsApp
      if (errorMessage.includes('Failed to fetch') || errorMessage.includes('NetworkError') || errorMessage.includes('fetch')) {
        setShowWhatsAppAlert(true);
      } else {
        toast.error(`Erro ao gerar PDF: ${errorMessage}`);
      }
    } finally {
      setPrintingDuams(prev => {
        const newSet = new Set(prev);
        newSet.delete(printKey);
        return newSet;
      });
    }
  };

  const toggleExpand = (duam: number) => {
    const newExpanded = new Set(expandedDuams);
    if (newExpanded.has(duam)) {
      newExpanded.delete(duam);
    } else {
      newExpanded.add(duam);
    }
    setExpandedDuams(newExpanded);
  };

  const toggleDuamDetails = (duam: number) => {
    const newExpanded = new Set(expandedDuamDetails);
    if (newExpanded.has(duam)) {
      newExpanded.delete(duam);
    } else {
      newExpanded.add(duam);
    }
    setExpandedDuamDetails(newExpanded);
  };

  // Função para filtrar débitos
  const filtrarDebitos = () => {
    return debts.filter(debt => {
      // Filtrar DUAMs integralmente pagos (flagPagamentoTotal = 1)
      // Mesmo com somenteDivida=true, a API pode retornar DUAMs completamente pagos
      const flagPagamentoTotalNum =
        typeof debt.flagPagamentoTotal === 'string'
          ? parseInt(debt.flagPagamentoTotal, 10)
          : debt.flagPagamentoTotal;
      if (flagPagamentoTotalNum === 1) {
        // DUAM está integralmente pago - remover da lista
        return false;
      }

      // flagPagamento = 1 significa parcialmente pago (ainda tem dívidas pendentes), então mantém

      // Filtro por Receita
      if (
        filtroReceita &&
        !debt.nomeReceita?.toLowerCase().includes(filtroReceita.toLowerCase())
      ) {
        return false;
      }

      // Filtro por CCI
      if (filtroCCI && debt.cci.toString() !== filtroCCI) {
        return false;
      }

      // Filtro por Data de Vencimento (intervalo)
      if (filtroDataVencimentoInicio || filtroDataVencimentoFim) {
        const dataInicio = filtroDataVencimentoInicio
          ? parseDateSafe(filtroDataVencimentoInicio)
          : null;
        const dataFim = filtroDataVencimentoFim
          ? parseDateSafe(filtroDataVencimentoFim)
          : null;

        if (dataInicio) dataInicio.setHours(0, 0, 0, 0);
        if (dataFim) dataFim.setHours(23, 59, 59, 999);

        const temParcelaNoIntervalo = debt.duamParcelas?.some(parcela => {
          const dataVenc = parseDateSafe(parcela.dataVencAtu || parcela.dataVenc);
          if (!dataVenc) return false;
          dataVenc.setHours(0, 0, 0, 0);

          const dentroDoIntervalo =
            (!dataInicio || dataVenc >= dataInicio) &&
            (!dataFim || dataVenc <= dataFim);

          return dentroDoIntervalo;
        });

        if (!temParcelaNoIntervalo) {
          return false;
        }
      }

      // Filtros por dados do imóvel (se houver CCI > 0)
      if (debt.cci > 0) {
        const dadosImovel = dadosImoveis.get(debt.cci);

        if (dadosImovel) {
          // Extrair valores com fallback para diferentes nomes de campos
          const nomeLogra =
            dadosImovel.endereco?.nomeLogra ||
            dadosImovel.nomeLogra ||
            dadosImovel.dsLograImovel ||
            dadosImovel.nomeLogradouro ||
            dadosImovel.logradouro;
          const nomeBairro =
            dadosImovel.endereco?.nomeBairro ||
            dadosImovel.nomeBairro ||
            dadosImovel.dsBairroImovel ||
            dadosImovel.bairro;
          const quadra =
            dadosImovel.endereco?.quadra ||
            dadosImovel.quadra ||
            dadosImovel.quadraImovel;
          const lote =
            dadosImovel.endereco?.lote ||
            dadosImovel.lote ||
            dadosImovel.loteImovel;
          const apto =
            dadosImovel.endereco?.apto ||
            dadosImovel.apto ||
            dadosImovel.apartamentoImovel ||
            dadosImovel.apartamento;

          // Filtro por Logradouro
          if (
            filtroNomeLogra &&
            (!nomeLogra ||
              !nomeLogra.toLowerCase().includes(filtroNomeLogra.toLowerCase()))
          ) {
            return false;
          }

          // Filtro por Bairro
          if (
            filtroNomeBairro &&
            (!nomeBairro ||
              !nomeBairro
                .toLowerCase()
                .includes(filtroNomeBairro.toLowerCase()))
          ) {
            return false;
          }

          // Filtro por Quadra
          if (filtroQuadra) {
            const quadraStr = quadra ? String(quadra) : '';
            if (quadraStr !== filtroQuadra) {
              return false;
            }
          }

          // Filtro por Lote
          if (filtroLote) {
            const loteStr = lote ? String(lote) : '';
            if (loteStr !== filtroLote) {
              return false;
            }
          }

          // Filtro por Apartamento
          if (filtroApto) {
            const aptoStr = apto ? String(apto) : '';
            if (aptoStr !== filtroApto) {
              return false;
            }
          }
        } else {
          // Se não tem dados do imóvel carregados mas há filtros de imóvel ativos, excluir
          if (
            filtroNomeLogra ||
            filtroNomeBairro ||
            filtroQuadra ||
            filtroLote ||
            filtroApto
          ) {
            return false;
          }
        }
      } else {
        // Se não tem CCI mas há filtros de imóvel, excluir
        if (
          filtroNomeLogra ||
          filtroNomeBairro ||
          filtroQuadra ||
          filtroLote ||
          filtroApto
        ) {
          return false;
        }
      }

      return true;
    });
  };

  const debtsFiltrados = filtrarDebitos();

  // Função para agrupar débitos por CCI ou por Receita
  interface DebtGroup {
    type: 'cci' | 'receita';
    key: number | string;
    label: string;
    debts: Debt[];
    imovelInfo?: DadosImovel;
  }

  const agruparDebitos = useMemo((): DebtGroup[] => {
    const gruposPorCCI = new Map<number, Debt[]>();
    const gruposPorReceita = new Map<string, Debt[]>();

    debtsFiltrados.forEach(debt => {
      const cci = debt.cci || 0;

      if (cci > 0) {
        // Agrupar por CCI
        if (!gruposPorCCI.has(cci)) {
          gruposPorCCI.set(cci, []);
        }
        gruposPorCCI.get(cci)!.push(debt);
      } else {
        // Agrupar por receita quando não há CCI
        const receita = debt.nomeReceita || 'Sem Receita';
        if (!gruposPorReceita.has(receita)) {
          gruposPorReceita.set(receita, []);
        }
        gruposPorReceita.get(receita)!.push(debt);
      }
    });

    const grupos: DebtGroup[] = [];

    // Adicionar grupos por CCI
    Array.from(gruposPorCCI.entries())
      .sort((a, b) => b[0] - a[0]) // Ordenar por CCI decrescente
      .forEach(([cci, debts]) => {
        // Ordenar débitos por ano crescente
        debts.sort((a, b) => {
          const anoA = a.anoRef || 0;
          const anoB = b.anoRef || 0;
          return anoA - anoB; // Ordenação crescente
        });

        const imovelInfo = dadosImoveis.get(cci);
        const nomeLogra =
          imovelInfo?.nomeLogra ||
          imovelInfo?.dsLograImovel ||
          imovelInfo?.nomeLogradouro ||
          imovelInfo?.logradouro ||
          '';
        const nomeBairro =
          imovelInfo?.nomeBairro ||
          imovelInfo?.dsBairroImovel ||
          imovelInfo?.bairro ||
          '';
        const quadra = imovelInfo?.quadra || imovelInfo?.quadraImovel || '';
        const lote = imovelInfo?.lote || imovelInfo?.loteImovel || '';
        const apto =
          imovelInfo?.apto ||
          imovelInfo?.apartamentoImovel ||
          imovelInfo?.apartamento ||
          '';

        const partes: string[] = [];
        if (nomeLogra) partes.push(nomeLogra);
        if (quadra) partes.push(`Quadra ${quadra}`);
        if (lote) partes.push(`Lote ${lote}`);
        if (apto) partes.push(`Apt ${apto}`);
        if (nomeBairro) partes.push(nomeBairro);

        const label =
          partes.length > 0
            ? `CCI ${cci} - ${partes.join(', ')}`
            : `CCI ${cci}`;

        grupos.push({
          type: 'cci',
          key: cci,
          label,
          debts,
          imovelInfo,
        });
      });

    // Adicionar grupos por receita
    Array.from(gruposPorReceita.entries())
      .sort((a, b) => a[0].localeCompare(b[0])) // Ordenar alfabeticamente
      .forEach(([receita, debts]) => {
        // Ordenar débitos por ano crescente
        debts.sort((a, b) => {
          const anoA = a.anoRef || 0;
          const anoB = b.anoRef || 0;
          return anoA - anoB; // Ordenação crescente
        });

        grupos.push({
          type: 'receita',
          key: receita,
          label: receita,
          debts,
        });
      });

    return grupos;
  }, [debtsFiltrados, dadosImoveis]);

  // Resetar paginação quando os filtros mudarem
  useEffect(() => {
    setItemsPerPage(20);
  }, [
    filtroReceita,
    filtroCCI,
    filtroDataVencimentoInicio,
    filtroDataVencimentoFim,
    filtroNomeLogra,
    filtroNomeBairro,
    filtroQuadra,
    filtroLote,
    filtroApto,
  ]);

  // Paginação: calcular quantos grupos mostrar
  let debtsCount = 0;
  let gruposParaExibir: DebtGroup[] = [];
  let temMaisItens = false;

  for (const grupo of agruparDebitos) {
    if (debtsCount + grupo.debts.length <= itemsPerPage) {
      gruposParaExibir.push(grupo);
      debtsCount += grupo.debts.length;
    } else {
      // Adicionar parcialmente se ainda há espaço
      const restante = itemsPerPage - debtsCount;
      if (restante > 0) {
        gruposParaExibir.push({
          ...grupo,
          debts: grupo.debts.slice(0, restante),
        });
        debtsCount += restante;
      }
      temMaisItens = true;
      break;
    }
  }

  if (debtsCount < debtsFiltrados.length) {
    temMaisItens = true;
  }

  const totalItens = debtsFiltrados.length;

  const handleVerMais = () => {
    // Aumentar em 20 itens a cada clique
    setItemsPerPage(prev => prev + 20);
  };

  const calculateTotalDebt = () => {
    let total = 0;
    debtsFiltrados.forEach(debt => {
      debt.duamParcelas?.forEach(parcela => {
        const flagPagamentoNum =
          typeof debt.flagPagamento === 'string'
            ? parseInt(debt.flagPagamento, 10)
            : debt.flagPagamento;
        const parcelaNum =
          typeof parcela.parcela === 'string'
            ? parseInt(parcela.parcela, 10)
            : parcela.parcela;
        const isParcelaZero = parcelaNum === 0;

        // Se flagPagamento = 0, considerar apenas parcela 0 e usar apenas valorDivida
        if (flagPagamentoNum === 0) {
          if (isParcelaZero) {
            total += parcela.valorDivida || 0;
          }
        } else {
          // Para outros casos, não incluir parcela 0 se flagPagamento for igual a 1
          const isPago = flagPagamentoNum === 1;
          if (!(isPago && isParcelaZero)) {
            total += parcela.valorDivida || parcela.valor || 0;
          }
        }
      });
    });
    return total;
  };

  // Obter lista única de receitas para o filtro
  const receitasUnicas = Array.from(
    new Set(debts.map(debt => debt.nomeReceita).filter(Boolean))
  ).sort();

  // Obter lista única de CCIs para o filtro
  const ccisUnicos = Array.from(
    new Set(
      debts
        .map(debt => debt.cci)
        .filter(cci => cci !== undefined && cci !== null && cci > 0) as number[]
    )
  ).sort((a, b) => Number(a) - Number(b));

  // Obter listas únicas para filtros de imóvel
  logger.debug('Gerando filtros. Total de imóveis:', dadosImoveis.size);
  logger.debug('Dados dos imóveis:', Array.from(dadosImoveis.entries()));

  const nomesLogra = Array.from(
    new Set(
      Array.from(dadosImoveis.values())
        .map((imovel: DadosImovel) => {
          const valor =
            imovel.nomeLogra ||
            imovel.dsLograImovel ||
            imovel.nomeLogradouro ||
            imovel.logradouro;
          return valor;
        })
        .filter((nome): nome is string => Boolean(nome))
    )
  ).sort();

  const nomesBairro = Array.from(
    new Set(
      Array.from(dadosImoveis.values())
        .map((imovel: DadosImovel) => {
          const valor =
            imovel.nomeBairro || imovel.dsBairroImovel || imovel.bairro;
          return valor;
        })
        .filter((nome): nome is string => Boolean(nome))
    )
  ).sort();

  const quadras = Array.from(
    new Set(
      Array.from(dadosImoveis.values())
        .map((imovel: DadosImovel) => {
          const valor = imovel.quadra || imovel.quadraImovel;
          return valor ? String(valor) : null;
        })
        .filter((quadra): quadra is string => Boolean(quadra))
    )
  ).sort();

  const lotes = Array.from(
    new Set(
      Array.from(dadosImoveis.values())
        .map((imovel: DadosImovel) => {
          const valor = imovel.lote || imovel.loteImovel;
          return valor ? String(valor) : null;
        })
        .filter((lote): lote is string => Boolean(lote))
    )
  ).sort();

  const aptos = Array.from(
    new Set(
      Array.from(dadosImoveis.values())
        .map((imovel: DadosImovel) => {
          const valor =
            imovel.apto || imovel.apartamentoImovel || imovel.apartamento;
          return valor ? String(valor) : null;
        })
        .filter((apto): apto is string => Boolean(apto))
    )
  ).sort();

  logger.debug('Filtros gerados:', {
    nomesLogra: nomesLogra.length,
    nomesBairro: nomesBairro.length,
    quadras: quadras.length,
    lotes: lotes.length,
    aptos: aptos.length,
  });

  const gerarCND = () => {
    if (!taxpayer?.cpfCnpj) {
      toast.error(
        'CPF/CNPJ não encontrado. Por favor, faça uma nova consulta.'
      );
      return;
    }

    // Remover formatação do CPF/CNPJ (apenas números)
    const cpfCnpjLimpo = taxpayer.cpfCnpj.replace(/\D/g, '');

    // URL do SIG para gerar CND
    // SEGURANÇA: Não salvar CPF/CNPJ em sessionStorage
    // Tentar passar via URL query parameter (se a página externa suportar)
    // Usa a URL fornecida via prop ou o padrão (debito-contribuinte)
    const defaultUrl =
      'https://araguaina.prodataweb.inf.br/sig/app.html#/servicosonline/debito-contribuinte';
    const sigUrl = cndUrl || defaultUrl;

    // Mostrar modal com instruções IMEDIATAMENTE ao clicar
    setShowCNDModal(true);

    // Abrir link em nova aba APÓS 3 segundos
    setTimeout(() => {
      const newWindow = window.open(sigUrl, '_blank');

      if (newWindow) {
        // Tentar automatizar após a página carregar (pode não funcionar devido a CORS)
        setTimeout(() => {
          try {
            // Tentar injetar script via postMessage (requer que a página externa esteja preparada)
            newWindow.postMessage(
              {
                type: 'FILL_CPF_CNPJ',
                cpfCnpj: cpfCnpjLimpo,
              },
              '*'
            );
          } catch (e) {
            logger.debug('Automação parcial: A página será aberta e você precisará seguir as instruções.');
          }
        }, 2000);
      } else {
        toast.error(
          'Não foi possível abrir a página. Verifique se os pop-ups estão bloqueados.'
        );
      }
    }, 4000);
  };

  const handleExportToExcel = () => {
    try {
      setExportingExcel(true);
      // Usar os dados filtrados, assim como no PDF
      const debtsFiltrados = filtrarDebitos();
      exportDebtsToExcel(debtsFiltrados, taxpayer, dadosImoveis);
      toast.success('Arquivo Excel gerado com sucesso!');
    } catch (error: any) {
      logger.errorSafe(error, 'exportToExcel');
      toast.error(
        `Erro ao exportar para Excel: ${error.message || 'Erro desconhecido'}`
      );
    } finally {
      setExportingExcel(false);
    }
  };

  const gerarExtratoPDF = async () => {
    setGeneratingExtract(true);

    try {
      const doc = new jsPDF();
      const pageWidth = doc.internal.pageSize.getWidth();
      const pageHeight = doc.internal.pageSize.getHeight();
      const marginLeft = 10;
      const marginRight = 10;
      const contentWidth = pageWidth - marginLeft - marginRight;
      let yPos = 10;
      let currentPage = 1;

      // Definir larguras das colunas (10 colunas) - seguindo padrão iptu9
      const colWidths = [
        contentWidth * 0.08, // DUAM
        contentWidth * 0.2, // Receita
        contentWidth * 0.1, // Referência
        contentWidth * 0.08, // Parcela
        contentWidth * 0.1, // Vencimento
        contentWidth * 0.12, // Saldo
        contentWidth * 0.08, // Juros
        contentWidth * 0.08, // Multa
        contentWidth * 0.08, // Atualização
        contentWidth * 0.08, // Valor da dívida
      ];
      const rowHeight = 6; // Seguindo padrão iptu9

      // Carregar logo uma vez no início
      let logoBase64: string | null = null;
      try {
        const logoUrl = '/logo-araguaina.png';
        const img = new Image();
        img.crossOrigin = 'anonymous';
        logoBase64 = await new Promise<string | null>(resolve => {
          img.onload = () => {
            try {
              const canvas = document.createElement('canvas');
              canvas.width = img.width;
              canvas.height = img.height;
              const ctx = canvas.getContext('2d');
              if (ctx) {
                ctx.drawImage(img, 0, 0);
                resolve(canvas.toDataURL('image/png'));
              } else {
                resolve(null);
              }
            } catch (e) {
              logger.errorSafe(e, 'convertLogoToBase64');
              resolve(null);
            }
          };
          img.onerror = () => {
            logger.warn('Erro ao carregar imagem do logo');
            resolve(null);
          };
          img.src = logoUrl;
        });
      } catch (e) {
        logger.errorSafe(e, 'loadLogoAsBase64');
        logoBase64 = null;
      }

      // Função para adicionar cabeçalho (seguindo padrão iptu9)
      const addHeader = () => {
        yPos = 10;
        const textX = pageWidth - marginRight;

        // Adicionar logo se disponível
        if (logoBase64) {
          try {
            doc.addImage(logoBase64, 'PNG', marginLeft, yPos, 45, 30);
          } catch (e) {
            logger.errorSafe(e, 'addLogoToPDF');
          }
        }

        doc.setFontSize(10);
        doc.setFont('helvetica', 'bold');
        doc.text('PREFEITURA MUNICIPAL DE ARAGUAÍNA', textX, yPos + 6, {
          align: 'right',
        });

        doc.setFontSize(9);
        doc.setFont('helvetica', 'normal');
        doc.text('SECRETARIA MUNICIPAL DA FAZENDA', textX, yPos + 12, {
          align: 'right',
        });

        doc.setFontSize(10);
        doc.setFont('helvetica', 'bold');
        doc.text('EXTRATO DO CONTRIBUINTE', textX, yPos + 20, {
          align: 'right',
        });

        yPos = 45;
      };

      // Função para adicionar rodapé (seguindo padrão iptu9)
      const addFooter = () => {
        const totalPages = doc.internal.pages.length - 1;
        doc.setFontSize(8);
        doc.setFont('helvetica', 'normal');
        doc.text(
          `Página ${currentPage} de ${totalPages || 1}`,
          pageWidth / 2,
          pageHeight - 10,
          { align: 'center' }
        );
        doc.text(
          'Município de Araguaína - Sistema de Consulta de Débitos',
          pageWidth / 2,
          pageHeight - 5,
          { align: 'center' }
        );
      };

      // Função para verificar nova página (seguindo padrão iptu9)
      const checkNewPage = (neededSpace: number = 30) => {
        if (yPos + neededSpace > pageHeight - 20) {
          addFooter();
          doc.addPage();
          currentPage++;
          addHeader();
        }
      };

      // Formatação de data/hora (seguindo padrão iptu9)
      const formatDateTime = (): string => {
        const now = new Date();
        return now.toLocaleString('pt-BR', {
          day: '2-digit',
          month: '2-digit',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        });
      };

      addHeader();

      doc.setFontSize(8);
      doc.text(`Data de Emissão: ${formatDateTime()}`, marginLeft, yPos);
      yPos += 10;

      // Dados do Contribuinte (seguindo padrão iptu9)
      if (taxpayer) {
        checkNewPage(20);

        doc.setFillColor(240, 240, 240);
        doc.rect(marginLeft, yPos - 4, contentWidth, 6, 'F');
        doc.setFontSize(9);
        doc.setFont('helvetica', 'bold');
        doc.text('DADOS DO CONTRIBUINTE', marginLeft + 2, yPos);
        yPos += 8;

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8);
        doc.text(`Nome / Razão Social:`, marginLeft, yPos);
        doc.text(taxpayer.nome || '-', marginLeft + 45, yPos);
        yPos += 5;

        doc.text(`Documento (CPF/CNPJ):`, marginLeft, yPos);
        doc.text(formatCpfCnpj(taxpayer.cpfCnpj || '-'), marginLeft + 45, yPos);
        yPos += 5;

        if (taxpayer.endereco) {
          doc.text(`Endereço:`, marginLeft, yPos);
          doc.text(
            formatAddress(taxpayer).substring(0, 80),
            marginLeft + 45,
            yPos
          );
          yPos += 5;
        }
        yPos += 8;
      }

      // Separar débitos por CCI
      const debitosPorImovel = new Map<number, Debt[]>();
      const debitosNaoVinculados: Debt[] = [];

      debtsFiltrados.forEach(debt => {
        const cci = debt.cci || 0;
        if (cci > 0) {
          if (!debitosPorImovel.has(cci)) {
            debitosPorImovel.set(cci, []);
          }
          debitosPorImovel.get(cci)!.push(debt);
        } else {
          debitosNaoVinculados.push(debt);
        }
      });

      // Ordenar débitos dentro de cada imóvel por DUAM em ordem decrescente
      debitosPorImovel.forEach((debitos, cci) => {
        debitos.sort((a, b) => b.duam - a.duam);
      });

      // Ordenar débitos não vinculados por DUAM em ordem decrescente
      debitosNaoVinculados.sort((a, b) => b.duam - a.duam);

      // Ordenar imóveis por CCI em ordem decrescente
      const ccisOrdenados = Array.from(debitosPorImovel.keys()).sort(
        (a, b) => b - a
      );

      // Variáveis para calcular totais gerais
      let totalSaldoGeral = 0;
      let totalJurosGeral = 0;
      let totalMultaGeral = 0;
      let totalAtualizacaoGeral = 0;
      let totalValorDividaGeral = 0;

      // Variáveis para calcular totais dos débitos não vinculados
      let totalSaldoNaoVinculado = 0;
      let totalJurosNaoVinculado = 0;
      let totalMultaNaoVinculado = 0;
      let totalAtualizacaoNaoVinculado = 0;
      let totalValorDividaNaoVinculado = 0;

      // Função para desenhar cabeçalho da tabela (seguindo padrão iptu9)
      const drawTableHeader = () => {
        doc.setFillColor(230, 230, 230);
        doc.rect(marginLeft, yPos - 3.5, contentWidth, 5, 'F');

        doc.setFontSize(6);
        doc.setFont('helvetica', 'bold');
        let xPos = marginLeft + 1;
        const headers = [
          'DUAM',
          'Receita',
          'Referência',
          'Parcela',
          'Vencimento',
          'Saldo',
          'Juros',
          'Multa',
          'Atualiz.',
          'Valor Dívida',
        ];

        headers.forEach((header, index) => {
          const colWidth =
            index === headers.length - 1
              ? Math.min(colWidths[index], contentWidth - (xPos - marginLeft))
              : colWidths[index];
          doc.text(header, xPos + colWidth / 2, yPos, {
            align: 'center',
            maxWidth: colWidth - 2,
          });
          xPos += colWidth;
        });
        yPos += 5;
      };

      // Função para desenhar linha de parcela (seguindo padrão iptu9) - definida no escopo principal
      const drawParcelaRow = (debt: Debt, parcela: DuamParcela) => {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(6);
        let xPos = marginLeft + 1;

        // DUAM
        const duamText = String(debt.duam || '-').substring(0, 10);
        doc.text(duamText, xPos + colWidths[0] / 2, yPos, {
          align: 'center',
          maxWidth: colWidths[0] - 2,
        });
        xPos += colWidths[0];

        // Receita
        const receitaText = (
          debt.nomeReceita ||
          debt.receita ||
          'IPTU'
        ).substring(0, 25);
        doc.text(receitaText, xPos + colWidths[1] / 2, yPos, {
          align: 'center',
          maxWidth: colWidths[1] - 2,
        });
        xPos += colWidths[1];

        // Referência
        const refText = debt.mesRef
          ? `${String(debt.mesRef).padStart(2, '0')}/${debt.anoRef || debt.ano}`
          : String(debt.anoRef || debt.ano || '-');
        doc.text(refText, xPos + colWidths[2] / 2, yPos, {
          align: 'center',
          maxWidth: colWidths[2] - 2,
        });
        xPos += colWidths[2];

        // Parcela
        doc.text(String(parcela.parcela), xPos + colWidths[3] / 2, yPos, {
          align: 'center',
          maxWidth: colWidths[3] - 2,
        });
        xPos += colWidths[3];

        // Vencimento
        const vencText = formatDate(parcela.dataVencAtu || parcela.dataVenc);
        doc.text(vencText, xPos + colWidths[4] / 2, yPos, {
          align: 'center',
          maxWidth: colWidths[4] - 2,
        });
        xPos += colWidths[4];

        // Saldo
        const valorSaldo = parcela.valorConvertido || parcela.valor || 0;
        doc.text(formatCurrency(valorSaldo), xPos + colWidths[5] / 2, yPos, {
          align: 'center',
          maxWidth: colWidths[5] - 2,
        });
        xPos += colWidths[5];

        // Juros
        const valorJuros = parcela.valorJuros || 0;
        const jurosText = valorJuros > 0 ? formatCurrency(valorJuros) : '-';
        doc.text(jurosText, xPos + colWidths[6] / 2, yPos, {
          align: 'center',
          maxWidth: colWidths[6] - 2,
        });
        xPos += colWidths[6];

        // Multa
        const valorMulta = parcela.valorMulta || 0;
        const multaText = valorMulta > 0 ? formatCurrency(valorMulta) : '-';
        doc.text(multaText, xPos + colWidths[7] / 2, yPos, {
          align: 'center',
          maxWidth: colWidths[7] - 2,
        });
        xPos += colWidths[7];

        // Atualização
        const valorAtualizacao = parcela.valorAtualizacao || 0;
        const atualText =
          valorAtualizacao > 0 ? formatCurrency(valorAtualizacao) : '-';
        doc.text(atualText, xPos + colWidths[8] / 2, yPos, {
          align: 'center',
          maxWidth: colWidths[8] - 2,
        });
        xPos += colWidths[8];

        // Valor da dívida
        const valorDivida = parcela.valorDivida || parcela.valor || 0;
        const lastColWidth = Math.min(
          colWidths[9],
          contentWidth - (xPos - marginLeft)
        );
        doc.text(formatCurrency(valorDivida), xPos + lastColWidth / 2, yPos, {
          align: 'center',
          maxWidth: lastColWidth - 2,
        });

        yPos += rowHeight;
      };

      // Função para desenhar linha de total (seguindo padrão iptu9) - definida no escopo principal
      const drawTotalRow = (
        label: string,
        totalSaldo: number,
        totalJuros: number,
        totalMulta: number,
        totalAtualizacao: number,
        totalValorDivida: number,
        fontSize: number = 6
      ) => {
        doc.setLineWidth(0.2);
        doc.line(marginLeft, yPos, marginLeft + contentWidth, yPos);
        yPos += 4;

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(fontSize);
        let xPos = marginLeft + 1;

        // DUAM - Label
        doc.text(label, xPos + colWidths[0] / 2, yPos, {
          align: 'center',
          maxWidth: colWidths[0] - 2,
        });
        xPos += colWidths[0];

        // Receita - vazio
        doc.text('-', xPos + colWidths[1] / 2, yPos, {
          align: 'center',
          maxWidth: colWidths[1] - 2,
        });
        xPos += colWidths[1];

        // Referência - vazio
        doc.text('-', xPos + colWidths[2] / 2, yPos, {
          align: 'center',
          maxWidth: colWidths[2] - 2,
        });
        xPos += colWidths[2];

        // Parcela - vazio
        doc.text('-', xPos + colWidths[3] / 2, yPos, {
          align: 'center',
          maxWidth: colWidths[3] - 2,
        });
        xPos += colWidths[3];

        // Vencimento - vazio
        doc.text('-', xPos + colWidths[4] / 2, yPos, {
          align: 'center',
          maxWidth: colWidths[4] - 2,
        });
        xPos += colWidths[4];

        // Saldo
        doc.text(formatCurrency(totalSaldo), xPos + colWidths[5] / 2, yPos, {
          align: 'center',
          maxWidth: colWidths[5] - 2,
        });
        xPos += colWidths[5];

        // Juros
        const jurosText = totalJuros > 0 ? formatCurrency(totalJuros) : '-';
        doc.text(jurosText, xPos + colWidths[6] / 2, yPos, {
          align: 'center',
          maxWidth: colWidths[6] - 2,
        });
        xPos += colWidths[6];

        // Multa
        const multaText = totalMulta > 0 ? formatCurrency(totalMulta) : '-';
        doc.text(multaText, xPos + colWidths[7] / 2, yPos, {
          align: 'center',
          maxWidth: colWidths[7] - 2,
        });
        xPos += colWidths[7];

        // Atualização
        const atualText =
          totalAtualizacao > 0 ? formatCurrency(totalAtualizacao) : '-';
        doc.text(atualText, xPos + colWidths[8] / 2, yPos, {
          align: 'center',
          maxWidth: colWidths[8] - 2,
        });
        xPos += colWidths[8];

        // Valor da dívida
        const lastColWidth = Math.min(
          colWidths[9],
          contentWidth - (xPos - marginLeft)
        );
        doc.text(
          formatCurrency(totalValorDivida),
          xPos + lastColWidth / 2,
          yPos,
          { align: 'center', maxWidth: lastColWidth - 2 }
        );

        yPos += 6;
      };

      // ========== SEÇÃO 3: DÉBITOS DOS IMÓVEIS ==========

      // Processar cada imóvel
      ccisOrdenados.forEach(cci => {
        const debitosImovel = debitosPorImovel.get(cci)!;
        const dadosImovel = cci > 0 ? dadosImoveis.get(cci) : null;

        checkNewPage(50);

        // Informações do Imóvel (se houver CCI > 0 e débitos pendentes)
        if (dadosImovel && cci > 0) {
          const nomeLogra =
            dadosImovel.endereco?.nomeLogra || dadosImovel.nomeLogra;
          const nomeBairro =
            dadosImovel.endereco?.nomeBairro || dadosImovel.nomeBairro;
          const quadra = dadosImovel.endereco?.quadra || dadosImovel.quadra;
          const lote = dadosImovel.endereco?.lote || dadosImovel.lote;

          // Verificar se há débitos pendentes antes de mostrar dados do imóvel
          const temDebitosPendentes = debitosImovel.some(debt => {
            if (!debt.duamParcelas || debt.duamParcelas.length === 0)
              return false;
            const flagPagamentoNum =
              typeof debt.flagPagamento === 'string'
                ? parseInt(debt.flagPagamento, 10)
                : debt.flagPagamento;
            return debt.duamParcelas.some(parcela => {
              const parcelaNum =
                typeof parcela.parcela === 'string'
                  ? parseInt(parcela.parcela, 10)
                  : parcela.parcela;
              if (flagPagamentoNum === 1) return parcelaNum !== 0;
              return true;
            });
          });

          if (temDebitosPendentes) {
            doc.setFillColor(220, 235, 250);
            doc.rect(marginLeft, yPos - 4, contentWidth, 6, 'F');
            doc.setFontSize(9);
            doc.setFont('helvetica', 'bold');
            doc.text(`DADOS DO IMÓVEL - CCI: ${cci}`, marginLeft + 2, yPos);
            yPos += 8;

            doc.setFont('helvetica', 'normal');
            doc.setFontSize(8);

            doc.text(`CCI:`, marginLeft, yPos);
            doc.setFont('helvetica', 'bold');
            doc.text(String(cci), marginLeft + 20, yPos);
            yPos += 5;

            doc.setFont('helvetica', 'normal');
            if (nomeLogra) {
              doc.text(`Logradouro:`, marginLeft, yPos);
              doc.text(nomeLogra, marginLeft + 45, yPos);
              yPos += 5;
            }
            if (nomeBairro) {
              doc.text(`Bairro:`, marginLeft, yPos);
              doc.text(nomeBairro, marginLeft + 45, yPos);
              yPos += 5;
            }
            if (quadra || lote) {
              doc.text(
                `Quadra: ${quadra || '-'} | Lote: ${lote || '-'}`,
                marginLeft,
                yPos
              );
              yPos += 5;
            }
            yPos += 4;
          }
        }

        // Coletar todas as parcelas filtradas primeiro para verificar se há dados
        const todasParcelas: Array<{ debt: Debt; parcela: DuamParcela }> = [];
        debitosImovel.forEach(debt => {
          if (debt.duamParcelas && debt.duamParcelas.length > 0) {
            debt.duamParcelas
              .filter(parcela => {
                // Não exibir parcela 0 se flagPagamento for igual a 1
                const flagPagamentoNum =
                  typeof debt.flagPagamento === 'string'
                    ? parseInt(debt.flagPagamento, 10)
                    : debt.flagPagamento;
                const isPago = flagPagamentoNum === 1;
                const parcelaNum =
                  typeof parcela.parcela === 'string'
                    ? parseInt(parcela.parcela, 10)
                    : parcela.parcela;
                const isParcelaZero = parcelaNum === 0;
                return !(isPago && isParcelaZero);
              })
              .forEach(parcela => {
                todasParcelas.push({ debt, parcela });
              });
          }
        });

        // Só gerar tabela se houver parcelas para exibir
        if (todasParcelas.length === 0) {
          // Se não houver parcelas, apenas mostrar mensagem
          doc.setFontSize(9);
          doc.setFont('helvetica', 'normal');
          doc.setTextColor(0, 0, 0);
          if (cci > 0) {
            doc.text(`DÉBITOS DO IMÓVEL - CCI: ${cci}`, marginLeft, yPos);
          } else {
            doc.text('DÉBITOS (SEM IMÓVEL ASSOCIADO)', marginLeft, yPos);
          }
          yPos += 6;
          doc.text('Nenhuma parcela encontrada.', marginLeft, yPos);
          yPos += 10;
        } else {
          // ========== DÉBITOS DO IMÓVEL ==========
          checkNewPage(20);

          doc.setFillColor(240, 240, 240);
          doc.rect(marginLeft, yPos - 4, contentWidth, 6, 'F');
          doc.setFontSize(8);
          doc.setFont('helvetica', 'bold');
          doc.text(`DÉBITOS DO IMÓVEL - CCI: ${cci}`, marginLeft + 2, yPos);
          yPos += 8;

          checkNewPage(20);
          drawTableHeader();

          // Variáveis para totais do imóvel
          let totalSaldoImovel = 0;
          let totalJurosImovel = 0;
          let totalMultaImovel = 0;
          let totalAtualizacaoImovel = 0;
          let totalValorDividaImovel = 0;

          // Dados da tabela para este imóvel
          todasParcelas.forEach(({ debt, parcela }) => {
            checkNewPage(8);

            // Verificar se flagPagamento = 0 (não pago)
            const flagPagamentoNum =
              typeof debt.flagPagamento === 'string'
                ? parseInt(debt.flagPagamento, 10)
                : debt.flagPagamento;
            const parcelaNum =
              typeof parcela.parcela === 'string'
                ? parseInt(parcela.parcela, 10)
                : parcela.parcela;

            // Calcular valores conforme lógica de flagPagamento
            if (flagPagamentoNum === 0) {
              // Para flagPagamento = 0, somar apenas parcela 0 com valorDivida
              if (parcelaNum === 0) {
                const valorSaldo = parcela.valorConvertido || 0;
                const valorJuros = parcela.valorJuros || 0;
                const valorMulta = parcela.valorMulta || 0;
                const valorAtualizacao = parcela.valorAtualizacao || 0;
                const valorDivida = parcela.valorDivida || 0;

                totalSaldoImovel += valorSaldo;
                totalJurosImovel += valorJuros;
                totalMultaImovel += valorMulta;
                totalAtualizacaoImovel += valorAtualizacao;
                totalValorDividaImovel += valorDivida;

                totalSaldoGeral += valorSaldo;
                totalJurosGeral += valorJuros;
                totalMultaGeral += valorMulta;
                totalAtualizacaoGeral += valorAtualizacao;
                totalValorDividaGeral += valorDivida;
              }
            } else {
              // Para outros casos, usar lógica normal
              const valorSaldo = parcela.valorConvertido || parcela.valor || 0;
              const valorJuros = parcela.valorJuros || 0;
              const valorMulta = parcela.valorMulta || 0;
              const valorAtualizacao = parcela.valorAtualizacao || 0;
              const valorDivida = parcela.valorDivida || parcela.valor || 0;

              totalSaldoImovel += valorSaldo;
              totalJurosImovel += valorJuros;
              totalMultaImovel += valorMulta;
              totalAtualizacaoImovel += valorAtualizacao;
              totalValorDividaImovel += valorDivida;

              totalSaldoGeral += valorSaldo;
              totalJurosGeral += valorJuros;
              totalMultaGeral += valorMulta;
              totalAtualizacaoGeral += valorAtualizacao;
              totalValorDividaGeral += valorDivida;
            }

            drawParcelaRow(debt, parcela);
          });

          // Totais do imóvel (só se houver dados)
          if (todasParcelas.length > 0) {
            drawTotalRow(
              'TOTAL IMÓVEL',
              totalSaldoImovel,
              totalJurosImovel,
              totalMultaImovel,
              totalAtualizacaoImovel,
              totalValorDividaImovel
            );
            yPos += 4;
          }
        }
      });
      if (debitosNaoVinculados.length > 0) {
        checkNewPage(50);

        doc.setFillColor(255, 240, 220);
        doc.rect(marginLeft, yPos - 4, contentWidth, 6, 'F');
        doc.setFontSize(9);
        doc.setFont('helvetica', 'bold');
        doc.text('DÉBITOS NÃO VINCULADOS AO CCI', marginLeft + 2, yPos);
        yPos += 8;

        // Coletar todas as parcelas dos débitos não vinculados
        const todasParcelasNaoVinculadas: Array<{
          debt: Debt;
          parcela: DuamParcela;
        }> = [];
        debitosNaoVinculados.forEach(debt => {
          if (debt.duamParcelas && debt.duamParcelas.length > 0) {
            debt.duamParcelas
              .filter(parcela => {
                const flagPagamentoNum =
                  typeof debt.flagPagamento === 'string'
                    ? parseInt(debt.flagPagamento, 10)
                    : debt.flagPagamento;
                const isPago = flagPagamentoNum === 1;
                const parcelaNum =
                  typeof parcela.parcela === 'string'
                    ? parseInt(parcela.parcela, 10)
                    : parcela.parcela;
                const isParcelaZero = parcelaNum === 0;
                return !(isPago && isParcelaZero);
              })
              .forEach(parcela => {
                todasParcelasNaoVinculadas.push({ debt, parcela });
              });
          }
        });

        if (todasParcelasNaoVinculadas.length > 0) {
          checkNewPage(20);
          drawTableHeader();

          // Dados da tabela para débitos não vinculados
          todasParcelasNaoVinculadas.forEach(({ debt, parcela }) => {
            checkNewPage(8);

            // Verificar se flagPagamento = 0 (não pago)
            const flagPagamentoNum =
              typeof debt.flagPagamento === 'string'
                ? parseInt(debt.flagPagamento, 10)
                : debt.flagPagamento;
            const parcelaNum =
              typeof parcela.parcela === 'string'
                ? parseInt(parcela.parcela, 10)
                : parcela.parcela;

            // Calcular valores conforme lógica de flagPagamento
            if (flagPagamentoNum === 0) {
              // Para flagPagamento = 0, somar apenas parcela 0 com valorDivida
              if (parcelaNum === 0) {
                const valorSaldo = parcela.valorConvertido || 0;
                const valorJuros = parcela.valorJuros || 0;
                const valorMulta = parcela.valorMulta || 0;
                const valorAtualizacao = parcela.valorAtualizacao || 0;
                const valorDivida = parcela.valorDivida || 0;

                totalSaldoNaoVinculado += valorSaldo;
                totalJurosNaoVinculado += valorJuros;
                totalMultaNaoVinculado += valorMulta;
                totalAtualizacaoNaoVinculado += valorAtualizacao;
                totalValorDividaNaoVinculado += valorDivida;

                totalSaldoGeral += valorSaldo;
                totalJurosGeral += valorJuros;
                totalMultaGeral += valorMulta;
                totalAtualizacaoGeral += valorAtualizacao;
                totalValorDividaGeral += valorDivida;
              }
            } else {
              // Para outros casos, usar lógica normal
              const valorSaldo = parcela.valorConvertido || parcela.valor || 0;
              const valorJuros = parcela.valorJuros || 0;
              const valorMulta = parcela.valorMulta || 0;
              const valorAtualizacao = parcela.valorAtualizacao || 0;
              const valorDivida = parcela.valorDivida || parcela.valor || 0;

              totalSaldoNaoVinculado += valorSaldo;
              totalJurosNaoVinculado += valorJuros;
              totalMultaNaoVinculado += valorMulta;
              totalAtualizacaoNaoVinculado += valorAtualizacao;
              totalValorDividaNaoVinculado += valorDivida;

              totalSaldoGeral += valorSaldo;
              totalJurosGeral += valorJuros;
              totalMultaGeral += valorMulta;
              totalAtualizacaoGeral += valorAtualizacao;
              totalValorDividaGeral += valorDivida;
            }

            drawParcelaRow(debt, parcela);
          });

          // ========== TOTALIZADO DOS DÉBITOS NÃO VINCULADOS ==========
          if (todasParcelasNaoVinculadas.length > 0) {
            drawTotalRow(
              'TOTAL NÃO VINCULADO',
              totalSaldoNaoVinculado,
              totalJurosNaoVinculado,
              totalMultaNaoVinculado,
              totalAtualizacaoNaoVinculado,
              totalValorDividaNaoVinculado
            );
            yPos += 4;
          }
        }
      }

      // ========== SEÇÃO 6: TOTALIZADO GERAL ==========
      checkNewPage(15);

      doc.setFillColor(200, 220, 255);
      doc.rect(marginLeft, yPos - 4, contentWidth, 8, 'F');
      doc.setFont('helvetica', 'bold');
      drawTotalRow(
        'TOTAL GERAL',
        totalSaldoGeral,
        totalJurosGeral,
        totalMultaGeral,
        totalAtualizacaoGeral,
        totalValorDividaGeral,
        5
      );

      // Adicionar rodapé em todas as páginas
      const totalPages = doc.getNumberOfPages();
      for (let i = 1; i <= totalPages; i++) {
        doc.setPage(i);
        addFooter();
      }

      // Salvar o PDF
      const fileName = `Extrato_Debitos_CCP_${ccp}_${new Date().toISOString().split('T')[0]}.pdf`;
      // Gerar blob URL e abrir em nova aba
      const pdfBlob = doc.output('blob');
      const pdfUrl = URL.createObjectURL(pdfBlob);

      // Abrir PDF em nova aba
      const newWindow = window.open(pdfUrl, '_blank');

      if (newWindow) {
        logger.debug('PDF aberto em nova aba:', fileName);
        // Limpar a URL do blob após um tempo para liberar memória
        setTimeout(() => {
          URL.revokeObjectURL(pdfUrl);
        }, 1000);
      } else {
        // Se o popup foi bloqueado, fazer download como fallback
        logger.warn('Popup bloqueado, fazendo download do PDF');
        doc.save(fileName);
        URL.revokeObjectURL(pdfUrl);
      }
    } catch (error: any) {
      logger.errorSafe(error, 'gerarExtratoPDF');
      alert(
        `Erro ao gerar extrato PDF: ${error.message || 'Erro desconhecido'}`
      );
    } finally {
      setGeneratingExtract(false);
    }
  };

  if (debts.length === 0) {
    return (
      <div className="bg-white p-8 rounded-lg shadow-md text-center">
        <div className="mx-auto h-12 w-12 text-green-400 mb-3">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          </svg>
        </div>
        <h3 className="text-lg font-medium text-gray-900">
          Nenhum débito encontrado
        </h3>
        <p className="text-gray-500 mt-1">
          Não foram localizadas pendências para o CCP consultado com os
          critérios atuais.
        </p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow-md overflow-hidden">
      <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50">
        <h3 className="text-lg font-bold text-gray-800">
          Débitos Encontrados (DUAMs)
        </h3>
        <div className="flex items-center gap-3">
          <span className="bg-red-100 text-red-800 text-xs font-semibold px-2.5 py-0.5 rounded">
            {totalItens} DUAM(s) {temMaisItens && `(Mostrando ${debtsCount})`}
          </span>
          <button
            onClick={gerarCND}
            disabled={!taxpayer?.cpfCnpj}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white text-sm font-semibold rounded hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
            title="Gerar Certidão Negativa de Débitos (CND)"
          >
            <svg
              className="w-4 h-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
              />
            </svg>
            Gerar CND
          </button>
          <button
            onClick={handleExportToExcel}
            disabled={exportingExcel || debts.length === 0}
            className="flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white text-sm font-semibold rounded hover:bg-emerald-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
            title="Exportar débitos para Excel (.xlsx)"
          >
            {exportingExcel ? (
              <>
                <svg
                  className="animate-spin h-4 w-4"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                >
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  ></circle>
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                  ></path>
                </svg>
                Exportando...
              </>
            ) : (
              <>
                <svg
                  className="w-4 h-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                  />
                </svg>
                Exportação para Excel (.xlsx)
              </>
            )}
          </button>
          <button
            onClick={gerarExtratoPDF}
            disabled={generatingExtract || debts.length === 0}
            className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white text-sm font-semibold rounded hover:bg-green-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
            title="Gerar extrato completo em PDF"
          >
            {generatingExtract ? (
              <>
                <svg
                  className="animate-spin h-4 w-4"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                >
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  ></circle>
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                  ></path>
                </svg>
                Gerando...
              </>
            ) : (
              <>
                <svg
                  className="w-4 h-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                  />
                </svg>
                Gerar Extrato PDF
              </>
            )}
          </button>
        </div>
      </div>

      {/* Filtros */}
      <div className="px-6 py-4 bg-gray-50 border-b border-gray-200">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Filtrar por Receita
            </label>
            <select
              value={filtroReceita}
              onChange={e => setFiltroReceita(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="">Todas as receitas</option>
              {receitasUnicas.map((receita, index) => (
                <option key={index} value={receita}>
                  {receita}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Filtrar por CCI
            </label>
            <select
              value={filtroCCI}
              onChange={e => setFiltroCCI(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="">Todos os CCIs</option>
              {ccisUnicos.map((cci, index) => (
                <option key={index} value={cci.toString()}>
                  {cci}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Filtrar por Data de Vencimento
            </label>
            <div className="flex gap-2">
              <div className="flex-1">
                <label className="block text-xs text-gray-500 mb-1">De:</label>
                <input
                  type="date"
                  value={filtroDataVencimentoInicio}
                  onChange={e => setFiltroDataVencimentoInicio(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              <div className="flex-1">
                <label className="block text-xs text-gray-500 mb-1">Até:</label>
                <input
                  type="date"
                  value={filtroDataVencimentoFim}
                  onChange={e => setFiltroDataVencimentoFim(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Filtros de Imóvel */}
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4 mt-4 pt-4 border-t border-gray-300">
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Filtrar por Logradouro
            </label>
            <select
              value={filtroNomeLogra}
              onChange={e => setFiltroNomeLogra(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="">Todos os logradouros</option>
              {nomesLogra.map((nome, index) => (
                <option key={index} value={nome}>
                  {nome}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Filtrar por Bairro
            </label>
            <select
              value={filtroNomeBairro}
              onChange={e => setFiltroNomeBairro(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="">Todos os bairros</option>
              {nomesBairro.map((nome, index) => (
                <option key={index} value={nome}>
                  {nome}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Filtrar por Quadra
            </label>
            <select
              value={filtroQuadra}
              onChange={e => setFiltroQuadra(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="">Todas as quadras</option>
              {quadras.map((quadra, index) => (
                <option key={index} value={quadra}>
                  {quadra}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Filtrar por Lote
            </label>
            <select
              value={filtroLote}
              onChange={e => setFiltroLote(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="">Todos os lotes</option>
              {lotes.map((lote, index) => (
                <option key={index} value={lote}>
                  {lote}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Filtrar por Apartamento
            </label>
            <select
              value={filtroApto}
              onChange={e => setFiltroApto(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="">Todos os apartamentos</option>
              {aptos.map((apto, index) => (
                <option key={index} value={apto}>
                  {apto}
                </option>
              ))}
            </select>
          </div>
        </div>

        {(filtroReceita ||
          filtroCCI ||
          filtroDataVencimentoInicio ||
          filtroDataVencimentoFim ||
          filtroNomeLogra ||
          filtroNomeBairro ||
          filtroQuadra ||
          filtroLote ||
          filtroApto) && (
          <div className="mt-3 flex items-center gap-2">
            <button
              onClick={() => {
                setFiltroReceita('');
                setFiltroCCI('');
                setFiltroDataVencimentoInicio('');
                setFiltroDataVencimentoFim('');
                setFiltroNomeLogra('');
                setFiltroNomeBairro('');
                setFiltroQuadra('');
                setFiltroLote('');
                setFiltroApto('');
              }}
              className="text-xs text-blue-600 hover:text-blue-800 font-medium flex items-center gap-1"
            >
              <svg
                className="w-4 h-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
              Limpar filtros
            </button>
          </div>
        )}
      </div>

      <div className="divide-y divide-gray-200">
        {gruposParaExibir.map((grupo, grupoIndex) => {
          const groupKey = `${grupo.type}-${grupo.key}`;
          const isHovered = hoveredGroup === groupKey;

          return (
            <div
              key={groupKey}
              className="group-container"
              onMouseEnter={() => setHoveredGroup(groupKey)}
              onMouseLeave={() => setHoveredGroup(null)}
            >
              {/* Cabeçalho do Grupo */}
              <div
                className={`bg-blue-50 border-l-4 border-blue-500 p-4 mb-4 mt-4 cursor-pointer transition-all duration-200 ${
                  isHovered ? 'bg-blue-100 shadow-md' : 'hover:bg-blue-100'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <h3 className="text-lg font-bold text-blue-900">
                        {grupo.type === 'cci' ? 'Imóvel' : 'Receita'}
                      </h3>
                      {!isHovered && (
                        <span className="text-xs text-blue-600 bg-blue-200 px-2 py-1 rounded-full">
                          Passe o mouse para ver débitos
                        </span>
                      )}
                      {isHovered && (
                        <span className="text-xs text-green-600 bg-green-200 px-2 py-1 rounded-full">
                          Débitos visíveis
                        </span>
                      )}
                    </div>
                    {grupo.type === 'cci' && grupo.imovelInfo && (
                      <div className="mt-2 grid grid-cols-2 md:grid-cols-5 gap-2 text-xs text-blue-700">
                        <div>
                          <span className="font-semibold">CCI:</span>{' '}
                          {grupo.key}
                        </div>
                        {(grupo.imovelInfo.nomeLogra ||
                          grupo.imovelInfo.dsLograImovel) && (
                          <div>
                            <span className="font-semibold">Rua:</span>{' '}
                            {grupo.imovelInfo.nomeLogra ||
                              grupo.imovelInfo.dsLograImovel}
                          </div>
                        )}
                        {(grupo.imovelInfo.quadra ||
                          grupo.imovelInfo.quadraImovel) && (
                          <div>
                            <span className="font-semibold">Quadra:</span>{' '}
                            {grupo.imovelInfo.quadra ||
                              grupo.imovelInfo.quadraImovel}
                          </div>
                        )}
                        {(grupo.imovelInfo.lote ||
                          grupo.imovelInfo.loteImovel) && (
                          <div>
                            <span className="font-semibold">Lote:</span>{' '}
                            {grupo.imovelInfo.lote ||
                              grupo.imovelInfo.loteImovel}
                          </div>
                        )}
                        {(grupo.imovelInfo.apto ||
                          grupo.imovelInfo.apartamentoImovel ||
                          grupo.imovelInfo.apartamento) && (
                          <div>
                            <span className="font-semibold">Apt:</span>{' '}
                            {grupo.imovelInfo.apto ||
                              grupo.imovelInfo.apartamentoImovel ||
                              grupo.imovelInfo.apartamento}
                          </div>
                        )}
                        {(grupo.imovelInfo.nomeBairro ||
                          grupo.imovelInfo.dsBairroImovel) && (
                          <div>
                            <span className="font-semibold">Bairro:</span>{' '}
                            {grupo.imovelInfo.nomeBairro ||
                              grupo.imovelInfo.dsBairroImovel}
                          </div>
                        )}
                      </div>
                    )}
                    <p className="text-xs text-blue-600 mt-2">
                      {grupo.debts.length}{' '}
                      {grupo.debts.length === 1 ? 'débito' : 'débitos'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Débitos do Grupo - Ocultos por padrão, visíveis no hover */}
              <div
                className={`transition-all duration-300 ease-in-out ${
                  isHovered
                    ? 'opacity-100 max-h-[10000px] overflow-visible pointer-events-auto'
                    : 'opacity-0 max-h-0 overflow-hidden pointer-events-none'
                }`}
              >
                {grupo.debts.map((debt, index) => {
                  const isExpanded = expandedDuams.has(debt.duam);
                  const parcelasFiltradas =
                    debt.duamParcelas?.filter(parcela => {
                      const isPago =
                        debt.flagPagamento === 1 || debt.flagPagamento === '1';
                      const isParcelaZero =
                        parcela.parcela === 0 || parcela.parcela === '0';
                      return !(isPago && isParcelaZero);
                    }) || [];
                  const totalParcelas = parcelasFiltradas.length;

                  const isDetailsExpanded = expandedDuamDetails.has(debt.duam);

                  return (
                    <div
                      key={debt.duam || index}
                      className="p-6"
                    >
                      {/* Cabeçalho do DUAM */}
                      <div className="-m-6 p-6">
                        <div className="flex items-center justify-between hover:bg-gray-50 transition-colors">
                          <div className="flex-1 grid grid-cols-1 md:grid-cols-5 gap-4">
                            <div>
                              <p className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">
                                DUAM
                              </p>
                              <p className="text-lg font-bold text-blue-600">
                                {debt.duam}
                              </p>
                            </div>
                            <div>
                              <p className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">
                                Receita
                              </p>
                              <p className="text-sm text-gray-900">
                                {debt.nomeReceita || '-'}
                              </p>
                            </div>
                            <div>
                              <p className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">
                                CCI
                              </p>
                              <p className="text-sm text-gray-900">
                                {debt.cci || '-'}
                              </p>
                            </div>
                            <div>
                              <p className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">
                                Referência
                              </p>
                              <p className="text-sm text-gray-900">
                                {debt.mesRef
                                  ? `${debt.mesRef.toString().padStart(2, '0')}/${debt.anoRef}`
                                  : debt.anoRef || '-'}
                              </p>
                            </div>
                            <div>
                              <p className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">
                                Parcelas
                              </p>
                              <p className="text-sm text-gray-900">
                                {totalParcelas} parcela(s)
                              </p>
                            </div>
                          </div>
                          <div className="ml-4 flex items-center gap-4">
                            {getStatusBadge(debt)}
                            <button
                              onClick={e =>
                                handlePrintDuam(e, debt.duam, 0, true)
                              }
                              disabled={printingDuams.has(
                                `${debt.duam}_0_true`
                              )}
                              className="flex items-center gap-2 px-3 py-1.5 bg-blue-600 text-white text-xs font-semibold rounded hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
                              title="Imprimir todas as parcelas"
                            >
                              {printingDuams.has(`${debt.duam}_0_true`) ? (
                                <>
                                  <svg
                                    className="animate-spin h-4 w-4"
                                    xmlns="http://www.w3.org/2000/svg"
                                    fill="none"
                                    viewBox="0 0 24 24"
                                  >
                                    <circle
                                      className="opacity-25"
                                      cx="12"
                                      cy="12"
                                      r="10"
                                      stroke="currentColor"
                                      strokeWidth="4"
                                    ></circle>
                                    <path
                                      className="opacity-75"
                                      fill="currentColor"
                                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                                    ></path>
                                  </svg>
                                  Gerando...
                                </>
                              ) : (
                                <>
                                  <svg
                                    className="w-4 h-4"
                                    fill="none"
                                    stroke="currentColor"
                                    viewBox="0 0 24 24"
                                  >
                                    <path
                                      strokeLinecap="round"
                                      strokeLinejoin="round"
                                      strokeWidth={2}
                                      d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z"
                                    />
                                  </svg>
                                  Imprimir Todas
                                </>
                              )}
                            </button>
                            <button
                              onClick={() => toggleDuamDetails(debt.duam)}
                              className="flex items-center gap-2 px-3 py-1.5 bg-gray-600 text-white text-xs font-semibold rounded hover:bg-gray-700 transition-colors"
                              title={isDetailsExpanded ? "Ocultar detalhes" : "Ver mais detalhes"}
                            >
                              {isDetailsExpanded ? (
                                <>
                                  <svg
                                    className="w-4 h-4"
                                    fill="none"
                                    stroke="currentColor"
                                    viewBox="0 0 24 24"
                                  >
                                    <path
                                      strokeLinecap="round"
                                      strokeLinejoin="round"
                                      strokeWidth={2}
                                      d="M5 15l7-7 7 7"
                                    />
                                  </svg>
                                  Ver menos
                                </>
                              ) : (
                                <>
                                  <svg
                                    className="w-4 h-4"
                                    fill="none"
                                    stroke="currentColor"
                                    viewBox="0 0 24 24"
                                  >
                                    <path
                                      strokeLinecap="round"
                                      strokeLinejoin="round"
                                      strokeWidth={2}
                                      d="M19 9l-7 7-7-7"
                                    />
                                  </svg>
                                  Ver mais
                                </>
                              )}
                            </button>
                          </div>
                        </div>
                      </div>

                      {/* Detalhes expandidos - Ocultos por padrão, visíveis ao clicar */}
                      <div
                        className={`transition-all duration-300 ease-in-out ${
                          isDetailsExpanded
                            ? 'opacity-100 max-h-[10000px] overflow-visible pointer-events-auto'
                            : 'opacity-0 max-h-0 overflow-hidden pointer-events-none'
                        }`}
                      >
                        {debt.duamParcelas && debt.duamParcelas.length > 0 && (
                          <div className="mt-4 space-y-4">
                            {debt.duamParcelas
                              .filter(parcela => {
                                // Não exibir parcela 0 se flagPagamento for igual a 1
                                const isPago =
                                  debt.flagPagamento === 1 ||
                                  debt.flagPagamento === '1';
                                const isParcelaZero =
                                  parcela.parcela === 0 ||
                                  parcela.parcela === '0';
                                if (isPago && isParcelaZero) {
                                  return false;
                                }
                                return true;
                              })
                              .map((parcela, pIndex) => {
                                const dadosImovel =
                                  debt.cci > 0
                                    ? dadosImoveis.get(debt.cci)
                                    : null;
                                logger.debug('Dados do imóvel para DUAM:', debt.duam, 'CCI:', debt.cci);

                                // Extrair valores com fallback para diferentes nomes de campos
                                const nomeLogra =
                                  dadosImovel?.nomeLogra ||
                                  dadosImovel?.dsLograImovel ||
                                  dadosImovel?.nomeLogradouro ||
                                  dadosImovel?.logradouro;
                                const nomeBairro =
                                  dadosImovel?.nomeBairro ||
                                  dadosImovel?.dsBairroImovel ||
                                  dadosImovel?.bairro;
                                const quadra =
                                  dadosImovel?.quadra ||
                                  dadosImovel?.quadraImovel;
                                const lote =
                                  dadosImovel?.lote || dadosImovel?.loteImovel;
                                const apto =
                                  dadosImovel?.apto ||
                                  dadosImovel?.apartamentoImovel ||
                                  dadosImovel?.apartamento;

                                return (
                                  <div
                                    key={pIndex}
                                    className="bg-gray-50 rounded-lg p-4 border border-gray-200"
                                  >
                                    {/* Informações do Imóvel (se houver CCI > 0) */}
                                    {dadosImovel &&
                                      (nomeLogra ||
                                        nomeBairro ||
                                        quadra ||
                                        lote ||
                                        apto) && (
                                        <div className="mb-4 pb-4 border-b border-gray-300">
                                          <p className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-2">
                                            Informações do Imóvel
                                          </p>
                                          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3">
                                            {nomeLogra && (
                                              <div>
                                                <p className="text-xs font-medium text-gray-500 mb-1">
                                                  Logradouro
                                                </p>
                                                <p className="text-sm text-gray-900">
                                                  {nomeLogra}
                                                </p>
                                              </div>
                                            )}
                                            {nomeBairro && (
                                              <div>
                                                <p className="text-xs font-medium text-gray-500 mb-1">
                                                  Bairro
                                                </p>
                                                <p className="text-sm text-gray-900">
                                                  {nomeBairro}
                                                </p>
                                              </div>
                                            )}
                                            {quadra && (
                                              <div>
                                                <p className="text-xs font-medium text-gray-500 mb-1">
                                                  Quadra
                                                </p>
                                                <p className="text-sm text-gray-900">
                                                  {String(quadra)}
                                                </p>
                                              </div>
                                            )}
                                            {lote && (
                                              <div>
                                                <p className="text-xs font-medium text-gray-500 mb-1">
                                                  Lote
                                                </p>
                                                <p className="text-sm text-gray-900">
                                                  {String(lote)}
                                                </p>
                                              </div>
                                            )}
                                            {apto && (
                                              <div>
                                                <p className="text-xs font-medium text-gray-500 mb-1">
                                                  Apartamento
                                                </p>
                                                <p className="text-sm text-gray-900">
                                                  {String(apto)}
                                                </p>
                                              </div>
                                            )}
                                          </div>
                                        </div>
                                      )}
                                    <div className="flex justify-between items-start mb-4">
                                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 flex-1">
                                        <div>
                                          <p className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">
                                            Parcela
                                          </p>
                                          <p className="text-sm font-semibold text-gray-900">
                                            {parcela.parcela}
                                          </p>
                                        </div>
                                        <div>
                                          <p className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">
                                            Vencimento
                                          </p>
                                          <div className="flex items-center gap-2">
                                            <p className="text-sm text-gray-900">
                                              {formatDate(parcela.dataVenc)}
                                            </p>
                                            {isVencimentoEmAtraso(
                                              parcela.dataVencAtu ||
                                                parcela.dataVenc,
                                              parcela.dataPgto
                                            ) ? (
                                              <span className="px-2 py-1 text-xs font-semibold rounded-full bg-red-100 text-red-800">
                                                Vencimento em Atraso
                                              </span>
                                            ) : (
                                              <span className="px-2 py-1 text-xs font-semibold rounded-full bg-green-100 text-green-800">
                                                Vencimento em Dia
                                              </span>
                                            )}
                                          </div>
                                        </div>
                                        {parcela.dataVencAtu && (
                                          <div>
                                            <p className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">
                                              Venc. Atualizado
                                            </p>
                                            <p className="text-sm text-gray-900">
                                              {formatDate(parcela.dataVencAtu)}
                                            </p>
                                          </div>
                                        )}
                                        {parcela.dataPgto && (
                                          <div>
                                            <p className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">
                                              Data Pagamento
                                            </p>
                                            <p className="text-sm text-green-600 font-semibold">
                                              {formatDate(parcela.dataPgto)}
                                            </p>
                                          </div>
                                        )}
                                      </div>
                                      <button
                                        onClick={e =>
                                          handlePrintDuam(
                                            e,
                                            debt.duam,
                                            parcela.parcela,
                                            false
                                          )
                                        }
                                        disabled={printingDuams.has(
                                          `${debt.duam}_${parcela.parcela}_false`
                                        )}
                                        className="ml-4 flex items-center gap-2 px-3 py-1.5 bg-blue-600 text-white text-xs font-semibold rounded hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
                                        title="Imprimir esta parcela"
                                      >
                                        {printingDuams.has(
                                          `${debt.duam}_${parcela.parcela}_false`
                                        ) ? (
                                          <>
                                            <svg
                                              className="animate-spin h-4 w-4"
                                              xmlns="http://www.w3.org/2000/svg"
                                              fill="none"
                                              viewBox="0 0 24 24"
                                            >
                                              <circle
                                                className="opacity-25"
                                                cx="12"
                                                cy="12"
                                                r="10"
                                                stroke="currentColor"
                                                strokeWidth="4"
                                              ></circle>
                                              <path
                                                className="opacity-75"
                                                fill="currentColor"
                                                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                                              ></path>
                                            </svg>
                                            Gerando...
                                          </>
                                        ) : (
                                          <>
                                            <svg
                                              className="w-4 h-4"
                                              fill="none"
                                              stroke="currentColor"
                                              viewBox="0 0 24 24"
                                            >
                                              <path
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                                strokeWidth={2}
                                                d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z"
                                              />
                                            </svg>
                                            Imprimir
                                          </>
                                        )}
                                      </button>
                                    </div>

                                    {/* Valores da Parcela */}
                                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4 pt-4 border-t border-gray-300">
                                      <div>
                                        <p className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">
                                          Saldo
                                        </p>
                                        <p className="text-sm font-bold text-red-600">
                                          {formatCurrency(
                                            parcela.valorConvertido ||
                                              parcela.valor
                                          )}
                                        </p>
                                      </div>
                                      {parcela.valorJuros > 0 && (
                                        <div>
                                          <p className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">
                                            Juros
                                          </p>
                                          <p className="text-sm text-orange-600">
                                            {formatCurrency(parcela.valorJuros)}
                                          </p>
                                        </div>
                                      )}
                                      {parcela.valorMulta > 0 && (
                                        <div>
                                          <p className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">
                                            Multa
                                          </p>
                                          <p className="text-sm text-orange-600">
                                            {formatCurrency(parcela.valorMulta)}
                                          </p>
                                        </div>
                                      )}
                                      {parcela.valorAtualizacao > 0 && (
                                        <div>
                                          <p className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">
                                            Atualização
                                          </p>
                                          <p className="text-sm text-orange-600">
                                            {formatCurrency(
                                              parcela.valorAtualizacao
                                            )}
                                          </p>
                                        </div>
                                      )}
                                      {parcela.valorDesconto > 0 && (
                                        <div>
                                          <p className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">
                                            Desconto
                                          </p>
                                          <p className="text-sm text-green-600">
                                            {formatCurrency(
                                              parcela.valorDesconto
                                            )}
                                          </p>
                                        </div>
                                      )}
                                      {parcela.valorPago > 0 && (
                                        <div>
                                          <p className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">
                                            Valor Pago
                                          </p>
                                          <p className="text-sm font-bold text-green-600">
                                            {formatCurrency(parcela.valorPago)}
                                          </p>
                                        </div>
                                      )}
                                      <div>
                                        <p className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">
                                          Valor da Dívida
                                        </p>
                                        <p className="text-sm font-bold text-gray-900">
                                          {formatCurrency(
                                            parcela.valorDivida || parcela.valor
                                          )}
                                        </p>
                                        <p className="text-xs text-gray-500 mt-1">
                                          Flag Pagamento:{' '}
                                          {debt.flagPagamento === 1 ||
                                          debt.flagPagamento === '1'
                                            ? 'Sim'
                                            : 'Não'}
                                        </p>
                                      </div>
                                    </div>
                                  </div>
                                );
                              })}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* Botão Ver Mais */}
      {temMaisItens && (
        <div className="px-6 py-4 bg-gray-50 border-t border-gray-200 text-center">
          <button
            onClick={handleVerMais}
            className="px-6 py-3 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2 mx-auto"
          >
            <svg
              className="w-5 h-5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M19 9l-7 7-7-7"
              />
            </svg>
            Ver Mais ({totalItens - debtsCount} restantes)
          </button>
          <p className="text-xs text-gray-500 mt-2">
            Mostrando {debtsCount} de {totalItens} débitos
          </p>
        </div>
      )}

      {/* Total Geral */}
      <div className="bg-gray-50 px-6 py-4 border-t border-gray-200">
        <div className="flex justify-end items-center">
          <span className="text-sm font-medium text-gray-500 mr-2">
            Total Geral:
          </span>
          <span className="text-xl font-bold text-red-600">
            {formatCurrency(calculateTotalDebt())}
          </span>
        </div>
      </div>

      {/* Modal de Instruções para Gerar CND */}
      {showCNDModal && taxpayer?.cpfCnpj && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="px-6 py-4 border-b border-gray-200 flex justify-between items-center">
              <h3 className="text-lg font-bold text-gray-800">
                Gerar Certidão Negativa de Débitos (CND)
              </h3>
              <button
                onClick={() => setShowCNDModal(false)}
                className="text-gray-400 hover:text-gray-600 transition-colors"
                aria-label="Fechar"
              >
                <svg
                  className="w-6 h-6"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              </button>
            </div>

            <div className="px-6 py-4">
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
                <div className="flex items-start gap-3">
                  <svg
                    className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                    />
                  </svg>
                  <div>
                    <p className="text-sm font-semibold text-blue-900 mb-1">
                      Página do SIG aberta em nova aba
                    </p>
                    <p className="text-sm text-blue-800">
                      CPF/CNPJ:{' '}
                      <span className="font-mono font-semibold">
                        {formatCpfCnpj(taxpayer.cpfCnpj)}
                      </span>
                    </p>
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <h4 className="text-sm font-semibold text-gray-800 mb-3">
                    Siga os passos abaixo na página aberta:
                  </h4>
                  <ol className="space-y-3 list-decimal list-inside">
                    <li className="text-sm text-gray-700">
                      <span className="font-semibold">
                        Preencha o CPF/CNPJ:
                      </span>{' '}
                      <span className="font-mono bg-gray-100 px-2 py-1 rounded">
                        {taxpayer.cpfCnpj.replace(/\D/g, '')}
                      </span>{' '}
                      (apenas números)
                    </li>
                    <li className="text-sm text-gray-700">
                      <span className="font-semibold">
                        Clique no botão "Pesquisar"
                      </span>{' '}
                      na página do SIG
                    </li>
                    <li className="text-sm text-gray-700">
                      <span className="font-semibold">
                        Clique em "Imprimir certidão"
                      </span>
                    </li>
                    <li className="text-sm text-gray-700">
                      <span className="font-semibold">
                        Informe a finalidade
                      </span>{' '}
                      da certidão
                    </li>
                    <li className="text-sm text-gray-700">
                      <span className="font-semibold">
                        Clique em "Confirmar"
                      </span>{' '}
                      para gerar a CND
                    </li>
                  </ol>
                </div>

                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                  <div className="flex items-start gap-2">
                    <svg
                      className="w-5 h-5 text-yellow-600 flex-shrink-0 mt-0.5"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                      />
                    </svg>
                    <p className="text-sm text-yellow-800">
                      <strong>Nota:</strong> Devido a políticas de segurança do
                      navegador, algumas etapas precisam ser realizadas
                      manualmente na página do SIG.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="px-6 py-4 border-t border-gray-200 flex justify-end gap-3">
              <button
                onClick={() => setShowCNDModal(false)}
                className="px-4 py-2 bg-gray-200 text-gray-800 rounded-lg hover:bg-gray-300 transition-colors font-medium"
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal de Alerta - Erro ao Gerar PDF */}
      {showWhatsAppAlert && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full">
            <div className="px-6 py-4 border-b border-gray-200 flex justify-between items-center">
              <h3 className="text-lg font-bold text-gray-800">
                Erro ao Gerar PDF
              </h3>
              <button
                onClick={() => setShowWhatsAppAlert(false)}
                className="text-gray-400 hover:text-gray-600 transition-colors"
                aria-label="Fechar"
              >
                <svg
                  className="w-6 h-6"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              </button>
            </div>

            <div className="px-6 py-4">
              <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4">
                <div className="flex items-start gap-3">
                  <svg
                    className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                    />
                  </svg>
                  <div>
                    <p className="text-sm font-semibold text-red-900 mb-1">
                      Não foi possível gerar o PDF do boleto
                    </p>
                    <p className="text-sm text-red-800">
                      Ocorreu um erro de conexão ao tentar gerar o PDF. Por favor, entre em contato com a Prefeitura.
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-4">
                <div className="flex items-start gap-3">
                  <svg
                    className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5"
                    fill="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982a.5.5 0 01-.63-.616l.883-3.544-.214-.361a9.87 9.87 0 01-1.516-5.031c0-5.449 4.436-9.884 9.884-9.884 2.64 0 5.122 1.03 6.98 2.898a9.825 9.825 0 012.893 6.98c0 5.449-4.436 9.884-9.884 9.884m8.884-11.532h-.01a.5.5 0 00-.5.5v.01a.5.5 0 00.5.5h.01a.5.5 0 00.5-.5v-.01a.5.5 0 00-.5-.5m-1.5 0h-.01a.5.5 0 00-.5.5v.01a.5.5 0 00.5.5h.01a.5.5 0 00.5-.5v-.01a.5.5 0 00-.5-.5m-1.5 0h-.01a.5.5 0 00-.5.5v.01a.5.5 0 00.5.5h.01a.5.5 0 00.5-.5v-.01a.5.5 0 00-.5-.5" />
                  </svg>
                  <div>
                    <p className="text-sm font-semibold text-green-900 mb-2">
                      Entre em contato com a Prefeitura
                    </p>
                    <div className="flex items-center gap-2 mb-2">
                      <span className="text-sm text-green-800 font-medium">
                        WhatsApp:
                      </span>
                      <a
                        href="https://wa.me/556334125572"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sm text-green-700 font-semibold hover:text-green-900 underline"
                      >
                        (63) 3412-5572
                      </a>
                    </div>
                    <p className="text-xs text-green-700">
                      Nossa equipe está pronta para ajudá-lo com a geração do boleto.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="px-6 py-4 border-t border-gray-200 flex justify-end">
              <button
                onClick={() => setShowWhatsAppAlert(false)}
                className="px-4 py-2 bg-[var(--color-institutional)] text-white rounded-lg hover:bg-[var(--color-institutional-dark)] transition-colors font-medium"
              >
                Entendi
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DebtTable;
