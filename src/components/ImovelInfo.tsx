import React, { useState } from 'react';
import { DadosImovel } from '../types';
import { jsPDF } from 'jspdf';
import { consultarImovel } from '../lib/api';
import { logger } from '../shared/utils/logger';

interface ImovelInfoProps {
  data: DadosImovel;
  token?: string | null;
  onGerarEspelho?: (cci: number) => Promise<void>;
  taxpayer?: any; // Para incluir dados do contribuinte no PDF
}

const ImovelInfo: React.FC<ImovelInfoProps> = ({
  data,
  token,
  onGerarEspelho,
  taxpayer,
}) => {
  const [loadingEspelho, setLoadingEspelho] = useState(false);
  const [generatingPDF, setGeneratingPDF] = useState(false);
  // Função para formatar valores numéricos
  const formatCurrency = (value?: number): string => {
    if (!value && value !== 0) return '-';
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(value);
  };

  // Função para formatar datas
  const formatDate = (dateString?: string): string => {
    if (!dateString) return '-';
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('pt-BR');
    } catch {
      return dateString;
    }
  };

  // Função auxiliar para converter valores de forma segura
  const safeToString = (value: any): string => {
    if (value === null || value === undefined) return '-';
    if (typeof value === 'string') return value;
    if (typeof value === 'number') return value.toString();
    if (typeof value === 'boolean') return value ? 'Sim' : 'Não';
    if (Array.isArray(value))
      return value.length > 0 ? JSON.stringify(value) : '-';
    if (typeof value === 'object')
      return Object.keys(value).length > 0 ? JSON.stringify(value) : '-';
    return String(value);
  };

  // Extrair informações do endereço (com fallback para campos alternativos)
  const nomeLogra =
    data.endereco?.nomeLogra ||
    data.nomeLogra ||
    data.dsLograImovel ||
    data.nomeLogradouro ||
    data.logradouro ||
    '-';
  const nomeBairro =
    data.endereco?.nomeBairro ||
    data.nomeBairro ||
    data.dsBairroImovel ||
    data.bairro ||
    '-';
  const quadra =
    data.endereco?.quadra || data.quadra || data.quadraImovel || '-';
  const lote = data.endereco?.lote || data.lote || data.loteImovel || '-';
  const apto =
    data.endereco?.apto ||
    data.apto ||
    data.apartamentoImovel ||
    data.apartamento ||
    '-';
  const numero = data.endereco?.numero || data.numeroImovel || '-';
  const complemento =
    data.endereco?.complemento || data.complementoImovel || '-';
  const cep = data.endereco?.cep || data.cepImovel || '-';
  const tipoLogra = data.endereco?.tipoLogra || '-';

  // Usar dados recebidos via props (já atualizados pelo App.tsx)
  const dadosExibicao = data;

  const handleGerarEspelho = async () => {
    if (!data.codigoImovel || !token || !onGerarEspelho) {
      return;
    }

    setLoadingEspelho(true);
    setGeneratingPDF(true);
    try {
      logger.debug('Carregando dados e gerando PDF...');

      // 1. Carregar dados detalhados da CONSULTA_IMOBILIARIA
      const dadosDetalhados = await consultarImovel(data.codigoImovel, token);

      if (!dadosDetalhados) {
        throw new Error('Não foi possível obter dados detalhados do imóvel');
      }

      logger.debug('Dados detalhados carregados. Total de campos:', Object.keys(dadosDetalhados).length);

      // 2. Atualizar o estado na UI (para manter consistência)
      try {
        await onGerarEspelho(data.codigoImovel);
      } catch (error) {
        logger.warn('Erro ao atualizar estado na UI (não crítico):', error);
        // Continuar mesmo se houver erro ao atualizar o estado
      }

      // 3. Gerar PDF usando os dados detalhados diretamente
      logger.debug('Gerando PDF com dados da CONSULTA_IMOBILIARIA...');
      logger.debug('Dados que serão usados no PDF:', {
        codigoImovel: dadosDetalhados.codigoImovel,
        temAreaTotalEdif: 'areaTotalEdif' in dadosDetalhados,
        temValorVenal: 'valorVenal' in dadosDetalhados,
        totalCampos: Object.keys(dadosDetalhados).length,
      });

      await gerarPDFComDados(dadosDetalhados);

      logger.debug('PDF gerado com sucesso');
    } catch (error) {
      logger.errorSafe(error, 'gerarEspelho');
      alert(
        `Erro ao carregar detalhes do imóvel e gerar PDF: ${error instanceof Error ? error.message : 'Erro desconhecido'}\n\nVerifique o console para mais detalhes.`
      );
    } finally {
      setLoadingEspelho(false);
      setGeneratingPDF(false);
    }
  };

  // Nova função para gerar PDF com dados específicos
  const gerarPDFEspelhoComDados = async (dadosParaPDF: DadosImovel) => {
    setGeneratingPDF(true);
    try {
      logger.debug('Gerando PDF com dados. Total de campos:', Object.keys(dadosParaPDF).length);

      // Validar se dadosParaPDF não é null ou undefined
      if (!dadosParaPDF || typeof dadosParaPDF !== 'object') {
        throw new Error('Dados do imóvel inválidos ou não disponíveis');
      }

      // Usar a mesma lógica de geração do PDF, mas com dadosParaPDF em vez de data
      await gerarPDFComDados(dadosParaPDF);
    } catch (error: any) {
      logger.errorSafe(error, 'gerarPDFEspelhoComDados');
      alert(`Erro ao gerar PDF: ${error?.message || 'Erro desconhecido'}`);
    } finally {
      setGeneratingPDF(false);
    }
  };

  // Função auxiliar para gerar PDF com dados específicos (reutilizável)
  const gerarPDFComDados = async (dadosParaPDF: DadosImovel) => {
    try {
      const doc = new jsPDF();
      let yPos = 20;
      const pageWidth = doc.internal.pageSize.getWidth();
      const pageHeight = doc.internal.pageSize.getHeight();
      const margin = 10;

      // Cor para as seções (RGB) - tom único azul claro
      const corAzulClaro = [175, 203, 227]; // Light blue (#AFCBE3) - mesmo tom dos cards

      // Função auxiliar para adicionar seção com fundo colorido (seguindo padrão iptu9)
      const adicionarSecao = (
        titulo: string,
        corFundo: number[],
        altura: number = 6
      ): number => {
        if (yPos + altura > pageHeight - 20) {
          doc.addPage();
          yPos = 20;
        }

        doc.setFillColor(corFundo[0], corFundo[1], corFundo[2]);
        doc.rect(margin, yPos - 4, pageWidth - margin * 2, altura, 'F');

        doc.setFontSize(8);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(0, 0, 0);
        doc.text(titulo, margin + 2, yPos);

        yPos += altura + 2;
        return yPos;
      };

      // Função auxiliar para adicionar campo em duas colunas (seguindo padrão iptu9)
      const adicionarCampoGrid = (
        label: string,
        value: string,
        col: number,
        startY: number,
        colWidth: number,
        labelWidth: number = 45
      ): number => {
        const xPos = col === 0 ? margin + 2 : margin + colWidth + 4;
        const valueX = xPos + labelWidth;

        doc.setFontSize(7);
        doc.setFont('helvetica', 'bold');
        doc.text(label, xPos, startY);
        doc.setFont('helvetica', 'normal');

        // Calcular espaço disponível mais precisamente, reduzindo margem para dar mais espaço ao texto
        const availableWidth = colWidth - labelWidth - 2;
        const valueText = doc.splitTextToSize(value, availableWidth);
        doc.text(valueText, valueX, startY);

        return valueText.length * 4.5;
      };

      // Cabeçalho com logo (seguindo padrão iptu9)
      const logoWidth = 50;
      const logoHeight = 25;
      const logoX = margin;
      const logoY = yPos;
      const logoUrl = '/logo-araguaina.png';
      let logoLoaded = false;

      try {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        await new Promise((resolve, reject) => {
          img.onload = () => {
            try {
              doc.addImage(img, 'PNG', logoX, logoY, logoWidth, logoHeight);
              logoLoaded = true;
              resolve(true);
            } catch (error) {
              reject(error);
            }
          };
          img.onerror = () => reject(new Error('Imagem não encontrada'));
          img.src = logoUrl;
        });
      } catch (error) {
        logger.warn('Não foi possível carregar o logo');
      }

      if (!logoLoaded) {
        doc.setFontSize(8);
        doc.setFont('helvetica', 'bold');
        doc.text('PREFEITURA', margin, yPos);
        yPos += 6;
        doc.setFontSize(12);
        doc.text('ARAGUAÍNA', margin, yPos);
        yPos += 5;
        doc.setFontSize(6);
        doc.setFont('helvetica', 'normal');
        doc.text('A CAPITAL ECONÔMICA DO TOCANTINS', margin, yPos);
      }

      // Informações da Secretaria (lado direito) - seguindo padrão iptu9
      const rightX = pageWidth - margin;
      doc.setFontSize(7);
      doc.setFont('helvetica', 'normal');
      doc.text('PREFEITURA MUNICIPAL DE ARAGUAÍNA', rightX, logoY + 5, {
        align: 'right',
      });
      doc.text('SECRETARIA MUNICIPAL DA FAZENDA', rightX, logoY + 10, {
        align: 'right',
      });
      doc.setFont('helvetica', 'bold');
      doc.text('ESPELHO DO IMÓVEL', rightX, logoY + 15, { align: 'right' });

      yPos = logoY + logoHeight + 5;

      // Data de Emissão (seguindo padrão iptu9)
      doc.setFontSize(6);
      doc.setTextColor(100, 100, 100);
      const dataEmissao = new Date();
      doc.text(
        `Emissão: ${dataEmissao.toLocaleDateString('pt-BR')}, ${dataEmissao.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}`,
        margin,
        yPos
      );
      yPos += 10;

      // Função para formatar CPF/CNPJ
      const formatCpfCnpj = (value?: string): string => {
        if (!value) return '-';
        const cleanValue = value.replace(/\D/g, '');
        if (cleanValue.length === 11) {
          return cleanValue.replace(
            /(\d{3})(\d{3})(\d{3})(\d{2})/,
            '$1.$2.$3-$4'
          );
        }
        if (cleanValue.length === 14) {
          return cleanValue.replace(
            /(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/,
            '$1.$2.$3/$4-$5'
          );
        }
        return value;
      };

      // DADOS DO CONTRIBUINTE (seguindo padrão iptu9)
      if (taxpayer) {
        yPos = adicionarSecao('DADOS DO CONTRIBUINTE', corAzulClaro);

        const colWidth = (pageWidth - margin * 2 - 6) / 2;
        let currentCol = 0;
        let currentY = yPos;

        // Nome / Razão Social (usando labelWidth menor para dar mais espaço ao valor longo)
        const altura1 = adicionarCampoGrid(
          'Nome / Razão Social:',
          safeToString(taxpayer.nome || '-'),
          currentCol,
          currentY,
          colWidth,
          36
        );
        currentCol = 1;

        // CPF/CNPJ
        const altura2 = adicionarCampoGrid(
          'CPF/CNPJ:',
          formatCpfCnpj(taxpayer.cpfCnpj || '-'),
          currentCol,
          currentY,
          colWidth
        );
        currentY += Math.max(altura1, altura2);
        yPos = currentY + 8;
      }

      // DADOS DO IMÓVEL (seguindo padrão iptu9)
      yPos = adicionarSecao('DADOS DO IMÓVEL', corAzulClaro);

      const colWidth = (pageWidth - margin * 2 - 6) / 2;
      let currentCol = 0;
      let currentY = yPos;

      // Código (CCI)
      const altura1 = adicionarCampoGrid(
        'Código (CCI):',
        safeToString(dadosParaPDF.codigoImovel),
        currentCol,
        currentY,
        colWidth
      );
      currentCol = 1;

      // Inscrição Anterior (ajustando labelWidth para label longo)
      const altura2 = adicionarCampoGrid(
        'Inscrição Anterior:',
        safeToString(dadosParaPDF.inscricaoAnt),
        currentCol,
        currentY,
        colWidth,
        36
      );
      currentY += Math.max(altura1, altura2);
      currentCol = 0;

      // Proprietário
      const altura3 = adicionarCampoGrid(
        'Proprietário:',
        safeToString(dadosParaPDF.nomeProprietario),
        currentCol,
        currentY,
        colWidth,
        36
      );
      currentCol = 1;

      // CPF/CNPJ Prop. (ajustando labelWidth para label longo)
      const altura4 = adicionarCampoGrid(
        'CPF/CNPJ Prop.:',
        formatCpfCnpj(dadosParaPDF.cpfCnpjProprietario),
        currentCol,
        currentY,
        colWidth,
        36
      );
      currentY += Math.max(altura3, altura4);
      currentCol = 0;

      // Inscrição
      const altura5 = adicionarCampoGrid(
        'Inscrição:',
        safeToString(dadosParaPDF.inscricaoImovel),
        currentCol,
        currentY,
        colWidth
      );
      currentCol = 1;

      // Tipo
      const altura6 = adicionarCampoGrid(
        'Tipo:',
        safeToString(dadosParaPDF.tipoImovel),
        currentCol,
        currentY,
        colWidth
      );
      currentY += Math.max(altura5, altura6);
      currentCol = 0;

      // Cód. Prop.
      const altura7 = adicionarCampoGrid(
        'Cód. Prop.:',
        safeToString(dadosParaPDF.codigoProprietario),
        currentCol,
        currentY,
        colWidth
      );
      currentCol = 1;

      // Escritura
      const altura8 = adicionarCampoGrid(
        'Escritura:',
        safeToString(dadosParaPDF.escrituraImovel),
        currentCol,
        currentY,
        colWidth
      );
      currentY += Math.max(altura7, altura8);
      currentCol = 0;

      // Observações (ajustando labelWidth para label longo)
      adicionarCampoGrid(
        'Observações:',
        safeToString(dadosParaPDF.obsImovel),
        currentCol,
        currentY,
        colWidth,
        46
      );
      yPos = currentY + 8;

      // ENDEREÇO DO IMÓVEL (seguindo padrão iptu9)
      yPos = adicionarSecao('ENDEREÇO DO IMÓVEL', corAzulClaro);

      currentCol = 0;
      currentY = yPos;

      const endereco = dadosParaPDF.endereco || {};
      const logradouroCompleto = endereco.tipoLogra
        ? `${endereco.tipoLogra} ${endereco.nomeLogra}`
        : endereco.nomeLogra;
      const alturaE1 = adicionarCampoGrid(
        'Logradouro:',
        safeToString(logradouroCompleto),
        currentCol,
        currentY,
        colWidth
      );
      currentCol = 1;
      const alturaE2 = adicionarCampoGrid(
        'Número:',
        safeToString(endereco.numero),
        currentCol,
        currentY,
        colWidth
      );
      currentY += Math.max(alturaE1, alturaE2);
      currentCol = 0;

      const alturaE3 = adicionarCampoGrid(
        'Quadra:',
        safeToString(
          endereco.quadra ||
            dadosParaPDF.quadra ||
            (dadosParaPDF as any).quadraImovel
        ),
        currentCol,
        currentY,
        colWidth
      );
      currentCol = 1;
      const alturaE4 = adicionarCampoGrid(
        'Lote:',
        safeToString(
          endereco.lote || dadosParaPDF.lote || (dadosParaPDF as any).loteImovel
        ),
        currentCol,
        currentY,
        colWidth
      );
      currentY += Math.max(alturaE3, alturaE4);
      currentCol = 0;

      const alturaE5 = adicionarCampoGrid(
        'Bairro:',
        safeToString(
          endereco.nomeBairro ||
            dadosParaPDF.nomeBairro ||
            (dadosParaPDF as any).dsBairroImovel ||
            (dadosParaPDF as any).bairro
        ),
        currentCol,
        currentY,
        colWidth
      );
      currentCol = 1;
      const alturaE6 = adicionarCampoGrid(
        'Apartamento:',
        safeToString(endereco.apto),
        currentCol,
        currentY,
        colWidth
      );
      currentY += Math.max(alturaE5, alturaE6);
      currentCol = 0;

      const alturaE7 = adicionarCampoGrid(
        'Bloco:',
        safeToString(endereco.bloco),
        currentCol,
        currentY,
        colWidth
      );
      currentCol = 1;
      const alturaE8 = adicionarCampoGrid(
        'Complemento:',
        safeToString(endereco.complemento),
        currentCol,
        currentY,
        colWidth
      );
      currentY += Math.max(alturaE7, alturaE8);
      currentCol = 0;

      const alturaE9 = adicionarCampoGrid(
        'CEP:',
        safeToString(endereco.cep),
        currentCol,
        currentY,
        colWidth
      );
      currentY += alturaE9;
      yPos = currentY + 8;

      // INFORMAÇÕES DE ÁREAS (m²) (seguindo padrão iptu9) - Grid de 3 colunas
      const temAreas =
        dadosParaPDF.areaLote !== undefined ||
        dadosParaPDF.areaLoteVila !== undefined ||
        dadosParaPDF.areaTotalEdif !== undefined ||
        dadosParaPDF.areaUsoComumLote !== undefined ||
        dadosParaPDF.areaUsoComumEdificacao !== undefined ||
        dadosParaPDF.areaVerde !== undefined;

      if (temAreas) {
        yPos = adicionarSecao('INFORMAÇÕES DE ÁREAS (m²)', corAzulClaro);

        // Grid de 3 colunas
        const colWidth3 = (pageWidth - margin * 2 - 8) / 3;
        let currentCol3 = 0;
        let currentY3 = yPos;
        let maxHeightInRow3 = 0;

        const getAreaValue = (
          campo: string,
          alternativo?: string
        ): number | undefined => {
          const val =
            dadosParaPDF[campo] ??
            (alternativo ? dadosParaPDF[alternativo] : undefined);
          if (val === 0) return 0;
          if (val === undefined || val === null) return undefined;
          return Number(val);
        };

        const formatArea = (val: number | undefined): string => {
          if (val === undefined || val === null) return '-';
          if (isNaN(val)) return '-';
          return val.toLocaleString('pt-BR', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          });
        };

        // Função auxiliar para adicionar campo em grid de 3 colunas
        const adicionarCampoGrid3 = (
          label: string,
          value: string,
          col: number,
          startY: number,
          colWidth: number,
          labelWidth: number = 45
        ): number => {
          const xPos = margin + 2 + col * (colWidth + 2);
          const valueX = xPos + labelWidth;

          doc.setFontSize(7);
          doc.setFont('helvetica', 'bold');
          doc.text(label, xPos, startY);
          doc.setFont('helvetica', 'normal');

          const valueText = doc.splitTextToSize(
            value,
            colWidth - labelWidth - 4
          );
          doc.text(valueText, valueX, startY);

          return valueText.length * 4.5;
        };

        // Linha 1: Área do Lote | Área Lote Villa | Área Uso Comum Edif.
        const alturaA1 = adicionarCampoGrid3(
          'Área do Lote:',
          formatArea(getAreaValue('areaLote', 'areaTerreno')),
          currentCol3,
          currentY3,
          colWidth3
        );
        if (alturaA1 > maxHeightInRow3) maxHeightInRow3 = alturaA1;
        currentCol3 = 1;

        const alturaA2 = adicionarCampoGrid3(
          'Área Lote Villa:',
          formatArea(getAreaValue('areaLoteVila')),
          currentCol3,
          currentY3,
          colWidth3
        );
        if (alturaA2 > maxHeightInRow3) maxHeightInRow3 = alturaA2;
        currentCol3 = 2;

        const alturaA3 = adicionarCampoGrid3(
          'Área Uso Comum Edif.:',
          formatArea(getAreaValue('areaUsoComumEdificacao')),
          currentCol3,
          currentY3,
          colWidth3
        );
        if (alturaA3 > maxHeightInRow3) maxHeightInRow3 = alturaA3;
        currentY3 += maxHeightInRow3 + 2;
        currentCol3 = 0;
        maxHeightInRow3 = 0;

        // Linha 2: Área Total Edif. | Área Uso Comum Lote | Área Verde
        const alturaA4 = adicionarCampoGrid3(
          'Área Total Edif.:',
          formatArea(getAreaValue('areaTotalEdif', 'areaEdificada')),
          currentCol3,
          currentY3,
          colWidth3
        );
        if (alturaA4 > maxHeightInRow3) maxHeightInRow3 = alturaA4;
        currentCol3 = 1;

        const alturaA5 = adicionarCampoGrid3(
          'Área Uso Comum Lote:',
          formatArea(getAreaValue('areaUsoComumLote')),
          currentCol3,
          currentY3,
          colWidth3
        );
        if (alturaA5 > maxHeightInRow3) maxHeightInRow3 = alturaA5;
        currentCol3 = 2;

        const alturaA6 = adicionarCampoGrid3(
          'Área Verde:',
          formatArea(getAreaValue('areaVerde')),
          currentCol3,
          currentY3,
          colWidth3
        );
        if (alturaA6 > maxHeightInRow3) maxHeightInRow3 = alturaA6;
        currentY3 += maxHeightInRow3 + 2;

        yPos = currentY3 + 8;
      }

      // INFORMAÇÕES DE CONSTRUÇÃO (seguindo padrão iptu9)
      // Extrair tipoConstrutivo, padraoConstrutivo e usoImovel de informacoesImobiliario se não estiverem diretamente
      if (
        !dadosParaPDF.tipoConstrutivo &&
        dadosParaPDF.informacoesImobiliario
      ) {
        const tipoConst = dadosParaPDF.informacoesImobiliario.find(
          (info: any) =>
            info.referencia === 'IT18' ||
            info.descricaoPrincipal === 'TIPO DA CONSTRUÇÃO'
        );
        if (tipoConst) {
          (dadosParaPDF as any).tipoConstrutivo = tipoConst.descricaoItem;
        }
      }

      if (
        !dadosParaPDF.padraoConstrutivo &&
        dadosParaPDF.informacoesImobiliario
      ) {
        const padraoConst = dadosParaPDF.informacoesImobiliario.find(
          (info: any) =>
            info.referencia === 'IT20' ||
            info.descricaoPrincipal === 'PADRÃO DA CONSTRUÇÃO'
        );
        if (padraoConst) {
          (dadosParaPDF as any).padraoConstrutivo = padraoConst.descricaoItem;
        }
      }

      if (!dadosParaPDF.usoImovel && dadosParaPDF.informacoesImobiliario) {
        const uso = dadosParaPDF.informacoesImobiliario.find(
          (info: any) =>
            info.referencia === 'IT16' ||
            info.descricaoPrincipal === 'USO DO IMÓVEL'
        );
        if (uso) {
          (dadosParaPDF as any).usoImovel = uso.descricaoItem;
        }
      }

      const temConstrucao =
        dadosParaPDF.tipoConstrutivo ||
        dadosParaPDF.padraoConstrutivo ||
        dadosParaPDF.usoImovel;

      if (temConstrucao) {
        yPos = adicionarSecao('INFORMAÇÕES DE CONSTRUÇÃO', corAzulClaro);

        currentCol = 0;
        currentY = yPos;

        const alturaC1 = adicionarCampoGrid(
          'Tipo Construtivo:',
          safeToString((dadosParaPDF as any).tipoConstrutivo),
          currentCol,
          currentY,
          colWidth
        );
        currentCol = 1;
        const alturaC2 = adicionarCampoGrid(
          'Padrão Construtivo:',
          safeToString((dadosParaPDF as any).padraoConstrutivo),
          currentCol,
          currentY,
          colWidth
        );
        currentY += Math.max(alturaC1, alturaC2);
        currentCol = 0;

        adicionarCampoGrid(
          'Uso do Imóvel:',
          safeToString((dadosParaPDF as any).usoImovel),
          currentCol,
          currentY,
          colWidth
        );
        yPos = currentY + 8;
      }

      // MEDIDAS E DIMENSÕES (m) (seguindo padrão iptu9)
      const temMedidas = dadosParaPDF.testada1 !== undefined;

      if (temMedidas) {
        yPos = adicionarSecao('MEDIDAS E DIMENSÕES (m)', corAzulClaro);

        currentCol = 0;
        currentY = yPos;

        const getMedidaValue = (
          campo: string,
          alternativo?: string
        ): number | undefined => {
          const val =
            dadosParaPDF[campo] ??
            (alternativo ? dadosParaPDF[alternativo] : undefined);
          if (val === 0) return 0;
          if (val === undefined || val === null) return undefined;
          return Number(val);
        };

        const formatMedida = (val: number | undefined): string => {
          if (val === undefined || val === null) return '-';
          if (isNaN(val)) return '-';
          return val.toLocaleString('pt-BR', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          });
        };

        // Apenas Testada 1
        adicionarCampoGrid(
          'Testada 1:',
          formatMedida(getMedidaValue('testada1', 'testadaTerreno')),
          currentCol,
          currentY,
          colWidth
        );
        yPos = currentY + 8;
      }

      // INFORMAÇÕES DE VALORES (seguindo padrão iptu9)
      const temValores = [
        'valorVenal',
        'vlVenalTerreno',
        'valorVenalTerreno',
        'vlVenalEdificacao',
        'valorVenalEdificacao',
        'valorM2Lote',
        'vlM2Edificacao',
      ].some(c => c in dadosParaPDF);

      if (temValores) {
        yPos = adicionarSecao('INFORMAÇÕES DE VALORES', corAzulClaro);

        currentCol = 0;
        currentY = yPos;

        const getValorValue = (
          campo: string,
          alternativo?: string
        ): number | undefined => {
          const val =
            dadosParaPDF[campo] ??
            (alternativo ? dadosParaPDF[alternativo] : undefined);
          if (val === 0) return 0;
          if (val === undefined || val === null) return undefined;
          return Number(val);
        };

        // Sequência: Valor m² Lote, Valor Venal Terreno, Valor m² Edif, Valor Venal Edif., Valor Venal
        const alturaV1 = adicionarCampoGrid(
          'Valor m² Lote:',
          formatCurrency(getValorValue('valorM2Lote')),
          currentCol,
          currentY,
          colWidth
        );
        currentCol = 1;
        const alturaV2 = adicionarCampoGrid(
          'Valor Venal Terreno:',
          formatCurrency(getValorValue('vlVenalTerreno', 'valorVenalTerreno')),
          currentCol,
          currentY,
          colWidth
        );
        currentY += Math.max(alturaV1, alturaV2);
        currentCol = 0;

        const alturaV3 = adicionarCampoGrid(
          'Valor m² Edif.:',
          formatCurrency(getValorValue('vlM2Edificacao')),
          currentCol,
          currentY,
          colWidth
        );
        currentCol = 1;
        const alturaV4 = adicionarCampoGrid(
          'Valor Venal Edif.:',
          formatCurrency(
            getValorValue('vlVenalEdificacao', 'valorVenalEdificacao')
          ),
          currentCol,
          currentY,
          colWidth
        );
        currentY += Math.max(alturaV3, alturaV4);
        currentCol = 0;

        // Valor Venal na última linha (apenas na primeira coluna)
        adicionarCampoGrid(
          'Valor Venal:',
          formatCurrency(getValorValue('valorVenal')),
          currentCol,
          currentY,
          colWidth
        );
        yPos = currentY + 8;
      }

      // INFORMAÇÕES ADICIONAIS (seguindo padrão iptu9)
      const temInfoAdicionais =
        'dtCadastro' in dadosParaPDF ||
        'dataCadastro' in dadosParaPDF ||
        'dtAlteracao' in dadosParaPDF ||
        'dataAlteracao' in dadosParaPDF ||
        'dataCancel' in dadosParaPDF ||
        'dataEncerramento' in dadosParaPDF ||
        'idPlanta' in dadosParaPDF ||
        'nrHabite' in dadosParaPDF ||
        'anoHabite' in dadosParaPDF ||
        'anoEdificacao' in dadosParaPDF ||
        'anoConstrutivo' in dadosParaPDF ||
        'dataConstrucao' in dadosParaPDF ||
        'dataHabite' in dadosParaPDF ||
        'imagemAerea' in dadosParaPDF ||
        'imgArea' in dadosParaPDF ||
        'imagemFrontal' in dadosParaPDF ||
        'imgFrente' in dadosParaPDF ||
        'imgPlantaCartografica' in dadosParaPDF ||
        'imgPlantaCartograficaMunicipio' in dadosParaPDF;

      if (temInfoAdicionais) {
        yPos = adicionarSecao('INFORMAÇÕES ADICIONAIS', corAzulClaro);

        currentCol = 0;
        currentY = yPos;

        const alturaA1 = adicionarCampoGrid(
          'Data Cadastro:',
          formatDate(dadosParaPDF.dtCadastro || dadosParaPDF.dataCadastro),
          currentCol,
          currentY,
          colWidth
        );
        currentCol = 1;
        const alturaA2 = adicionarCampoGrid(
          'Data Alteração:',
          formatDate(dadosParaPDF.dtAlteracao || dadosParaPDF.dataAlteracao),
          currentCol,
          currentY,
          colWidth
        );
        currentY += Math.max(alturaA1, alturaA2);
        currentCol = 0;

        const alturaA3 = adicionarCampoGrid(
          'Data Cancelamento:',
          formatDate(dadosParaPDF.dataCancel),
          currentCol,
          currentY,
          colWidth
        );
        currentCol = 1;
        const alturaA4 = adicionarCampoGrid(
          'Data Encerramento:',
          formatDate(dadosParaPDF.dataEncerramento),
          currentCol,
          currentY,
          colWidth
        );
        currentY += Math.max(alturaA3, alturaA4);
        currentCol = 0;

        const alturaA5 = adicionarCampoGrid(
          'ID Planta:',
          safeToString(dadosParaPDF.idPlanta),
          currentCol,
          currentY,
          colWidth
        );
        currentCol = 1;
        const alturaA6 = adicionarCampoGrid(
          'Nº Habite-se:',
          dadosParaPDF.nrHabite !== undefined && dadosParaPDF.nrHabite !== null
            ? String(dadosParaPDF.nrHabite)
            : '-',
          currentCol,
          currentY,
          colWidth
        );
        currentY += Math.max(alturaA5, alturaA6);
        currentCol = 0;

        const alturaA7 = adicionarCampoGrid(
          'Ano Habite-se:',
          dadosParaPDF.anoHabite !== undefined &&
            dadosParaPDF.anoHabite !== null
            ? String(dadosParaPDF.anoHabite)
            : '-',
          currentCol,
          currentY,
          colWidth
        );
        currentCol = 1;
        const alturaA8 = adicionarCampoGrid(
          'Ano Edificação:',
          dadosParaPDF.anoEdificacao !== undefined &&
            dadosParaPDF.anoEdificacao !== null
            ? String(
                dadosParaPDF.anoEdificacao ||
                  (dadosParaPDF as any).anoConstrutivo ||
                  0
              )
            : '-',
          currentCol,
          currentY,
          colWidth
        );
        currentY += Math.max(alturaA7, alturaA8);
        currentCol = 0;

        const alturaA9 = adicionarCampoGrid(
          'Data Construção:',
          formatDate(dadosParaPDF.dataConstrucao),
          currentCol,
          currentY,
          colWidth
        );
        currentCol = 1;
        const alturaA10 = adicionarCampoGrid(
          'Data Habite-se:',
          formatDate(dadosParaPDF.dataHabite),
          currentCol,
          currentY,
          colWidth
        );
        currentY += Math.max(alturaA9, alturaA10);
        currentCol = 0;

        const alturaA11 = adicionarCampoGrid(
          'Imagem Aérea:',
          dadosParaPDF.imagemAerea || dadosParaPDF.imgArea
            ? 'Disponível'
            : 'Não',
          currentCol,
          currentY,
          colWidth
        );
        currentCol = 1;
        const alturaA12 = adicionarCampoGrid(
          'Imagem Frontal:',
          dadosParaPDF.imagemFrontal || dadosParaPDF.imgFrente
            ? 'Disponível'
            : 'Não',
          currentCol,
          currentY,
          colWidth
        );
        currentY += Math.max(alturaA11, alturaA12);
        currentCol = 0;

        const alturaA13 = adicionarCampoGrid(
          'Planta Cartográfica:',
          dadosParaPDF.imgPlantaCartografica ? 'Disponível' : 'Não',
          currentCol,
          currentY,
          colWidth
        );
        currentCol = 1;
        const alturaA14 = adicionarCampoGrid(
          'Planta Cartográfica Município:',
          dadosParaPDF.imgPlantaCartograficaMunicipio ? 'Disponível' : 'Não',
          currentCol,
          currentY,
          colWidth
        );
        currentY += Math.max(alturaA13, alturaA14);
        yPos = currentY + 8;
      }

      // OUTROS PROPRIETÁRIOS (seguindo padrão iptu9)
      if (
        dadosParaPDF.outrosProprietarios &&
        Array.isArray(dadosParaPDF.outrosProprietarios) &&
        dadosParaPDF.outrosProprietarios.length > 0
      ) {
        yPos = adicionarSecao('OUTROS PROPRIETÁRIOS', corAzulClaro);

        doc.setFontSize(7);
        doc.setFont('helvetica', 'normal');

        dadosParaPDF.outrosProprietarios.forEach((prop: any, index: number) => {
          if (yPos > pageHeight - 20) {
            doc.addPage();
            yPos = 20;
          }

          if (index > 0) {
            yPos += 4;
          }

          doc.setFont('helvetica', 'bold');
          doc.text('Nome:', margin + 2, yPos);
          doc.setFont('helvetica', 'normal');
          const nomeText = doc.splitTextToSize(
            safeToString(prop.nome),
            pageWidth - margin * 2 - 50
          );
          doc.text(nomeText, margin + 50, yPos);
          yPos += nomeText.length * 4.5;

          doc.setFont('helvetica', 'bold');
          doc.text('CPF/CNPJ:', margin + 2, yPos);
          doc.setFont('helvetica', 'normal');
          doc.text(formatCpfCnpj(prop.cpfCnpj || '-'), margin + 50, yPos);
          yPos += 8;
        });
      }

      // INFORMAÇÕES IMOBILIÁRIAS (seguindo padrão iptu9)
      if (
        dadosParaPDF.informacoesImobiliario &&
        Array.isArray(dadosParaPDF.informacoesImobiliario) &&
        dadosParaPDF.informacoesImobiliario.length > 0
      ) {
        yPos = adicionarSecao('INFORMAÇÕES IMOBILIÁRIAS', corAzulClaro);

        currentCol = 0;
        currentY = yPos;
        let maxHeightInRow = 0;

        // Função auxiliar para adicionar campo com fonte menor (específica para informações imobiliárias)
        const adicionarCampoGridPequeno = (
          label: string,
          value: string,
          col: number,
          startY: number,
          colWidth: number,
          labelWidth: number = 45
        ): number => {
          const xPos = col === 0 ? margin + 2 : margin + colWidth + 4;
          const valueX = xPos + labelWidth;

          doc.setFontSize(5.1); // Fonte menor
          doc.setFont('helvetica', 'bold');
          doc.text(label, xPos, startY);
          doc.setFont('helvetica', 'normal');

          const valueText = doc.splitTextToSize(
            value,
            colWidth - labelWidth - 4
          );
          doc.text(valueText, valueX, startY);

          return valueText.length * 4; // Altura menor
        };

        dadosParaPDF.informacoesImobiliario.forEach(
          (info: any, index: number) => {
            if (currentY > pageHeight - 30) {
              doc.addPage();
              currentY = 20;
              yPos = currentY;
            }

            const label =
              info.descricaoPrincipal || info.referencia || `Item ${index + 1}`;
            const value =
              info.descricaoItem || info.valor || info.descricao || '-';

            const altura = adicionarCampoGridPequeno(
              `${label}:`,
              safeToString(value),
              currentCol,
              currentY,
              colWidth
            );

            // Manter controle da altura máxima na linha atual
            if (altura > maxHeightInRow) {
              maxHeightInRow = altura;
            }

            if (currentCol === 0) {
              currentCol = 1;
            } else {
              currentCol = 0;
              currentY += maxHeightInRow + 2; // Usar altura máxima da linha
              maxHeightInRow = 0; // Resetar para próxima linha
            }
          }
        );

        // Se terminou na coluna 1, precisa ajustar Y
        if (currentCol === 1) {
          currentY += maxHeightInRow + 2;
        }
        yPos = currentY + 8;
      }

      // Rodapé estilo Prefeitura de Araguaína
      // Verificar se há espaço suficiente antes de adicionar o rodapé
      if (yPos > pageHeight - 35) {
        doc.addPage();
        yPos = 20;
      }

      const footerStartY = pageHeight - 30;
      const footerHeight = 28;

      // Linha cinza no topo do rodapé
      doc.setDrawColor(200, 200, 200);
      doc.setLineWidth(0.2);
      doc.line(margin, footerStartY, pageWidth - margin, footerStartY);

      // Ícone à esquerda
      const iconX = margin + 2;
      const iconY = footerStartY + 2;
      const iconWidth = 30;
      const iconHeight = 20;
      const iconUrl = '/icone.png';

      // Carregar e adicionar ícone
      try {
        const iconImg = new Image();
        iconImg.crossOrigin = 'anonymous';
        await new Promise((resolve) => {
          iconImg.onload = () => {
            try {
              doc.addImage(iconImg, 'PNG', iconX, iconY, iconWidth, iconHeight);
              resolve(true);
            } catch (error) {
              logger.warn('Não foi possível adicionar ícone no rodapé');
              resolve(false);
            }
          };
          iconImg.onerror = () => {
            logger.warn('Não foi possível carregar ícone para rodapé');
            resolve(false);
          };
          iconImg.src = iconUrl;
        });
      } catch (error) {
        logger.warn('Erro ao carregar ícone no rodapé');
      }

      // Informações de contato no centro
      const contactX = iconX + iconWidth + 10;
      const contactY = footerStartY + 5;
      
      doc.setFontSize(7);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(0, 0, 0);
      doc.text(
        'Rua Ademar Vicente Ferreira, N° 1.155, Centro - Araguaína-TO | 77.804-120 | (63) 3411-7159',
        contactX,
        contactY,
        { align: 'left', maxWidth: pageWidth - contactX - 60 }
      );
      doc.text(
        'gabinete.sefaz@araguaina.to.gov.br | www.araguaina.to.gov.br',
        contactX,
        contactY + 5,
        { align: 'left', maxWidth: pageWidth - contactX - 60 }
      );

      // Logo da Prefeitura à direita
      const logoFooterX = pageWidth - margin - 45;
      const logoFooterY = footerStartY + 2;
      const logoFooterWidth = 40;
      const logoFooterHeight = 20;
      const logoFooterUrl = '/logo-araguaina.png';

      try {
        const logoFooterImg = new Image();
        logoFooterImg.crossOrigin = 'anonymous';
        await new Promise((resolve) => {
          logoFooterImg.onload = () => {
            try {
              doc.addImage(logoFooterImg, 'PNG', logoFooterX, logoFooterY, logoFooterWidth, logoFooterHeight);
              resolve(true);
            } catch (error) {
              logger.warn('Não foi possível adicionar logo no rodapé');
              resolve(false);
            }
          };
          logoFooterImg.onerror = () => {
            logger.warn('Não foi possível carregar logo para rodapé');
            resolve(false);
          };
          logoFooterImg.src = logoFooterUrl;
        });
      } catch (error) {
        logger.warn('Erro ao carregar logo no rodapé');
      }

      // Gerar blob URL e abrir em nova aba
      const pdfBlob = doc.output('blob');
      const pdfUrl = URL.createObjectURL(pdfBlob);
      const fileName = `Espelho_Imovel_CCI_${dadosParaPDF.codigoImovel}_${new Date().toISOString().split('T')[0]}.pdf`;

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
      logger.errorSafe(error, 'gerarPDFComDados');
      throw error; // Re-lançar o erro para ser tratado pela função chamadora
    }
  };

  const gerarPDFEspelho = async () => {
    setGeneratingPDF(true);
    try {
      // Sempre buscar dados detalhados da CONSULTA_IMOBILIARIA antes de gerar o PDF
      if (!data.codigoImovel || !token) {
        throw new Error('Código do imóvel ou token não disponível');
      }

      logger.debug('Gerar PDF: Buscando dados da CONSULTA_IMOBILIARIA...');
      const dadosDetalhados = await consultarImovel(data.codigoImovel, token);

      if (!dadosDetalhados) {
        throw new Error('Não foi possível obter dados detalhados do imóvel');
      }

      logger.debug('Dados detalhados carregados. Gerando PDF...');
      await gerarPDFComDados(dadosDetalhados);
    } catch (error: any) {
      logger.errorSafe(error, 'gerarPDFEspelho');
      const errorMessage =
        error?.message || error?.toString() || 'Erro desconhecido';
      alert(
        `Erro ao gerar PDF: ${errorMessage}\n\nVerifique o console para mais detalhes.`
      );
    } finally {
      setGeneratingPDF(false);
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-md mb-6 overflow-hidden border-t-4 border-purple-500">
      <div className="bg-purple-50 px-6 py-4 border-b border-purple-200 flex justify-between items-center">
        <h2 className="text-xl font-bold text-purple-900">Dados do Imóvel</h2>
        <div className="flex items-center gap-2">
          {data.codigoImovel && token && onGerarEspelho && (
            <button
              onClick={handleGerarEspelho}
              disabled={loadingEspelho}
              className="flex items-center gap-2 px-4 py-2 bg-purple-600 text-white text-sm font-semibold rounded hover:bg-purple-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
              title="Ver detalhes completos do imóvel"
            >
              {loadingEspelho ? (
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
                  Carregando...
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
                      d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                    />
                  </svg>
                  Gerar espelho do imóvel
                </>
              )}
            </button>
          )}
        </div>
      </div>

      <div className="p-6">
        {/* Informações Básicas */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
          <div>
            <p className="text-sm font-medium text-gray-500 uppercase tracking-wider mb-1">
              Código do Imóvel (CCI)
            </p>
            <p className="text-xl text-gray-900 font-medium">
              {dadosExibicao.codigoImovel || '-'}
            </p>
          </div>

          {dadosExibicao.inscricaoImovel && (
            <div>
              <p className="text-sm font-medium text-gray-500 uppercase tracking-wider mb-1">
                Inscrição do Imóvel
              </p>
              <p className="text-gray-900">{dadosExibicao.inscricaoImovel}</p>
            </div>
          )}

          {dadosExibicao.tipoImovel && (
            <div>
              <p className="text-sm font-medium text-gray-500 uppercase tracking-wider mb-1">
                Tipo de Imóvel
              </p>
              <p className="text-gray-900">{dadosExibicao.tipoImovel}</p>
            </div>
          )}

          {dadosExibicao.nomeProprietario && (
            <div>
              <p className="text-sm font-medium text-gray-500 uppercase tracking-wider mb-1">
                Proprietário
              </p>
              <p className="text-gray-900">{dadosExibicao.nomeProprietario}</p>
            </div>
          )}

          {dadosExibicao.cpfCnpjProprietario && (
            <div>
              <p className="text-sm font-medium text-gray-500 uppercase tracking-wider mb-1">
                CPF/CNPJ do Proprietário
              </p>
              <p className="text-gray-900 font-mono">
                {dadosExibicao.cpfCnpjProprietario}
              </p>
            </div>
          )}
        </div>

        {/* Endereço */}
        <div className="mb-6 pb-6 border-b border-gray-200">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">Endereço</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {(dadosExibicao.endereco?.tipoLogra ||
              dadosExibicao.endereco?.nomeLogra ||
              dadosExibicao.nomeLogra) && (
              <div className="md:col-span-2">
                <p className="text-sm font-medium text-gray-500 uppercase tracking-wider mb-1">
                  Logradouro
                </p>
                <p className="text-gray-900">
                  {dadosExibicao.endereco?.tipoLogra || ''}{' '}
                  {dadosExibicao.endereco?.nomeLogra ||
                    dadosExibicao.nomeLogra ||
                    '-'}
                </p>
              </div>
            )}

            {(dadosExibicao.endereco?.numero || dadosExibicao.numero) && (
              <div>
                <p className="text-sm font-medium text-gray-500 uppercase tracking-wider mb-1">
                  Número
                </p>
                <p className="text-gray-900">
                  {dadosExibicao.endereco?.numero || dadosExibicao.numero}
                </p>
              </div>
            )}

            {(dadosExibicao.endereco?.nomeBairro ||
              dadosExibicao.nomeBairro) && (
              <div>
                <p className="text-sm font-medium text-gray-500 uppercase tracking-wider mb-1">
                  Bairro
                </p>
                <p className="text-gray-900">
                  {dadosExibicao.endereco?.nomeBairro ||
                    dadosExibicao.nomeBairro}
                </p>
              </div>
            )}

            {(dadosExibicao.endereco?.quadra || dadosExibicao.quadra) && (
              <div>
                <p className="text-sm font-medium text-gray-500 uppercase tracking-wider mb-1">
                  Quadra
                </p>
                <p className="text-gray-900">
                  {dadosExibicao.endereco?.quadra || dadosExibicao.quadra}
                </p>
              </div>
            )}

            {(dadosExibicao.endereco?.lote || dadosExibicao.lote) && (
              <div>
                <p className="text-sm font-medium text-gray-500 uppercase tracking-wider mb-1">
                  Lote
                </p>
                <p className="text-gray-900">
                  {dadosExibicao.endereco?.lote || dadosExibicao.lote}
                </p>
              </div>
            )}

            {(dadosExibicao.endereco?.apto || dadosExibicao.apto) && (
              <div>
                <p className="text-sm font-medium text-gray-500 uppercase tracking-wider mb-1">
                  Apartamento
                </p>
                <p className="text-gray-900">
                  {dadosExibicao.endereco?.apto || dadosExibicao.apto}
                </p>
              </div>
            )}

            {(dadosExibicao.endereco?.complemento ||
              dadosExibicao.complemento) && (
              <div className="md:col-span-2">
                <p className="text-sm font-medium text-gray-500 uppercase tracking-wider mb-1">
                  Complemento
                </p>
                <p className="text-gray-900">
                  {dadosExibicao.endereco?.complemento ||
                    dadosExibicao.complemento}
                </p>
              </div>
            )}

            {(dadosExibicao.endereco?.cep || dadosExibicao.cep) && (
              <div>
                <p className="text-sm font-medium text-gray-500 uppercase tracking-wider mb-1">
                  CEP
                </p>
                <p className="text-gray-900">
                  {dadosExibicao.endereco?.cep || dadosExibicao.cep}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Informações Técnicas */}
        {(dadosExibicao.areaLote !== undefined ||
          dadosExibicao.areaTotalEdif !== undefined ||
          dadosExibicao.areaTotalUni !== undefined ||
          dadosExibicao.valorVenal !== undefined) && (
          <div className="mb-6 pb-6 border-b border-gray-200">
            <h3 className="text-lg font-semibold text-gray-800 mb-4">
              Informações Técnicas
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {dadosExibicao.areaLote !== undefined && (
                <div>
                  <p className="text-sm font-medium text-gray-500 uppercase tracking-wider mb-1">
                    Área do Lote (m²)
                  </p>
                  <p className="text-gray-900">
                    {dadosExibicao.areaLote > 0
                      ? dadosExibicao.areaLote.toLocaleString('pt-BR', {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })
                      : '-'}
                  </p>
                </div>
              )}

              {dadosExibicao.areaTotalEdif !== undefined && (
                <div>
                  <p className="text-sm font-medium text-gray-500 uppercase tracking-wider mb-1">
                    Área Total Edificação (m²)
                  </p>
                  <p className="text-gray-900">
                    {dadosExibicao.areaTotalEdif > 0
                      ? dadosExibicao.areaTotalEdif.toLocaleString('pt-BR', {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })
                      : '-'}
                  </p>
                </div>
              )}

              {dadosExibicao.areaTotalUni !== undefined &&
                dadosExibicao.areaTotalUni > 0 && (
                  <div>
                    <p className="text-sm font-medium text-gray-500 uppercase tracking-wider mb-1">
                      Área Total Unidade (m²)
                    </p>
                    <p className="text-gray-900">
                      {dadosExibicao.areaTotalUni.toLocaleString('pt-BR', {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                    </p>
                  </div>
                )}

              {dadosExibicao.valorVenal !== undefined &&
                dadosExibicao.valorVenal > 0 && (
                  <div>
                    <p className="text-sm font-medium text-gray-500 uppercase tracking-wider mb-1">
                      Valor Venal
                    </p>
                    <p className="text-gray-900 font-semibold">
                      {formatCurrency(dadosExibicao.valorVenal)}
                    </p>
                  </div>
                )}

              {dadosExibicao.vlVenalTerreno !== undefined &&
                dadosExibicao.vlVenalTerreno > 0 && (
                  <div>
                    <p className="text-sm font-medium text-gray-500 uppercase tracking-wider mb-1">
                      Valor Venal Terreno
                    </p>
                    <p className="text-gray-900 font-semibold">
                      {formatCurrency(dadosExibicao.vlVenalTerreno)}
                    </p>
                  </div>
                )}

              {dadosExibicao.vlVenalEdificacao !== undefined &&
                dadosExibicao.vlVenalEdificacao > 0 && (
                  <div>
                    <p className="text-sm font-medium text-gray-500 uppercase tracking-wider mb-1">
                      Valor Venal Edificação
                    </p>
                    <p className="text-gray-900 font-semibold">
                      {formatCurrency(dadosExibicao.vlVenalEdificacao)}
                    </p>
                  </div>
                )}
            </div>
          </div>
        )}

        {/* Datas */}
        {(dadosExibicao.dataCadastro ||
          dadosExibicao.dtCadastro ||
          dadosExibicao.dataHabite ||
          dadosExibicao.dataConstrucao) && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {dadosExibicao.dataCadastro && (
              <div>
                <p className="text-sm font-medium text-gray-500 uppercase tracking-wider mb-1">
                  Data de Cadastro
                </p>
                <p className="text-gray-900">
                  {formatDate(dadosExibicao.dataCadastro)}
                </p>
              </div>
            )}

            {dadosExibicao.dtCadastro && (
              <div>
                <p className="text-sm font-medium text-gray-500 uppercase tracking-wider mb-1">
                  Data de Cadastro
                </p>
                <p className="text-gray-900">
                  {formatDate(dadosExibicao.dtCadastro)}
                </p>
              </div>
            )}

            {dadosExibicao.dataHabite && (
              <div>
                <p className="text-sm font-medium text-gray-500 uppercase tracking-wider mb-1">
                  Data do Habite-se
                </p>
                <p className="text-gray-900">
                  {formatDate(dadosExibicao.dataHabite)}
                </p>
              </div>
            )}

            {dadosExibicao.dataConstrucao && (
              <div>
                <p className="text-sm font-medium text-gray-500 uppercase tracking-wider mb-1">
                  Data de Construção
                </p>
                <p className="text-gray-900">
                  {formatDate(dadosExibicao.dataConstrucao)}
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default ImovelInfo;
