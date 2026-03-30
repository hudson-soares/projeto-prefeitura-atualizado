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
  cndUrl?: string;
}

/* ─── Formatters ──────────────────────────────────────────────────────────── */
const formatCurrency = (value: number) => {
  if (!value || isNaN(value)) return 'R$ 0,00';
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
};

const formatDate = (dateString?: string) => {
  if (!dateString) return '-';
  try {
    // Para strings no padrão ISO (yyyy-mm-dd...), renderiza a data civil
    // sem deslocamento de fuso horário (evita exibir dia anterior).
    const isoDateMatch = dateString.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (isoDateMatch) {
      const [, year, month, day] = isoDateMatch;
      return `${day}/${month}/${year}`;
    }

    const d = new Date(dateString);
    if (isNaN(d.getTime())) return dateString;
    return new Intl.DateTimeFormat('pt-BR').format(d);
  } catch {
    return dateString;
  }
};

const formatCpfCnpj = (v: string): string => {
  if (!v) return '-';
  const c = v.replace(/\D/g, '');
  if (c.length === 11) return c.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4');
  if (c.length === 14) return c.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/, '$1.$2.$3/$4-$5');
  return v;
};

const formatAddress = (t: Taxpayer): string => {
  const p: string[] = [];
  if (t.endereco) p.push(t.endereco);
  if (t.numero) p.push(`nº ${t.numero}`);
  if (t.complemento) p.push(t.complemento);
  if (t.dsBairro || t.bairro) p.push(t.dsBairro || t.bairro);
  if (t.quadra) p.push(`Quadra ${t.quadra}`);
  if (t.lote) p.push(`Lote ${t.lote}`);
  if (t.apartamento) p.push(`Apt ${t.apartamento}`);
  if (t.bloco) p.push(`Bloco ${t.bloco}`);
  if (t.dsCidade) p.push(t.dsCidade);
  if (t.estado) p.push(t.estado);
  if (t.cep) p.push(`CEP: ${t.cep}`);
  return p.filter(Boolean).join(', ') || '-';
};

const isVencimentoEmAtraso = (dataVenc?: string, dataPgto?: string): boolean => {
  if (!dataVenc || dataPgto) return false;
  try {
    const v = new Date(dataVenc), h = new Date();
    h.setHours(0, 0, 0, 0); v.setHours(0, 0, 0, 0);
    return v < h;
  } catch { return false; }
};

const converterImoveisParaMap = (imoveis: Imovel[] | undefined): Map<number, DadosImovel> => {
  const map = new Map<number, DadosImovel>();
  if (!imoveis?.length) return map;
  imoveis.forEach(i => {
    if (i.cci > 0) map.set(i.cci, {
      codigoImovel: i.cci, inscricaoImovel: i.inscricao_imovel,
      nomeLogra: i.dsLograImovel, nomeBairro: i.dsBairroImovel,
      quadra: i.quadraImovel, lote: i.loteImovel, apto: i.apartamentoImovel,
      numero: i.numeroImovel, endereco: i.endereco, estado: i.estadoImovel,
      dsLograImovel: i.dsLograImovel, dsBairroImovel: i.dsBairroImovel,
      quadraImovel: i.quadraImovel, loteImovel: i.loteImovel,
      apartamentoImovel: i.apartamentoImovel, blocoImovel: i.blocoImovel,
      cepImovel: i.cepImovel, complementoImovel: i.complementoImovel,
      cdBairroImovel: i.cdBairroImovel, cdLograImovel: i.cdLograImovel,
      proprietario: i.proprietario, telefoneImovel: i.telefoneImovel, ...i,
    });
  });
  return map;
};

/* ─── Primitive atoms ─────────────────────────────────────────────────────── */

const Spinner = () => (
  <svg className="animate-spin h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24">
    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
    <path className="opacity-75" fill="currentColor"
      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"/>
  </svg>
);

/* Status pill */
const StatusPill = ({ debt }: { debt: Debt }) => {
  if (debt.flagPagamentoTotal === 1)
    return <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-green-100 text-green-700 border border-green-200">Pago</span>;
  return <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-red-100 text-red-700 border border-red-200">Pendente</span>;
};

/* Vencimento badge */
const VencBadge = ({ emAtraso }: { emAtraso: boolean }) => (
  <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold border ${
    emAtraso
      ? 'bg-red-50 text-red-700 border-red-200'
      : 'bg-green-50 text-green-700 border-green-200'
  }`}>
    <span className={`w-1.5 h-1.5 rounded-full ${emAtraso ? 'bg-red-500' : 'bg-green-500'}`}/>
    {emAtraso ? 'Em Atraso' : 'Em Dia'}
  </span>
);

/* Generic icon-button */
const Btn = ({
  onClick, disabled, loading, loadingLabel = '...', children, variant = 'primary', size = 'sm', className = '',
}: {
  onClick: (e: React.MouseEvent) => void;
  disabled?: boolean; loading?: boolean; loadingLabel?: string;
  children: React.ReactNode; variant?: 'primary'|'success'|'emerald'|'ghost'|'gray';
  size?: 'xs'|'sm'|'md'; className?: string;
}) => {
  const colors = {
    primary: 'bg-blue-600 hover:bg-blue-700 text-white',
    success: 'bg-green-600 hover:bg-green-700 text-white',
    emerald: 'bg-emerald-600 hover:bg-emerald-700 text-white',
    ghost:   'bg-white hover:bg-gray-50 text-gray-700 border border-gray-200',
    gray:    'bg-gray-600 hover:bg-gray-700 text-white',
  };
  const sizes = { xs: 'px-2.5 py-1 text-xs', sm: 'px-3 py-1.5 text-xs', md: 'px-4 py-2 text-sm' };
  return (
    <button onClick={onClick} disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-1.5 font-medium rounded-md transition-colors
        disabled:opacity-40 disabled:cursor-not-allowed shrink-0
        ${colors[variant]} ${sizes[size]} ${className}`}>
      {loading ? <><Spinner />{loadingLabel}</> : children}
    </button>
  );
};

/* Labeled field — enforces consistent height via flex column */
const Field = ({ label, children, className = '' }: { label: string; children: React.ReactNode; className?: string }) => (
  <div className={`flex flex-col ${className}`}>
    <span className="text-[10px] font-semibold uppercase tracking-widest text-gray-400 mb-1">{label}</span>
    <div className="text-sm text-gray-800 leading-snug">{children}</div>
  </div>
);

/* Select — uniform height used in filter row */
const FilterSelect = ({
  label, value, onChange, options, placeholder,
}: { label: string; value: string; onChange: (v: string) => void; options: string[]; placeholder: string }) => (
  <div className="flex flex-col">
    <label className="text-[10px] font-semibold uppercase tracking-widest text-gray-400 mb-1">{label}</label>
    <select value={value} onChange={e => onChange(e.target.value)}
      className="h-9 w-full px-3 border border-gray-200 rounded-md text-sm text-gray-700 bg-white
                 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent
                 appearance-none cursor-pointer">
      <option value="">{placeholder}</option>
      {options.map((o, i) => <option key={i} value={o}>{o}</option>)}
    </select>
  </div>
);

/* Date input — uniform height */
const DateInput = ({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) => (
  <div className="flex flex-col">
    <label className="text-[10px] font-semibold uppercase tracking-widest text-gray-400 mb-1">{label}</label>
    <input type="date" value={value} onChange={e => onChange(e.target.value)}
      className="h-9 w-full px-3 border border-gray-200 rounded-md text-sm text-gray-700 bg-white
                 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"/>
  </div>
);

/* Divider */
const Divider = ({ label }: { label: string }) => (
  <div className="flex items-center gap-3 my-1">
    <span className="text-[10px] font-semibold uppercase tracking-widest text-gray-400 whitespace-nowrap">{label}</span>
    <div className="flex-1 h-px bg-gray-200"/>
  </div>
);

/* Modal */
const Modal = ({ title, onClose, children, footer }: {
  title: string; onClose: () => void; children: React.ReactNode; footer?: React.ReactNode;
}) => (
  <div className="fixed inset-0 bg-black/40 flex items-end sm:items-center justify-center z-50 p-0 sm:p-4">
    <div className="bg-white w-full sm:max-w-lg sm:rounded-xl shadow-2xl flex flex-col max-h-[92vh] rounded-t-2xl sm:rounded-t-xl">
      <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between shrink-0">
        <h3 className="text-sm font-bold text-gray-800">{title}</h3>
        <button onClick={onClose} className="p-1.5 -mr-1 text-gray-400 hover:text-gray-600 rounded-lg transition-colors">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12"/>
          </svg>
        </button>
      </div>
      <div className="px-5 py-4 overflow-y-auto flex-1">{children}</div>
      {footer && <div className="px-5 py-4 border-t border-gray-100 shrink-0 flex justify-end gap-2">{footer}</div>}
    </div>
  </div>
);

/* Inline info alert */
const InfoAlert = ({ children, color = 'blue' }: { children: React.ReactNode; color?: 'blue'|'yellow'|'red'|'green' }) => {
  const c = { blue: 'bg-blue-50 border-blue-200 text-blue-800', yellow: 'bg-yellow-50 border-yellow-200 text-yellow-800',
              red: 'bg-red-50 border-red-200 text-red-800', green: 'bg-green-50 border-green-200 text-green-800' };
  return <div className={`rounded-lg border px-4 py-3 text-sm ${c[color]}`}>{children}</div>;
};

/* ─── Parcela card ─────────────────────────────────────────────────────────── */
const ParcelaCard = ({
  parcela, debt, dadosImovel, onPrint, isPrinting,
}: {
  parcela: DuamParcela; debt: Debt; dadosImovel: DadosImovel | null;
  onPrint: (e: React.MouseEvent) => void; isPrinting: boolean;
}) => {
  const nomeLogra  = dadosImovel?.nomeLogra  || dadosImovel?.dsLograImovel  || dadosImovel?.nomeLogradouro || dadosImovel?.logradouro;
  const nomeBairro = dadosImovel?.nomeBairro || dadosImovel?.dsBairroImovel || dadosImovel?.bairro;
  const quadra     = dadosImovel?.quadra     || dadosImovel?.quadraImovel;
  const lote       = dadosImovel?.lote       || dadosImovel?.loteImovel;
  const apto       = dadosImovel?.apto       || dadosImovel?.apartamentoImovel || dadosImovel?.apartamento;
  const emAtraso   = isVencimentoEmAtraso(parcela.dataVencAtu || parcela.dataVenc, parcela.dataPgto);

  /* Value rows — only show if > 0 */
  const valores = [
    { label: 'Saldo',        v: parcela.valorConvertido || parcela.valor, color: 'text-red-600 font-bold', always: true },
    { label: 'Juros',        v: parcela.valorJuros,       color: 'text-orange-600', always: false },
    { label: 'Multa',        v: parcela.valorMulta,       color: 'text-orange-600', always: false },
    { label: 'Atualização',  v: parcela.valorAtualizacao, color: 'text-orange-600', always: false },
    { label: 'Desconto',     v: parcela.valorDesconto,    color: 'text-green-600',  always: false },
    { label: 'Valor Pago',   v: parcela.valorPago,        color: 'text-green-600 font-bold', always: false },
    { label: 'Total Dívida', v: parcela.valorDivida || parcela.valor, color: 'text-gray-900 font-bold', always: true },
  ].filter(row => row.always || (row.v && row.v > 0));

  return (
    <div className="rounded-xl border border-gray-200 overflow-hidden">

      {/* Imóvel strip — only when data available */}
      {dadosImovel && (nomeLogra || nomeBairro || quadra || lote || apto) && (
        <div className="bg-blue-50/60 border-b border-blue-100 px-4 py-2.5 flex flex-wrap gap-x-4 gap-y-1">
          {nomeLogra  && <span className="text-xs text-blue-700"><span className="font-semibold">Logradouro:</span> {nomeLogra}</span>}
          {nomeBairro && <span className="text-xs text-blue-700"><span className="font-semibold">Bairro:</span> {nomeBairro}</span>}
          {quadra     && <span className="text-xs text-blue-700"><span className="font-semibold">Quadra:</span> {String(quadra)}</span>}
          {lote       && <span className="text-xs text-blue-700"><span className="font-semibold">Lote:</span> {String(lote)}</span>}
          {apto       && <span className="text-xs text-blue-700"><span className="font-semibold">Apt:</span> {String(apto)}</span>}
        </div>
      )}

      <div className="p-4 space-y-4">
        {/* Top row: parcela / dates / print button — all on same baseline */}
        <div className="flex flex-wrap items-end gap-x-5 gap-y-3">
          <Field label="Parcela">
            <span className="font-bold text-base text-gray-900">{parcela.parcela}</span>
          </Field>

          <Field label="Vencimento">
            <div className="flex items-center gap-2 flex-wrap">
              <span>{formatDate(parcela.dataVenc)}</span>
              <VencBadge emAtraso={emAtraso}/>
            </div>
          </Field>

          {parcela.dataVencAtu && (
            <Field label="Venc. Atualizado">
              <span>{formatDate(parcela.dataVencAtu)}</span>
            </Field>
          )}

          {parcela.dataPgto && (
            <Field label="Data Pagamento">
              <span className="text-green-700 font-semibold">{formatDate(parcela.dataPgto)}</span>
            </Field>
          )}

          {/* Print button pushed to end */}
          <div className="ml-auto">
            <Btn onClick={onPrint} loading={isPrinting} loadingLabel="Gerando..." variant="primary">
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z"/>
              </svg>
              Imprimir
            </Btn>
          </div>
        </div>

        {/* Value grid */}
        <div className="pt-3 border-t border-gray-100 grid grid-cols-2 sm:grid-cols-4 gap-3">
          {valores.map(row => (
            <Field key={row.label} label={row.label}>
              <span className={row.color}>{formatCurrency(row.v)}</span>
            </Field>
          ))}
        </div>
      </div>
    </div>
  );
};

/* ─── Main component ───────────────────────────────────────────────────────── */
const DebtTable: React.FC<DebtTableProps> = ({ debts, ccp, token, taxpayer, cndUrl }) => {
  const toast = useToast();

  const [expandedDuamDetails, setExpandedDuamDetails] = useState<Set<number>>(new Set());
  const [expandedGroups,      setExpandedGroups]      = useState<Set<string>>(new Set());
  const [printingDuams,       setPrintingDuams]       = useState<Set<string>>(new Set());
  const [generatingExtract,   setGeneratingExtract]   = useState(false);
  const [exportingExcel,      setExportingExcel]      = useState(false);
  const [itemsPerPage,        setItemsPerPage]        = useState(20);
  const [showCNDModal,        setShowCNDModal]        = useState(false);
  const [showWhatsAppAlert,   setShowWhatsAppAlert]   = useState(false);
  const [filtersVisible,      setFiltersVisible]      = useState(false);

  /* Filters */
  const [filtroReceita,              setFiltroReceita]              = useState('');
  const [filtroCCI,                  setFiltroCCI]                  = useState('');
  const [filtroDataVencimentoInicio, setFiltroDataVencimentoInicio] = useState('');
  const [filtroDataVencimentoFim,    setFiltroDataVencimentoFim]    = useState('');
  const [filtroNomeLogra,            setFiltroNomeLogra]            = useState('');
  const [filtroNomeBairro,           setFiltroNomeBairro]           = useState('');
  const [filtroQuadra,               setFiltroQuadra]               = useState('');
  const [filtroLote,                 setFiltroLote]                 = useState('');
  const [filtroApto,                 setFiltroApto]                 = useState('');

  const dadosImoveis = useMemo(() => converterImoveisParaMap(taxpayer?.imoveis), [taxpayer?.imoveis]);

  const activeFilterCount = [
    filtroReceita, filtroCCI, filtroDataVencimentoInicio, filtroDataVencimentoFim,
    filtroNomeLogra, filtroNomeBairro, filtroQuadra, filtroLote, filtroApto,
  ].filter(Boolean).length;

  const clearFilters = () => {
    setFiltroReceita(''); setFiltroCCI(''); setFiltroDataVencimentoInicio('');
    setFiltroDataVencimentoFim(''); setFiltroNomeLogra(''); setFiltroNomeBairro('');
    setFiltroQuadra(''); setFiltroLote(''); setFiltroApto('');
  };

  useEffect(() => { setItemsPerPage(20); }, [
    filtroReceita, filtroCCI, filtroDataVencimentoInicio, filtroDataVencimentoFim,
    filtroNomeLogra, filtroNomeBairro, filtroQuadra, filtroLote, filtroApto,
  ]);

  /* ── handlers ──────────────────────────────────────────────────────────── */
  const handlePrintDuam = async (
    e: React.MouseEvent, duam: number, parcela = 0, isTodasParcela = false
  ) => {
    e.stopPropagation();
    const key = `${duam}_${parcela}_${isTodasParcela}`;
    setPrintingDuams(prev => new Set(prev).add(key));
    try {
      await imprimirDuam(duam, ccp, parcela, token, isTodasParcela);
    } catch (error: any) {
      logger.errorSafe(error, 'imprimirDUAM');
      const msg = error?.message || error?.toString() || '';
      if (msg.includes('Failed to fetch') || msg.includes('NetworkError') || msg.includes('fetch')) {
        setShowWhatsAppAlert(true);
      } else toast.error(`Erro ao gerar PDF: ${msg || 'Erro desconhecido'}`);
    } finally {
      setPrintingDuams(prev => { const s = new Set(prev); s.delete(key); return s; });
    }
  };

  const toggleDuamDetails = (duam: number) =>
    setExpandedDuamDetails(prev => { const s = new Set(prev); s.has(duam) ? s.delete(duam) : s.add(duam); return s; });

  const toggleGroup = (key: string) =>
    setExpandedGroups(prev => { const s = new Set(prev); s.has(key) ? s.delete(key) : s.add(key); return s; });

  /* ── filter logic ──────────────────────────────────────────────────────── */
  const filtrarDebitos = (): Debt[] => debts.filter(debt => {
    const ft = typeof debt.flagPagamentoTotal === 'string' ? parseInt(debt.flagPagamentoTotal, 10) : debt.flagPagamentoTotal;
    if (ft === 1) return false;
    if (filtroReceita && !debt.nomeReceita?.toLowerCase().includes(filtroReceita.toLowerCase())) return false;
    if (filtroCCI && debt.cci.toString() !== filtroCCI) return false;
    if (filtroDataVencimentoInicio || filtroDataVencimentoFim) {
      const di = filtroDataVencimentoInicio ? new Date(filtroDataVencimentoInicio) : null;
      const df = filtroDataVencimentoFim    ? new Date(filtroDataVencimentoFim)    : null;
      if (di) di.setHours(0,0,0,0); if (df) df.setHours(23,59,59,999);
      const ok = debt.duamParcelas?.some(p => {
        const d = new Date(p.dataVencAtu || p.dataVenc); d.setHours(0,0,0,0);
        return (!di || d >= di) && (!df || d <= df);
      });
      if (!ok) return false;
    }
    if (debt.cci > 0) {
      const di2 = dadosImoveis.get(debt.cci);
      if (di2) {
        const nl = di2.endereco?.nomeLogra || di2.nomeLogra || di2.dsLograImovel || di2.nomeLogradouro || di2.logradouro;
        const nb = di2.endereco?.nomeBairro || di2.nomeBairro || di2.dsBairroImovel || di2.bairro;
        const q  = di2.endereco?.quadra || di2.quadra || di2.quadraImovel;
        const l  = di2.endereco?.lote   || di2.lote   || di2.loteImovel;
        const a  = di2.endereco?.apto   || di2.apto   || di2.apartamentoImovel || di2.apartamento;
        if (filtroNomeLogra  && (!nl || !nl.toLowerCase().includes(filtroNomeLogra.toLowerCase())))  return false;
        if (filtroNomeBairro && (!nb || !nb.toLowerCase().includes(filtroNomeBairro.toLowerCase()))) return false;
        if (filtroQuadra && String(q || '') !== filtroQuadra) return false;
        if (filtroLote   && String(l || '') !== filtroLote)   return false;
        if (filtroApto   && String(a || '') !== filtroApto)   return false;
      } else if (filtroNomeLogra || filtroNomeBairro || filtroQuadra || filtroLote || filtroApto) return false;
    } else if (filtroNomeLogra || filtroNomeBairro || filtroQuadra || filtroLote || filtroApto) return false;
    return true;
  });

  const debtsFiltrados = filtrarDebitos();

  /* ── grouping ──────────────────────────────────────────────────────────── */
  interface DebtGroup {
    type: 'cci'|'receita'; key: number|string;
    label: string; debts: Debt[]; imovelInfo?: DadosImovel;
  }

  const agruparDebitos = useMemo((): DebtGroup[] => {
    const byCCI = new Map<number, Debt[]>();
    const byRec = new Map<string, Debt[]>();
    debtsFiltrados.forEach(d => {
      const cci = d.cci || 0;
      if (cci > 0) { if (!byCCI.has(cci)) byCCI.set(cci, []); byCCI.get(cci)!.push(d); }
      else { const r = d.nomeReceita || 'Sem Receita'; if (!byRec.has(r)) byRec.set(r, []); byRec.get(r)!.push(d); }
    });
    const grupos: DebtGroup[] = [];
    Array.from(byCCI.entries()).sort((a, b) => b[0] - a[0]).forEach(([cci, ds]) => {
      ds.sort((a, b) => (a.anoRef||0) - (b.anoRef||0));
      const info = dadosImoveis.get(cci);
      const nl = info?.nomeLogra || info?.dsLograImovel || info?.nomeLogradouro || info?.logradouro || '';
      const nb = info?.nomeBairro || info?.dsBairroImovel || info?.bairro || '';
      const q  = info?.quadra || info?.quadraImovel || '';
      const l  = info?.lote   || info?.loteImovel   || '';
      const a  = info?.apto   || info?.apartamentoImovel || info?.apartamento || '';
      const parts = [nl, q && `Qd. ${q}`, l && `Lt. ${l}`, a && `Apt ${a}`, nb].filter(Boolean);
      grupos.push({ type:'cci', key:cci, label: parts.length ? `CCI ${cci} — ${parts.join(', ')}` : `CCI ${cci}`, debts:ds, imovelInfo:info });
    });
    Array.from(byRec.entries()).sort((a, b) => a[0].localeCompare(b[0])).forEach(([r, ds]) => {
      ds.sort((a, b) => (a.anoRef||0)-(b.anoRef||0));
      grupos.push({ type:'receita', key:r, label:r, debts:ds });
    });
    return grupos;
  }, [debtsFiltrados, dadosImoveis]);

  /* ── pagination ─────────────────────────────────────────────────────────── */
  let debtsCount = 0, temMaisItens = false;
  const gruposParaExibir: DebtGroup[] = [];
  for (const g of agruparDebitos) {
    if (debtsCount + g.debts.length <= itemsPerPage) {
      gruposParaExibir.push(g); debtsCount += g.debts.length;
    } else {
      const r = itemsPerPage - debtsCount;
      if (r > 0) { gruposParaExibir.push({ ...g, debts: g.debts.slice(0, r) }); debtsCount += r; }
      temMaisItens = true; break;
    }
  }
  if (debtsCount < debtsFiltrados.length) temMaisItens = true;
  const totalItens = debtsFiltrados.length;

  /* ── total ──────────────────────────────────────────────────────────────── */
  const calculateTotalDebt = () => {
    let t = 0;
    debtsFiltrados.forEach(d => {
      d.duamParcelas?.forEach(p => {
        const fp = typeof d.flagPagamento === 'string' ? parseInt(d.flagPagamento, 10) : d.flagPagamento;
        const pn = typeof p.parcela === 'string' ? parseInt(p.parcela, 10) : p.parcela;
        if (fp === 0) { if (pn === 0) t += p.valorDivida || 0; }
        else { if (!(fp===1 && pn===0)) t += p.valorDivida || p.valor || 0; }
      });
    });
    return t;
  };

  /* ── filter option lists ────────────────────────────────────────────────── */
  const receitasUnicas = Array.from(new Set(debts.map(d => d.nomeReceita).filter(Boolean))).sort() as string[];
  const ccisUnicos = Array.from(new Set(debts.map(d => d.cci).filter(c => c != null && c > 0) as number[])).sort((a,b)=>a-b);
  const nomesLogra  = Array.from(new Set(Array.from(dadosImoveis.values()).map(i => i.nomeLogra||i.dsLograImovel||i.nomeLogradouro||i.logradouro).filter(Boolean) as string[])).sort();
  const nomesBairro = Array.from(new Set(Array.from(dadosImoveis.values()).map(i => i.nomeBairro||i.dsBairroImovel||i.bairro).filter(Boolean) as string[])).sort();
  const quadras = Array.from(new Set(Array.from(dadosImoveis.values()).map(i=>(i.quadra||i.quadraImovel)?String(i.quadra||i.quadraImovel):null).filter(Boolean) as string[])).sort();
  const lotes   = Array.from(new Set(Array.from(dadosImoveis.values()).map(i=>(i.lote||i.loteImovel)?String(i.lote||i.loteImovel):null).filter(Boolean) as string[])).sort();
  const aptos   = Array.from(new Set(Array.from(dadosImoveis.values()).map(i=>(i.apto||i.apartamentoImovel||i.apartamento)?String(i.apto||i.apartamentoImovel||i.apartamento):null).filter(Boolean) as string[])).sort();

  /* ── CND ────────────────────────────────────────────────────────────────── */
  const gerarCND = () => {
    if (!taxpayer?.cpfCnpj) { toast.error('CPF/CNPJ não encontrado.'); return; }
    const limpo = taxpayer.cpfCnpj.replace(/\D/g, '');
    const url   = cndUrl || 'https://araguaina.prodataweb.inf.br/sig/app.html#/servicosonline/debito-contribuinte';
    setShowCNDModal(true);
    setTimeout(() => {
      const w = window.open(url, '_blank');
      if (w) { setTimeout(()=>{ try { w.postMessage({ type:'FILL_CPF_CNPJ', cpfCnpj:limpo }, '*'); } catch(_){} }, 2000); }
      else toast.error('Popup bloqueado.');
    }, 4000);
  };

  /* ── Excel ──────────────────────────────────────────────────────────────── */
  const handleExportToExcel = () => {
    try {
      setExportingExcel(true);
      exportDebtsToExcel(filtrarDebitos(), taxpayer, dadosImoveis);
      toast.success('Arquivo Excel gerado com sucesso!');
    } catch (error: any) {
      logger.errorSafe(error, 'exportToExcel');
      toast.error(`Erro ao exportar: ${error.message || 'Erro desconhecido'}`);
    } finally { setExportingExcel(false); }
  };

  /* ── PDF extract (full logic preserved) ────────────────────────────────── */
  const gerarExtratoPDF = async () => {
    setGeneratingExtract(true);
    try {
      const doc = new jsPDF();
      const pw = doc.internal.pageSize.getWidth(), ph = doc.internal.pageSize.getHeight();
      const ml = 10, mr = 10, cw = pw - ml - mr;
      let yPos = 10, currentPage = 1;
      const colWidths = [cw*.08,cw*.2,cw*.1,cw*.08,cw*.1,cw*.12,cw*.08,cw*.08,cw*.08,cw*.08];
      const rh = 6;
      let logo64: string|null = null;
      try {
        const img = new Image(); img.crossOrigin = 'anonymous';
        logo64 = await new Promise<string|null>(res=>{
          img.onload = ()=>{ try { const c=document.createElement('canvas'); c.width=img.width; c.height=img.height; const ctx=c.getContext('2d'); if(ctx){ctx.drawImage(img,0,0); res(c.toDataURL('image/png'));} else res(null); } catch{res(null);} };
          img.onerror=()=>res(null); img.src='/logo-araguaina.png';
        });
      } catch{logo64=null;}
      const addHeader=()=>{ yPos=10; const tx=pw-mr; if(logo64){try{doc.addImage(logo64,'PNG',ml,yPos,45,30);}catch{}} doc.setFontSize(10);doc.setFont('helvetica','bold');doc.text('PREFEITURA MUNICIPAL DE ARAGUAÍNA',tx,yPos+6,{align:'right'});doc.setFontSize(9);doc.setFont('helvetica','normal');doc.text('SECRETARIA MUNICIPAL DA FAZENDA',tx,yPos+12,{align:'right'});doc.setFontSize(10);doc.setFont('helvetica','bold');doc.text('EXTRATO DO CONTRIBUINTE',tx,yPos+20,{align:'right'});yPos=45;};
      const addFooter=()=>{ const total=doc.internal.pages.length-1; doc.setFontSize(8);doc.setFont('helvetica','normal');doc.text(`Página ${currentPage} de ${total||1}`,pw/2,ph-10,{align:'center'});doc.text('Município de Araguaína - Sistema de Consulta de Débitos',pw/2,ph-5,{align:'center'});};
      const checkNewPage=(n=30)=>{ if(yPos+n>ph-20){addFooter();doc.addPage();currentPage++;addHeader();}};
      const fmtDT=()=>new Date().toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit',second:'2-digit'});
      addHeader();
      doc.setFontSize(8);doc.text(`Data de Emissão: ${fmtDT()}`,ml,yPos);yPos+=10;
      if(taxpayer){checkNewPage(20);doc.setFillColor(240,240,240);doc.rect(ml,yPos-4,cw,6,'F');doc.setFontSize(9);doc.setFont('helvetica','bold');doc.text('DADOS DO CONTRIBUINTE',ml+2,yPos);yPos+=8;doc.setFont('helvetica','normal');doc.setFontSize(8);doc.text('Nome / Razão Social:',ml,yPos);doc.text(taxpayer.nome||'-',ml+45,yPos);yPos+=5;doc.text('Documento (CPF/CNPJ):',ml,yPos);doc.text(formatCpfCnpj(taxpayer.cpfCnpj||'-'),ml+45,yPos);yPos+=5;if(taxpayer.endereco){doc.text('Endereço:',ml,yPos);doc.text(formatAddress(taxpayer).substring(0,80),ml+45,yPos);yPos+=5;}yPos+=8;}
      const drawTableHeader=()=>{doc.setFillColor(230,230,230);doc.rect(ml,yPos-3.5,cw,5,'F');doc.setFontSize(6);doc.setFont('helvetica','bold');let x=ml+1;['DUAM','Receita','Referência','Parcela','Vencimento','Saldo','Juros','Multa','Atualiz.','Valor Dívida'].forEach((h,i)=>{const w2=i===9?Math.min(colWidths[i],cw-(x-ml)):colWidths[i];doc.text(h,x+w2/2,yPos,{align:'center',maxWidth:w2-2});x+=colWidths[i];});yPos+=5;};
      const drawParcelaRow=(debt:Debt,parcela:DuamParcela)=>{doc.setFont('helvetica','normal');doc.setFontSize(6);let x=ml+1;[String(debt.duam||'-'),(debt.nomeReceita||debt.receita||'IPTU').substring(0,25),debt.mesRef?`${String(debt.mesRef).padStart(2,'0')}/${debt.anoRef||debt.ano}`:String(debt.anoRef||debt.ano||'-'),String(parcela.parcela),formatDate(parcela.dataVencAtu||parcela.dataVenc),formatCurrency(parcela.valorConvertido||parcela.valor||0),parcela.valorJuros>0?formatCurrency(parcela.valorJuros):'-',parcela.valorMulta>0?formatCurrency(parcela.valorMulta):'-',parcela.valorAtualizacao>0?formatCurrency(parcela.valorAtualizacao):'-',formatCurrency(parcela.valorDivida||parcela.valor||0)].forEach((cell,i)=>{const w2=i===9?Math.min(colWidths[i],cw-(x-ml)):colWidths[i];doc.text(cell,x+w2/2,yPos,{align:'center',maxWidth:w2-2});x+=colWidths[i];});yPos+=rh;};
      const drawTotalRow=(label:string,s:number,j:number,m:number,at:number,v:number,fs=6)=>{doc.setLineWidth(0.2);doc.line(ml,yPos,ml+cw,yPos);yPos+=4;doc.setFont('helvetica','bold');doc.setFontSize(fs);let x=ml+1;[label,'-','-','-','-',formatCurrency(s),j>0?formatCurrency(j):'-',m>0?formatCurrency(m):'-',at>0?formatCurrency(at):'-',formatCurrency(v)].forEach((cell,i)=>{const w2=i===9?Math.min(colWidths[i],cw-(x-ml)):colWidths[i];doc.text(cell,x+w2/2,yPos,{align:'center',maxWidth:w2-2});x+=colWidths[i];});yPos+=6;};
      const byImovel=new Map<number,Debt[]>(); const naoVinc:Debt[]=[];
      debtsFiltrados.forEach(d=>{const c=d.cci||0;if(c>0){if(!byImovel.has(c))byImovel.set(c,[]);byImovel.get(c)!.push(d);}else naoVinc.push(d);});
      byImovel.forEach(ds=>ds.sort((a,b)=>b.duam-a.duam)); naoVinc.sort((a,b)=>b.duam-a.duam);
      const ccisOrd=Array.from(byImovel.keys()).sort((a,b)=>b-a);
      let tS=0,tJ=0,tM=0,tA=0,tD=0,tSnv=0,tJnv=0,tMnv=0,tAnv=0,tVnv=0;
      ccisOrd.forEach(cci=>{
        const ds=byImovel.get(cci)!,inf=cci>0?dadosImoveis.get(cci):null;
        checkNewPage(50);
        if(inf&&cci>0){const nl2=inf.endereco?.nomeLogra||inf.nomeLogra,nb2=inf.endereco?.nomeBairro||inf.nomeBairro,q2=inf.endereco?.quadra||inf.quadra,l2=inf.endereco?.lote||inf.lote;
          const hasPend=ds.some(d=>d.duamParcelas?.some(p=>{const fp=typeof d.flagPagamento==='string'?parseInt(d.flagPagamento,10):d.flagPagamento,pn=typeof p.parcela==='string'?parseInt(p.parcela,10):p.parcela;return!(fp===1&&pn===0);}));
          if(hasPend){doc.setFillColor(220,235,250);doc.rect(ml,yPos-4,cw,6,'F');doc.setFontSize(9);doc.setFont('helvetica','bold');doc.text(`DADOS DO IMÓVEL - CCI: ${cci}`,ml+2,yPos);yPos+=8;doc.setFont('helvetica','normal');doc.setFontSize(8);doc.text('CCI:',ml,yPos);doc.setFont('helvetica','bold');doc.text(String(cci),ml+20,yPos);yPos+=5;doc.setFont('helvetica','normal');if(nl2){doc.text('Logradouro:',ml,yPos);doc.text(nl2,ml+45,yPos);yPos+=5;}if(nb2){doc.text('Bairro:',ml,yPos);doc.text(nb2,ml+45,yPos);yPos+=5;}if(q2||l2){doc.text(`Quadra: ${q2||'-'} | Lote: ${l2||'-'}`,ml,yPos);yPos+=5;}yPos+=4;}}
        const pf:Array<{debt:Debt;parcela:DuamParcela}>=[];
        ds.forEach(d=>d.duamParcelas?.filter(p=>{const fp=typeof d.flagPagamento==='string'?parseInt(d.flagPagamento,10):d.flagPagamento,pn=typeof p.parcela==='string'?parseInt(p.parcela,10):p.parcela;return!(fp===1&&pn===0);}).forEach(p=>pf.push({debt:d,parcela:p})));
        if(!pf.length){doc.setFontSize(9);doc.setFont('helvetica','normal');doc.text(cci>0?`DÉBITOS DO IMÓVEL - CCI: ${cci}`:'DÉBITOS (SEM IMÓVEL)',ml,yPos);yPos+=6;doc.text('Nenhuma parcela.',ml,yPos);yPos+=10;}
        else{checkNewPage(20);doc.setFillColor(240,240,240);doc.rect(ml,yPos-4,cw,6,'F');doc.setFontSize(8);doc.setFont('helvetica','bold');doc.text(`DÉBITOS DO IMÓVEL - CCI: ${cci}`,ml+2,yPos);yPos+=8;checkNewPage(20);drawTableHeader();
          let ts=0,tj=0,tm=0,ta=0,tv=0;
          pf.forEach(({debt,parcela})=>{checkNewPage(8);const fp=typeof debt.flagPagamento==='string'?parseInt(debt.flagPagamento,10):debt.flagPagamento,pn=typeof parcela.parcela==='string'?parseInt(parcela.parcela,10):parcela.parcela;
            if(fp===0){if(pn===0){const s2=parcela.valorConvertido||0,j2=parcela.valorJuros||0,m2=parcela.valorMulta||0,a2=parcela.valorAtualizacao||0,v2=parcela.valorDivida||0;ts+=s2;tj+=j2;tm+=m2;ta+=a2;tv+=v2;tS+=s2;tJ+=j2;tM+=m2;tA+=a2;tD+=v2;}}
            else{const s2=parcela.valorConvertido||parcela.valor||0,j2=parcela.valorJuros||0,m2=parcela.valorMulta||0,a2=parcela.valorAtualizacao||0,v2=parcela.valorDivida||parcela.valor||0;ts+=s2;tj+=j2;tm+=m2;ta+=a2;tv+=v2;tS+=s2;tJ+=j2;tM+=m2;tA+=a2;tD+=v2;}
            drawParcelaRow(debt,parcela);});
          if(pf.length>0){drawTotalRow('TOTAL IMÓVEL',ts,tj,tm,ta,tv);yPos+=4;}}
      });
      if(naoVinc.length>0){checkNewPage(50);doc.setFillColor(255,240,220);doc.rect(ml,yPos-4,cw,6,'F');doc.setFontSize(9);doc.setFont('helvetica','bold');doc.text('DÉBITOS NÃO VINCULADOS AO CCI',ml+2,yPos);yPos+=8;
        const nvP:Array<{debt:Debt;parcela:DuamParcela}>=[];
        naoVinc.forEach(d=>d.duamParcelas?.filter(p=>{const fp=typeof d.flagPagamento==='string'?parseInt(d.flagPagamento,10):d.flagPagamento,pn=typeof p.parcela==='string'?parseInt(p.parcela,10):p.parcela;return!(fp===1&&pn===0);}).forEach(p=>nvP.push({debt:d,parcela:p})));
        if(nvP.length>0){checkNewPage(20);drawTableHeader();
          nvP.forEach(({debt,parcela})=>{checkNewPage(8);const fp=typeof debt.flagPagamento==='string'?parseInt(debt.flagPagamento,10):debt.flagPagamento,pn=typeof parcela.parcela==='string'?parseInt(parcela.parcela,10):parcela.parcela;
            if(fp===0){if(pn===0){const s2=parcela.valorConvertido||0,j2=parcela.valorJuros||0,m2=parcela.valorMulta||0,a2=parcela.valorAtualizacao||0,v2=parcela.valorDivida||0;tSnv+=s2;tJnv+=j2;tMnv+=m2;tAnv+=a2;tVnv+=v2;tS+=s2;tJ+=j2;tM+=m2;tA+=a2;tD+=v2;}}
            else{const s2=parcela.valorConvertido||parcela.valor||0,j2=parcela.valorJuros||0,m2=parcela.valorMulta||0,a2=parcela.valorAtualizacao||0,v2=parcela.valorDivida||parcela.valor||0;tSnv+=s2;tJnv+=j2;tMnv+=m2;tAnv+=a2;tVnv+=v2;tS+=s2;tJ+=j2;tM+=m2;tA+=a2;tD+=v2;}
            drawParcelaRow(debt,parcela);});
          if(nvP.length>0){drawTotalRow('TOTAL NÃO VINCULADO',tSnv,tJnv,tMnv,tAnv,tVnv);yPos+=4;}}}
      checkNewPage(15);doc.setFillColor(200,220,255);doc.rect(ml,yPos-4,cw,8,'F');doc.setFont('helvetica','bold');drawTotalRow('TOTAL GERAL',tS,tJ,tM,tA,tD,5);
      const total=doc.getNumberOfPages();for(let i=1;i<=total;i++){doc.setPage(i);addFooter();}
      const blob=doc.output('blob'),url2=URL.createObjectURL(blob),w=window.open(url2,'_blank');
      if(w){setTimeout(()=>URL.revokeObjectURL(url2),1000);}else{doc.save(`Extrato_Debitos_CCP_${ccp}_${new Date().toISOString().split('T')[0]}.pdf`);URL.revokeObjectURL(url2);}
    } catch(error:any){ logger.errorSafe(error,'gerarExtratoPDF'); alert(`Erro ao gerar extrato PDF: ${error.message||'Erro desconhecido'}`);
    } finally { setGeneratingExtract(false); }
  };

  /* ─── Empty state ─────────────────────────────────────────────────────── */
  if (debts.length === 0) {
    return (
      <div className="bg-white p-10 rounded-2xl shadow-sm border border-gray-100 text-center space-y-3">
        <div className="mx-auto w-12 h-12 rounded-full bg-green-100 flex items-center justify-center">
          <svg className="w-6 h-6 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/>
          </svg>
        </div>
        <p className="font-semibold text-gray-800">Nenhum débito encontrado</p>
        <p className="text-sm text-gray-500">Não foram localizadas pendências para o CCP consultado com os critérios atuais.</p>
      </div>
    );
  }

  /* ─── Main render ─────────────────────────────────────────────────────── */
  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">

      {/* ══ HEADER ═══════════════════════════════════════════════════════════ */}
      <div className="px-5 sm:px-6 py-4 border-b border-gray-100 bg-gray-50/80">
        {/* Title + badge */}
        <div className="flex flex-wrap items-center gap-3 mb-4">
          <h3 className="text-base font-bold text-gray-800">Débitos Encontrados</h3>
          <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-red-100 text-red-700 border border-red-200">
            {totalItens} DUAM{totalItens !== 1 && 's'}{temMaisItens ? ` · ${debtsCount} visíveis` : ''}
          </span>
        </div>

        {/* Actions — 2-column on mobile, row on desktop */}
        <div className="grid grid-cols-1 xs:grid-cols-2 sm:flex sm:flex-wrap gap-2">
          <Btn onClick={gerarCND} disabled={!taxpayer?.cpfCnpj} variant="primary" size="md">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/>
            </svg>
            Gerar CND
          </Btn>
          <Btn onClick={handleExportToExcel} loading={exportingExcel} loadingLabel="Exportando…"
            disabled={!debts.length} variant="emerald" size="md">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/>
            </svg>
            Exportar Excel
          </Btn>
          <Btn onClick={gerarExtratoPDF} loading={generatingExtract} loadingLabel="Gerando…"
            disabled={!debts.length} variant="success" size="md">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/>
            </svg>
            Extrato PDF
          </Btn>
        </div>
      </div>

      {/* ══ FILTERS ══════════════════════════════════════════════════════════ */}
      <div className="border-b border-gray-100">
        {/* Toggle bar */}
        <button
          onClick={() => setFiltersVisible(v => !v)}
          className="w-full flex items-center justify-between px-5 sm:px-6 py-3 text-sm font-medium text-gray-600
                     hover:bg-gray-50 transition-colors"
        >
          <span className="flex items-center gap-2">
            <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2a1 1 0 01-.293.707L13 13.414V19a1 1 0 01-.553.894l-4 2A1 1 0 017 21v-7.586L3.293 6.707A1 1 0 013 6V4z"/>
            </svg>
            Filtros
            {activeFilterCount > 0 && (
              <span className="bg-blue-600 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full leading-none">
                {activeFilterCount}
              </span>
            )}
          </span>
          <svg className={`w-4 h-4 text-gray-400 transition-transform ${filtersVisible ? 'rotate-180' : ''}`}
            fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7"/>
          </svg>
        </button>

        {filtersVisible && (
          <div className="px-5 sm:px-6 py-5 bg-gray-50/50 space-y-5">

            {/* Row 1: Receita · CCI · Vencimento (3 equal columns — all inputs at h-9) */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
              <FilterSelect label="Receita" value={filtroReceita} onChange={setFiltroReceita}
                options={receitasUnicas} placeholder="Todas as receitas"/>

              <FilterSelect label="CCI" value={filtroCCI} onChange={setFiltroCCI}
                options={ccisUnicos.map(String)} placeholder="Todos os CCIs"/>

              {/* Vencimento: two date inputs side-by-side inside one cell */}
              <div className="flex flex-col">
                <span className="text-[10px] font-semibold uppercase tracking-widest text-gray-400 mb-1">
                  Vencimento
                </span>
                <div className="grid grid-cols-2 gap-2 items-end">
                  <DateInput label="De" value={filtroDataVencimentoInicio} onChange={setFiltroDataVencimentoInicio}/>
                  <DateInput label="Até" value={filtroDataVencimentoFim}   onChange={setFiltroDataVencimentoFim}/>
                </div>
              </div>
            </div>

            {/* Row 2: Imóvel filters */}
            <div className="space-y-2">
              <Divider label="Imóvel"/>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 items-end">
                <FilterSelect label="Logradouro"  value={filtroNomeLogra}  onChange={setFiltroNomeLogra}  options={nomesLogra}  placeholder="Todos"/>
                <FilterSelect label="Bairro"       value={filtroNomeBairro} onChange={setFiltroNomeBairro} options={nomesBairro} placeholder="Todos"/>
                <FilterSelect label="Quadra"       value={filtroQuadra}     onChange={setFiltroQuadra}     options={quadras}     placeholder="Todas"/>
                <FilterSelect label="Lote"         value={filtroLote}       onChange={setFiltroLote}       options={lotes}       placeholder="Todos"/>
                <FilterSelect label="Apartamento"  value={filtroApto}       onChange={setFiltroApto}       options={aptos}       placeholder="Todos"/>
              </div>
            </div>

            {/* Clear */}
            {activeFilterCount > 0 && (
              <button onClick={clearFilters}
                className="inline-flex items-center gap-1.5 text-xs text-blue-600 hover:text-blue-800 font-medium transition-colors">
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12"/>
                </svg>
                Limpar {activeFilterCount} filtro{activeFilterCount > 1 ? 's' : ''}
              </button>
            )}
          </div>
        )}
      </div>

      {/* ══ DEBT GROUPS ══════════════════════════════════════════════════════ */}
      <div className="divide-y divide-gray-100">
        {gruposParaExibir.map(grupo => {
          const gk     = `${grupo.type}-${grupo.key}`;
          const isOpen = expandedGroups.has(gk);

          return (
            <div key={gk}>

              {/* Group header */}
              <button className="w-full text-left block" onClick={() => toggleGroup(gk)}>
                <div className={`px-5 sm:px-6 py-4 border-l-4 border-blue-500 transition-colors
                  ${isOpen ? 'bg-blue-50' : 'hover:bg-gray-50/80'}`}>
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0 space-y-1">
                      {/* Type label */}
                      <span className="text-[10px] font-bold uppercase tracking-widest text-blue-500">
                        {grupo.type === 'cci' ? 'Imóvel' : 'Receita'}
                      </span>
                      {/* Title */}
                      <p className="text-sm font-bold text-gray-900 leading-snug truncate">{grupo.label}</p>
                      {/* Imóvel meta chips */}
                      {grupo.type === 'cci' && grupo.imovelInfo && (
                        <div className="flex flex-wrap gap-x-3 gap-y-1 pt-0.5">
                          {[
                            ['CCI', String(grupo.key)],
                            ['Rua', grupo.imovelInfo.nomeLogra || grupo.imovelInfo.dsLograImovel],
                            ['Qd.', grupo.imovelInfo.quadra || grupo.imovelInfo.quadraImovel],
                            ['Lt.', grupo.imovelInfo.lote   || grupo.imovelInfo.loteImovel],
                            ['Apt', grupo.imovelInfo.apto   || grupo.imovelInfo.apartamentoImovel || grupo.imovelInfo.apartamento],
                            ['Bairro', grupo.imovelInfo.nomeBairro || grupo.imovelInfo.dsBairroImovel],
                          ].filter(([, v]) => v).map(([k, v]) => (
                            <span key={k as string} className="text-xs text-gray-500">
                              <span className="font-semibold text-gray-700">{k as string}</span> {v as string}
                            </span>
                          ))}
                        </div>
                      )}
                      {/* Debt count */}
                      <span className="text-xs text-gray-400">
                        {grupo.debts.length} {grupo.debts.length === 1 ? 'débito' : 'débitos'}
                      </span>
                    </div>
                    {/* Chevron */}
                    <svg className={`w-4 h-4 text-gray-400 mt-1 shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                      fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7"/>
                    </svg>
                  </div>
                </div>
              </button>

              {/* Group body */}
              {isOpen && (
                <div className="divide-y divide-gray-100 bg-white">
                  {grupo.debts.map((debt, idx) => {
                    const isDetailsOpen    = expandedDuamDetails.has(debt.duam);
                    const parcelasFiltradas = debt.duamParcelas?.filter(p => {
                      const isPago = debt.flagPagamento===1 || debt.flagPagamento==='1';
                      const isZero = p.parcela===0 || p.parcela==='0';
                      return !(isPago && isZero);
                    }) || [];

                    return (
                      <div key={debt.duam || idx} className="px-5 sm:px-6 py-5">

                        {/* DUAM summary — all items aligned to baseline via items-end */}
                        <div className="flex flex-wrap items-end gap-x-6 gap-y-3">

                          <Field label="DUAM">
                            <span className="text-lg font-black text-blue-600 leading-none">{debt.duam}</span>
                          </Field>

                          <Field label="Receita">
                            <span className="font-medium">{debt.nomeReceita || '-'}</span>
                          </Field>

                          <Field label="CCI">
                            <span>{debt.cci || '-'}</span>
                          </Field>

                          <Field label="Referência">
                            <span>
                              {debt.mesRef
                                ? `${String(debt.mesRef).padStart(2,'0')}/${debt.anoRef}`
                                : debt.anoRef || '-'}
                            </span>
                          </Field>

                          <Field label="Parcelas">
                            <span>{parcelasFiltradas.length} parcela{parcelasFiltradas.length !== 1 && 's'}</span>
                          </Field>

                          {/* Status + actions — pushed right on desktop, full-width row on mobile */}
                          <div className="flex items-center gap-2 flex-wrap w-full sm:w-auto sm:ml-auto pt-1 sm:pt-0">
                            <StatusPill debt={debt}/>
                            <Btn onClick={e => handlePrintDuam(e, debt.duam, 0, true)}
                              loading={printingDuams.has(`${debt.duam}_0_true`)} loadingLabel="Gerando…"
                              variant="primary" className="flex-1 sm:flex-none">
                              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                                  d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z"/>
                              </svg>
                              Imprimir
                            </Btn>
                            <Btn onClick={() => toggleDuamDetails(debt.duam)} variant="ghost"
                              className="flex-1 sm:flex-none">
                              <svg className={`w-3.5 h-3.5 transition-transform ${isDetailsOpen ? 'rotate-180' : ''}`}
                                fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7"/>
                              </svg>
                              {isDetailsOpen ? 'Ocultar' : 'Detalhar'}
                            </Btn>
                          </div>
                        </div>

                        {/* Expanded parcelas */}
                        {isDetailsOpen && parcelasFiltradas.length > 0 && (
                          <div className="mt-4 space-y-3">
                            {parcelasFiltradas.map((parcela, pIdx) => (
                              <ParcelaCard
                                key={pIdx}
                                parcela={parcela}
                                debt={debt}
                                dadosImovel={debt.cci > 0 ? dadosImoveis.get(debt.cci) || null : null}
                                onPrint={e => handlePrintDuam(e, debt.duam, parcela.parcela, false)}
                                isPrinting={printingDuams.has(`${debt.duam}_${parcela.parcela}_false`)}
                              />
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* ══ LOAD MORE ════════════════════════════════════════════════════════ */}
      {temMaisItens && (
        <div className="px-5 sm:px-6 py-5 border-t border-gray-100 bg-gray-50/50 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p className="text-xs text-gray-400 order-2 sm:order-1">
            Mostrando {debtsCount} de {totalItens} débitos
          </p>
          <button onClick={() => setItemsPerPage(p => p + 20)}
            className="order-1 sm:order-2 inline-flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700
                       text-white text-sm font-semibold rounded-lg transition-colors w-full sm:w-auto justify-center">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7"/>
            </svg>
            Ver mais ({totalItens - debtsCount} restantes)
          </button>
        </div>
      )}

      {/* ══ GRAND TOTAL ══════════════════════════════════════════════════════ */}
      <div className="px-5 sm:px-6 py-4 border-t border-gray-100 bg-gray-50/80">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-widest text-gray-400">Total Geral</span>
          <span className="text-2xl font-black text-red-600 tabular-nums">{formatCurrency(calculateTotalDebt())}</span>
        </div>
      </div>

      {/* ══ CND MODAL ════════════════════════════════════════════════════════ */}
      {showCNDModal && taxpayer?.cpfCnpj && (
        <Modal title="Gerar Certidão Negativa de Débitos (CND)" onClose={() => setShowCNDModal(false)}
          footer={
            <Btn onClick={() => setShowCNDModal(false)} variant="ghost">Fechar</Btn>
          }>
          <div className="space-y-4">
            <InfoAlert color="blue">
              <p className="font-semibold mb-0.5">Página do SIG aberta em nova aba</p>
              <p className="text-xs">CPF/CNPJ: <span className="font-mono font-bold">{formatCpfCnpj(taxpayer.cpfCnpj)}</span></p>
            </InfoAlert>
            <div>
              <p className="text-sm font-semibold text-gray-800 mb-3">Siga os passos na página aberta:</p>
              <ol className="space-y-2 text-sm text-gray-700 list-decimal list-inside">
                <li>Preencha o CPF/CNPJ: <code className="font-mono text-xs bg-gray-100 px-1.5 py-0.5 rounded">{taxpayer.cpfCnpj.replace(/\D/g,'')}</code></li>
                <li>Clique em <strong>Pesquisar</strong></li>
                <li>Clique em <strong>Imprimir certidão</strong></li>
                <li>Informe a <strong>finalidade</strong></li>
                <li>Clique em <strong>Confirmar</strong></li>
              </ol>
            </div>
            <InfoAlert color="yellow">
              Algumas etapas precisam ser realizadas manualmente por políticas de segurança do navegador.
            </InfoAlert>
          </div>
        </Modal>
      )}

      {/* ══ WHATSAPP ERROR MODAL ═════════════════════════════════════════════ */}
      {showWhatsAppAlert && (
        <Modal title="Erro ao Gerar PDF" onClose={() => setShowWhatsAppAlert(false)}
          footer={
            <Btn onClick={() => setShowWhatsAppAlert(false)} variant="primary">Entendi</Btn>
          }>
          <div className="space-y-4">
            <InfoAlert color="red">
              <p className="font-semibold mb-0.5">Não foi possível gerar o PDF</p>
              <p className="text-xs">Ocorreu um erro de conexão. Por favor, entre em contato com a Prefeitura.</p>
            </InfoAlert>
            <InfoAlert color="green">
              <p className="font-semibold mb-2">Entre em contato pelo WhatsApp</p>
              <a href="https://wa.me/556334125572" target="_blank" rel="noopener noreferrer"
                className="inline-flex items-center gap-2 font-bold underline hover:no-underline">
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.883-3.544-.214-.361A9.87 9.87 0 012.002 12C2.002 6.551 6.438 2.116 11.886 2.116c2.64 0 5.122 1.03 6.98 2.898a9.825 9.825 0 012.893 6.98c0 5.449-4.436 9.884-9.884 9.884"/>
                </svg>
                (63) 3412-5572
              </a>
              <p className="text-xs mt-1">Nossa equipe está pronta para ajudá-lo.</p>
            </InfoAlert>
          </div>
        </Modal>
      )}
    </div>
  );
};

export default DebtTable;
