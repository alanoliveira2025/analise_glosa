import React, { useState, useMemo, useCallback, createContext, useContext } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line, ComposedChart, Area } from 'recharts';
import { Upload, Download, Filter, TrendingUp, TrendingDown, Users, DollarSign, Clock, AlertTriangle, CheckCircle, XCircle, BarChart3, Circle, Activity, Target, Award, FileSpreadsheet, Edit3, Save, X, ChevronDown, ChevronUp, Search, Settings, RefreshCw, Trash2, Plus, Check, AlertCircle, Info, MapPin } from 'lucide-react';
import * as XLSX from 'xlsx';

// ============================================
// CONSTANTES
// ============================================
const COLORS = ['#3b82f6', '#ef4444', '#22c55e', '#f59e0b', '#8b5cf6', '#ec4899', '#06b6d4', '#84cc16', '#f97316', '#6366f1'];

const TOAST_TYPES = {
  success: { bg: 'bg-green-500', icon: CheckCircle },
  error: { bg: 'bg-red-500', icon: XCircle },
  warning: { bg: 'bg-yellow-500', icon: AlertTriangle },
  info: { bg: 'bg-blue-500', icon: Info }
};

// ============================================
// UTILITÁRIOS
// ============================================
const formatCurrency = (value) => {
  if (value === null || value === undefined || isNaN(value)) return 'R$ 0,00';
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
};

const formatNumber = (value, decimals = 1) => {
  if (value === null || value === undefined || isNaN(value)) return '0';
  return new Intl.NumberFormat('pt-BR', { minimumFractionDigits: decimals, maximumFractionDigits: decimals }).format(value);
};

const formatPercent = (value) => {
  if (value === null || value === undefined || isNaN(value)) return '0%';
  return `${formatNumber(value, 1)}%`;
};

const generateId = () => `${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

// ============================================
// CONTEXTO DE TOAST (NOTIFICAÇÕES)
// ============================================
const ToastContext = createContext();

const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);

  const addToast = useCallback((message, type = 'info', duration = 3000) => {
    const id = generateId();
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, duration);
  }, []);

  const removeToast = useCallback((id) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  return (
    <ToastContext.Provider value={{ addToast }}>
      {children}
      <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2">
        {toasts.map(toast => {
          const { bg, icon: Icon } = TOAST_TYPES[toast.type];
          return (
            <div
              key={toast.id}
              className={`${bg} text-white px-4 py-3 rounded-lg shadow-lg flex items-center gap-3 min-w-[300px] animate-slide-in`}
              role="alert"
            >
              <Icon size={20} />
              <span className="flex-1">{toast.message}</span>
              <button
                onClick={() => removeToast(toast.id)}
                className="hover:bg-white/20 rounded p-1"
                aria-label="Fechar notificação"
              >
                <X size={16} />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
};

const useToast = () => useContext(ToastContext);

// ============================================
// MODAL DE CONFIRMAÇÃO
// ============================================
const ConfirmModal = ({ isOpen, title, message, onConfirm, onCancel, confirmText = 'Confirmar', cancelText = 'Cancelar', type = 'warning' }) => {
  if (!isOpen) return null;

  const typeStyles = {
    warning: 'bg-yellow-100 text-yellow-600',
    danger: 'bg-red-100 text-red-600',
    info: 'bg-blue-100 text-blue-600'
  };

  const buttonStyles = {
    warning: 'bg-yellow-600 hover:bg-yellow-700',
    danger: 'bg-red-600 hover:bg-red-700',
    info: 'bg-blue-600 hover:bg-blue-700'
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" role="dialog" aria-modal="true">
      <div className="bg-white rounded-xl shadow-2xl max-w-md w-full mx-4 overflow-hidden animate-scale-in">
        <div className={`p-4 ${typeStyles[type]} flex items-center gap-3`}>
          <AlertCircle size={24} />
          <h3 className="font-semibold text-lg">{title}</h3>
        </div>
        <div className="p-6">
          <p className="text-gray-600">{message}</p>
        </div>
        <div className="px-6 pb-6 flex gap-3 justify-end">
          <button
            onClick={onCancel}
            className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
          >
            {cancelText}
          </button>
          <button
            onClick={onConfirm}
            className={`px-4 py-2 text-white rounded-lg transition-colors ${buttonStyles[type]}`}
          >
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
};

// ============================================
// SKELETON LOADING
// ============================================
const Skeleton = ({ className = '' }) => (
  <div className={`animate-pulse bg-gray-200 rounded ${className}`} />
);

const TableSkeleton = ({ rows = 5, cols = 6 }) => (
  <div className="bg-white rounded-xl shadow-lg overflow-hidden">
    <div className="p-4 border-b">
      <Skeleton className="h-10 w-64" />
    </div>
    <div className="p-4">
      <div className="space-y-3">
        {Array(rows).fill(0).map((_, i) => (
          <div key={i} className="flex gap-4">
            {Array(cols).fill(0).map((_, j) => (
              <Skeleton key={j} className="h-8 flex-1" />
            ))}
          </div>
        ))}
      </div>
    </div>
  </div>
);

// ============================================
// MULTI SELECT COMPONENT
// ============================================
const MultiSelect = ({ label, options, selectedValues, onChange, placeholder = 'Selecione...', formatOption }) => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = React.useRef(null);

  // Fecha dropdown ao clicar fora
  React.useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const toggleOption = (value) => {
    if (selectedValues.includes(value)) {
      onChange(selectedValues.filter(v => v !== value));
    } else {
      onChange([...selectedValues, value]);
    }
  };

  const selectAll = () => {
    if (selectedValues.length === options.length) {
      onChange([]);
    } else {
      onChange([...options]);
    }
  };

  const displayText = selectedValues.length === 0
    ? placeholder
    : selectedValues.length === options.length
    ? 'Todos'
    : `${selectedValues.length} selecionado(s)`;

  const formatDisplay = (option) => {
    return formatOption ? formatOption(option) : option;
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <label className="block text-xs text-gray-500 mb-1">{label}</label>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-blue-500 bg-white text-left flex items-center justify-between hover:bg-gray-50"
        aria-label={`${label} - ${displayText}`}
      >
        <span className={selectedValues.length === 0 ? 'text-gray-400' : 'text-gray-700'}>
          {displayText}
        </span>
        <ChevronDown size={16} className={`transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <div className="absolute z-50 mt-1 w-full bg-white border rounded-lg shadow-lg max-h-60 overflow-y-auto">
          {options.length > 0 && (
            <div className="sticky top-0 bg-gray-50 border-b px-3 py-2">
              <button
                type="button"
                onClick={selectAll}
                className="text-xs text-blue-600 hover:text-blue-800 font-medium flex items-center gap-1"
              >
                <Check size={14} />
                {selectedValues.length === options.length ? 'Desmarcar Todos' : 'Selecionar Todos'}
              </button>
            </div>
          )}

          <div className="py-1">
            {options.length === 0 ? (
              <div className="px-3 py-2 text-sm text-gray-500">Nenhuma opção disponível</div>
            ) : (
              options.map(option => (
                <label
                  key={option}
                  className="flex items-center px-3 py-2 hover:bg-blue-50 cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={selectedValues.includes(option)}
                    onChange={() => toggleOption(option)}
                    className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500 mr-2"
                  />
                  <span className="text-sm text-gray-700 flex-1">{formatDisplay(option)}</span>
                </label>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};

// ============================================
// KPI CARD
// ============================================
const KPICard = ({ title, value, subtitle, icon: Icon, trend, trendValue, color = 'blue' }) => {
  const colorClasses = {
    blue: 'bg-blue-50 text-blue-600 border-blue-200',
    red: 'bg-red-50 text-red-600 border-red-200',
    green: 'bg-green-50 text-green-600 border-green-200',
    yellow: 'bg-yellow-50 text-yellow-600 border-yellow-200',
    purple: 'bg-purple-50 text-purple-600 border-purple-200',
  };

  return (
    <div className={`p-4 rounded-xl border-2 ${colorClasses[color]} transition-all hover:shadow-lg`}>
      <div className="flex items-center justify-between mb-2">
        <span className="text-sm font-medium opacity-80">{title}</span>
        <Icon size={20} aria-hidden="true" />
      </div>
      <div className="text-2xl font-bold mb-1">{value}</div>
      {subtitle && <div className="text-xs opacity-70">{subtitle}</div>}
      {trend !== undefined && (
        <div className={`flex items-center mt-2 text-xs ${trend === 'up' ? 'text-red-500' : 'text-green-500'}`}>
          {trend === 'up' ? <TrendingUp size={14} aria-hidden="true" /> : <TrendingDown size={14} aria-hidden="true" />}
          <span className="ml-1">{trendValue}</span>
        </div>
      )}
    </div>
  );
};

// ============================================
// TABELA EDITÁVEL DE DADOS (MELHORADA)
// ============================================
const EditableDataTable = ({ data, onUpdate, onDelete, onAdd, columns, equipesOptions = [] }) => {
  const { addToast } = useToast();
  const [editingId, setEditingId] = useState(null);
  const [editData, setEditData] = useState({});
  const [sortConfig, setSortConfig] = useState({ key: null, direction: 'asc' });
  const [currentPage, setCurrentPage] = useState(1);
  const [searchTerm, setSearchTerm] = useState('');
  const [itemsPerPage, setItemsPerPage] = useState(15);
  const [selectedRows, setSelectedRows] = useState(new Set());
  const [showAddModal, setShowAddModal] = useState(false);
  const [newRowData, setNewRowData] = useState({});
  const [confirmModal, setConfirmModal] = useState({ isOpen: false, type: '', data: null });
  const [validationErrors, setValidationErrors] = useState({});

  // Validação de campos
  const validateField = (key, value, col) => {
    if (col.required && (!value || value === '')) {
      return `${col.label} é obrigatório`;
    }
    if (col.type === 'number' && value && isNaN(parseFloat(value))) {
      return `${col.label} deve ser um número válido`;
    }
    if (col.type === 'number' && col.min !== undefined && parseFloat(value) < col.min) {
      return `${col.label} deve ser maior ou igual a ${col.min}`;
    }
    return null;
  };

  const validateRow = (rowData) => {
    const errors = {};
    columns.forEach(col => {
      if (col.editable) {
        const error = validateField(col.key, rowData[col.key], col);
        if (error) errors[col.key] = error;
      }
    });
    return errors;
  };

  const filteredData = useMemo(() => {
    if (!searchTerm) return data;
    return data.filter(row =>
      Object.values(row).some(val =>
        String(val).toLowerCase().includes(searchTerm.toLowerCase())
      )
    );
  }, [data, searchTerm]);

  const sortedData = useMemo(() => {
    if (!sortConfig.key) return filteredData;
    return [...filteredData].sort((a, b) => {
      const aVal = a[sortConfig.key];
      const bVal = b[sortConfig.key];
      if (aVal < bVal) return sortConfig.direction === 'asc' ? -1 : 1;
      if (aVal > bVal) return sortConfig.direction === 'asc' ? 1 : -1;
      return 0;
    });
  }, [filteredData, sortConfig]);

  const paginatedData = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return sortedData.slice(start, start + itemsPerPage);
  }, [sortedData, currentPage, itemsPerPage]);

  const totalPages = Math.ceil(sortedData.length / itemsPerPage);

  const handleSort = (key) => {
    setSortConfig(prev => ({
      key,
      direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc'
    }));
  };

  const startEdit = (row) => {
    setEditingId(row._id);
    setEditData({ ...row });
    setValidationErrors({});
  };

  const saveEdit = () => {
    const errors = validateRow(editData);
    if (Object.keys(errors).length > 0) {
      setValidationErrors(errors);
      addToast('Corrija os erros de validação', 'error');
      return;
    }

    setConfirmModal({
      isOpen: true,
      type: 'save',
      data: editData,
      title: 'Confirmar Alteração',
      message: 'Deseja salvar as alterações neste registro?'
    });
  };

  const confirmSaveEdit = () => {
    onUpdate(editingId, editData);
    setEditingId(null);
    setEditData({});
    setValidationErrors({});
    setConfirmModal({ isOpen: false });
    addToast('Registro atualizado com sucesso!', 'success');
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditData({});
    setValidationErrors({});
  };

  const handleDeleteSingle = (row) => {
    setConfirmModal({
      isOpen: true,
      type: 'deleteSingle',
      data: row,
      title: 'Confirmar Exclusão',
      message: `Deseja excluir este registro? Esta ação não pode ser desfeita.`
    });
  };

  const handleDeleteSelected = () => {
    if (selectedRows.size === 0) {
      addToast('Selecione pelo menos um registro', 'warning');
      return;
    }
    setConfirmModal({
      isOpen: true,
      type: 'deleteMultiple',
      data: Array.from(selectedRows),
      title: 'Confirmar Exclusão em Lote',
      message: `Deseja excluir ${selectedRows.size} registro(s)? Esta ação não pode ser desfeita.`
    });
  };

  const confirmDelete = () => {
    if (confirmModal.type === 'deleteSingle') {
      onDelete([confirmModal.data._id]);
      addToast('Registro excluído com sucesso!', 'success');
    } else if (confirmModal.type === 'deleteMultiple') {
      onDelete(confirmModal.data);
      setSelectedRows(new Set());
      addToast(`${confirmModal.data.length} registro(s) excluído(s)!`, 'success');
    }
    setConfirmModal({ isOpen: false });
  };

  const toggleRowSelection = (id) => {
    setSelectedRows(prev => {
      const newSet = new Set(prev);
      if (newSet.has(id)) {
        newSet.delete(id);
      } else {
        newSet.add(id);
      }
      return newSet;
    });
  };

  const toggleAllSelection = () => {
    if (selectedRows.size === paginatedData.length) {
      setSelectedRows(new Set());
    } else {
      setSelectedRows(new Set(paginatedData.map(row => row._id)));
    }
  };

  const handleAddNew = () => {
    const errors = validateRow(newRowData);
    if (Object.keys(errors).length > 0) {
      setValidationErrors(errors);
      addToast('Preencha todos os campos obrigatórios', 'error');
      return;
    }

    onAdd(newRowData);
    setShowAddModal(false);
    setNewRowData({});
    setValidationErrors({});
    addToast('Novo registro adicionado com sucesso!', 'success');
  };

  const renderEditField = (col, value, onChange, error) => {
    const baseClass = `w-full px-2 py-1 border rounded text-sm focus:ring-2 focus:ring-blue-500 ${error ? 'border-red-500 bg-red-50' : 'border-gray-300'}`;

    if (col.key === 'EQUIPE' && equipesOptions.length > 0) {
      return (
        <select
          value={value || ''}
          onChange={(e) => onChange(col.key, e.target.value)}
          className={baseClass}
          aria-label={col.label}
          aria-invalid={!!error}
        >
          <option value="">Selecione...</option>
          {equipesOptions.map(eq => (
            <option key={eq} value={eq}>{eq}</option>
          ))}
        </select>
      );
    }

    return (
      <input
        type={col.type || 'text'}
        value={value || ''}
        onChange={(e) => onChange(col.key, e.target.value)}
        className={baseClass}
        aria-label={col.label}
        aria-invalid={!!error}
        step={col.type === 'number' ? '0.01' : undefined}
      />
    );
  };

  return (
    <>
      <div className="bg-white rounded-xl shadow-lg overflow-hidden">
        {/* Header com busca e ações */}
        <div className="p-4 border-b flex flex-wrap items-center justify-between gap-4">
          <div className="relative flex-1 min-w-[200px] max-w-md">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} aria-hidden="true" />
            <input
              type="text"
              placeholder="Buscar nos dados..."
              value={searchTerm}
              onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
              className="w-full pl-10 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              aria-label="Buscar registros"
            />
          </div>

          <div className="flex items-center gap-3">
            <span className="text-sm text-gray-500">{sortedData.length} registros</span>

            <button
              onClick={() => { setShowAddModal(true); setNewRowData({}); setValidationErrors({}); }}
              className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
              aria-label="Adicionar nova equipe"
            >
              <Plus size={18} />
              Nova Equipe
            </button>

            {selectedRows.size > 0 && (
              <button
                onClick={handleDeleteSelected}
                className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
                aria-label={`Excluir ${selectedRows.size} registros selecionados`}
              >
                <Trash2 size={18} />
                <span className="hidden sm:inline">Excluir ({selectedRows.size})</span>
              </button>
            )}
          </div>
        </div>

        {/* Tabela */}
        <div className="overflow-x-auto">
          <table className="w-full text-sm" role="grid">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-3 py-3 text-center">
                  <input
                    type="checkbox"
                    checked={selectedRows.size === paginatedData.length && paginatedData.length > 0}
                    onChange={toggleAllSelection}
                    className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    aria-label="Selecionar todos"
                  />
                </th>
                <th className="px-3 py-3 text-left font-semibold text-gray-700">Ações</th>
                {columns.map(col => (
                  <th
                    key={col.key}
                    onClick={() => handleSort(col.key)}
                    className="px-3 py-3 text-left font-semibold text-gray-700 cursor-pointer hover:bg-gray-100 whitespace-nowrap"
                    role="columnheader"
                    aria-sort={sortConfig.key === col.key ? (sortConfig.direction === 'asc' ? 'ascending' : 'descending') : 'none'}
                  >
                    <div className="flex items-center gap-1">
                      {col.label}
                      {col.required && <span className="text-red-500">*</span>}
                      {sortConfig.key === col.key && (
                        sortConfig.direction === 'asc' ? <ChevronUp size={14} aria-hidden="true" /> : <ChevronDown size={14} aria-hidden="true" />
                      )}
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y">
              {paginatedData.map((row) => (
                <tr key={row._id} className={`hover:bg-gray-50 ${selectedRows.has(row._id) ? 'bg-blue-50' : ''}`}>
                  <td className="px-3 py-2 text-center">
                    <input
                      type="checkbox"
                      checked={selectedRows.has(row._id)}
                      onChange={() => toggleRowSelection(row._id)}
                      className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                      aria-label={`Selecionar registro ${row._id}`}
                    />
                  </td>
                  <td className="px-3 py-2">
                    {editingId === row._id ? (
                      <div className="flex gap-1">
                        <button
                          onClick={saveEdit}
                          className="p-1.5 text-green-600 hover:bg-green-100 rounded transition-colors"
                          aria-label="Salvar alterações"
                          title="Salvar"
                        >
                          <Save size={16} />
                        </button>
                        <button
                          onClick={cancelEdit}
                          className="p-1.5 text-gray-600 hover:bg-gray-100 rounded transition-colors"
                          aria-label="Cancelar edição"
                          title="Cancelar"
                        >
                          <X size={16} />
                        </button>
                      </div>
                    ) : (
                      <div className="flex gap-1">
                        <button
                          onClick={() => startEdit(row)}
                          className="p-1.5 text-blue-600 hover:bg-blue-100 rounded transition-colors"
                          aria-label="Editar registro"
                          title="Editar"
                        >
                          <Edit3 size={16} />
                        </button>
                        <button
                          onClick={() => handleDeleteSingle(row)}
                          className="p-1.5 text-red-600 hover:bg-red-100 rounded transition-colors"
                          aria-label="Excluir registro"
                          title="Excluir"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    )}
                  </td>
                  {columns.map(col => (
                    <td key={col.key} className="px-3 py-2 whitespace-nowrap">
                      {editingId === row._id && col.editable ? (
                        <div>
                          {renderEditField(
                            col,
                            editData[col.key],
                            (key, value) => setEditData(prev => ({ ...prev, [key]: value })),
                            validationErrors[col.key]
                          )}
                          {validationErrors[col.key] && (
                            <span className="text-xs text-red-500">{validationErrors[col.key]}</span>
                          )}
                        </div>
                      ) : (
                        <span className={col.className || ''}>
                          {col.format ? col.format(row[col.key]) : row[col.key]}
                        </span>
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Paginação */}
        {totalPages > 0 && (
          <div className="p-4 border-t flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-600">Itens por página:</span>
              <select
                value={itemsPerPage}
                onChange={(e) => { setItemsPerPage(Number(e.target.value)); setCurrentPage(1); }}
                className="border rounded px-2 py-1 text-sm focus:ring-2 focus:ring-blue-500"
                aria-label="Itens por página"
              >
                <option value={15}>15</option>
                <option value={30}>30</option>
                <option value={50}>50</option>
                <option value={100}>100</option>
              </select>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setCurrentPage(1)}
                disabled={currentPage === 1}
                className="px-2 py-1 border rounded disabled:opacity-50 hover:bg-gray-100 transition-colors"
                aria-label="Primeira página"
              >
                «
              </button>
              <button
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className="px-3 py-1 border rounded disabled:opacity-50 hover:bg-gray-100 transition-colors"
                aria-label="Página anterior"
              >
                Anterior
              </button>
              <span className="text-sm text-gray-600 px-2">
                Página {currentPage} de {totalPages}
              </span>
              <button
                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
                className="px-3 py-1 border rounded disabled:opacity-50 hover:bg-gray-100 transition-colors"
                aria-label="Próxima página"
              >
                Próxima
              </button>
              <button
                onClick={() => setCurrentPage(totalPages)}
                disabled={currentPage === totalPages}
                className="px-2 py-1 border rounded disabled:opacity-50 hover:bg-gray-100 transition-colors"
                aria-label="Última página"
              >
                »
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Modal de Adicionar Novo */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" role="dialog" aria-modal="true">
          <div className="bg-white rounded-xl shadow-2xl max-w-2xl w-full mx-4 max-h-[90vh] overflow-hidden animate-scale-in">
            <div className="p-4 bg-green-50 border-b flex items-center justify-between">
              <h3 className="font-semibold text-lg text-green-700 flex items-center gap-2">
                <Plus size={20} />
                Adicionar Novo Registro
              </h3>
              <button
                onClick={() => setShowAddModal(false)}
                className="p-1 hover:bg-green-100 rounded"
                aria-label="Fechar modal"
              >
                <X size={20} />
              </button>
            </div>
            <div className="p-6 overflow-y-auto max-h-[60vh]">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {columns.filter(col => col.editable).map(col => (
                  <div key={col.key}>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      {col.label}
                      {col.required && <span className="text-red-500 ml-1">*</span>}
                    </label>
                    {renderEditField(
                      col,
                      newRowData[col.key],
                      (key, value) => setNewRowData(prev => ({ ...prev, [key]: value })),
                      validationErrors[col.key]
                    )}
                    {validationErrors[col.key] && (
                      <span className="text-xs text-red-500">{validationErrors[col.key]}</span>
                    )}
                  </div>
                ))}
              </div>
            </div>
            <div className="px-6 pb-6 flex gap-3 justify-end border-t pt-4">
              <button
                onClick={() => setShowAddModal(false)}
                className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Cancelar
              </button>
              <button
                onClick={handleAddNew}
                className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors flex items-center gap-2"
              >
                <Check size={18} />
                Adicionar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal de Confirmação */}
      <ConfirmModal
        isOpen={confirmModal.isOpen}
        title={confirmModal.title}
        message={confirmModal.message}
        onConfirm={confirmModal.type === 'save' ? confirmSaveEdit : confirmDelete}
        onCancel={() => setConfirmModal({ isOpen: false })}
        confirmText={confirmModal.type === 'save' ? 'Salvar' : 'Excluir'}
        type={confirmModal.type === 'save' ? 'info' : 'danger'}
      />
    </>
  );
};

// ============================================
// TABELA EDITÁVEL DE EQUIPES (NOVA - COM CRUD)
// ============================================
const EditableEquipesTable = ({ data, onUpdate, onDelete, onAdd }) => {
  const { addToast } = useToast();
  const [editingId, setEditingId] = useState(null);
  const [editData, setEditData] = useState({});
  const [searchTerm, setSearchTerm] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [newEquipeData, setNewEquipeData] = useState({});
  const [confirmModal, setConfirmModal] = useState({ isOpen: false });
  const [validationErrors, setValidationErrors] = useState({});

  const columns = [
    { key: 'EQUIPE', label: 'Equipe', editable: true, required: true },
    { key: 'Destinação', label: 'Destinação', editable: true },
    { key: 'SUPERVISÃO', label: 'Supervisão', editable: true },
    { key: 'TIPO / REGIME CONTRATAÇÃO', label: 'Tipo/Regime', editable: true },
    { key: 'TIPO CARRO', label: 'Veículo', editable: true },
    { key: 'LOCALIDADE', label: 'Localidade', editable: true },
    { key: 'DIA CONTRATADO', label: 'Dias Contrat.', editable: true, type: 'number' },
    { key: 'VALOR DIA', label: 'Vlr. Dia', editable: true, type: 'number', format: formatCurrency },
    { key: 'VALOR HORA', label: 'Vlr. Hora', editable: true, type: 'number', format: formatCurrency, required: true },
    { key: 'R$ EQUIPE', label: 'Custo Equipe', editable: true, type: 'number', format: formatCurrency }
  ];

  const validateEquipe = (data) => {
    const errors = {};
    if (!data.EQUIPE || data.EQUIPE.trim() === '') {
      errors.EQUIPE = 'Nome da equipe é obrigatório';
    }
    if (!data['VALOR HORA'] || isNaN(parseFloat(data['VALOR HORA']))) {
      errors['VALOR HORA'] = 'Valor hora é obrigatório e deve ser numérico';
    }
    return errors;
  };

  const filteredData = useMemo(() => {
    if (!searchTerm) return data;
    return data.filter(row =>
      Object.values(row).some(val =>
        String(val).toLowerCase().includes(searchTerm.toLowerCase())
      )
    );
  }, [data, searchTerm]);

  const startEdit = (row) => {
    setEditingId(row._id);
    setEditData({ ...row });
    setValidationErrors({});
  };

  const saveEdit = () => {
    const errors = validateEquipe(editData);
    if (Object.keys(errors).length > 0) {
      setValidationErrors(errors);
      addToast('Corrija os erros de validação', 'error');
      return;
    }

    setConfirmModal({
      isOpen: true,
      type: 'save',
      title: 'Confirmar Alteração',
      message: `Deseja salvar as alterações na equipe "${editData.EQUIPE}"? Os valores de glosa serão recalculados.`
    });
  };

  const confirmSave = () => {
    const processedData = {
      ...editData,
      'VALOR HORA': parseFloat(editData['VALOR HORA']) || 0,
      'VALOR DIA': parseFloat(editData['VALOR DIA']) || 0,
      'R$ EQUIPE': parseFloat(editData['R$ EQUIPE']) || 0,
      'DIA CONTRATADO': parseFloat(editData['DIA CONTRATADO']) || 0
    };
    onUpdate(editingId, processedData);
    setEditingId(null);
    setEditData({});
    setConfirmModal({ isOpen: false });
    addToast('Equipe atualizada com sucesso!', 'success');
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditData({});
    setValidationErrors({});
  };

  const handleDelete = (row) => {
    setConfirmModal({
      isOpen: true,
      type: 'delete',
      data: row,
      title: 'Confirmar Exclusão',
      message: `Deseja excluir a equipe "${row.EQUIPE}"? Isso não afetará os registros de glosa existentes.`
    });
  };

  const confirmDelete = () => {
    onDelete(confirmModal.data._id);
    setConfirmModal({ isOpen: false });
    addToast('Equipe excluída com sucesso!', 'success');
  };

  const handleAddNew = () => {
    const errors = validateEquipe(newEquipeData);
    if (Object.keys(errors).length > 0) {
      setValidationErrors(errors);
      addToast('Preencha os campos obrigatórios', 'error');
      return;
    }

    const processedData = {
      ...newEquipeData,
      'VALOR HORA': parseFloat(newEquipeData['VALOR HORA']) || 0,
      'VALOR DIA': parseFloat(newEquipeData['VALOR DIA']) || 0,
      'R$ EQUIPE': parseFloat(newEquipeData['R$ EQUIPE']) || 0,
      'DIA CONTRATADO': parseFloat(newEquipeData['DIA CONTRATADO']) || 0
    };

    onAdd(processedData);
    setShowAddModal(false);
    setNewEquipeData({});
    setValidationErrors({});
    addToast('Nova equipe adicionada com sucesso!', 'success');
  };

  return (
    <>
      <div className="bg-white rounded-xl shadow-lg overflow-hidden">
        <div className="p-4 border-b flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Settings size={20} className="text-blue-600" />
            <h3 className="text-lg font-semibold">Tabela de Valores Hora-Equipe</h3>
          </div>

          <div className="flex items-center gap-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
              <input
                type="text"
                placeholder="Buscar equipe..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                aria-label="Buscar equipe"
              />
            </div>

            <button
              onClick={() => { setShowAddModal(true); setNewEquipeData({}); setValidationErrors({}); }}
              className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
              aria-label="Adicionar novo registro"
            >
              <Plus size={18} />
              <span className="hidden sm:inline">Novo</span>
            </button>
          </div>
        </div>

        {filteredData.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-3 py-3 text-left font-semibold text-gray-700">Ações</th>
                  {columns.map(col => (
                    <th key={col.key} className="px-3 py-3 text-left font-semibold text-gray-700 whitespace-nowrap">
                      {col.label}
                      {col.required && <span className="text-red-500 ml-1">*</span>}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y">
                {filteredData.map((row) => (
                  <tr key={row._id} className="hover:bg-gray-50">
                    <td className="px-3 py-2">
                      {editingId === row._id ? (
                        <div className="flex gap-1">
                          <button
                            onClick={saveEdit}
                            className="p-1.5 text-green-600 hover:bg-green-100 rounded transition-colors"
                            title="Salvar"
                          >
                            <Save size={16} />
                          </button>
                          <button
                            onClick={cancelEdit}
                            className="p-1.5 text-gray-600 hover:bg-gray-100 rounded transition-colors"
                            title="Cancelar"
                          >
                            <X size={16} />
                          </button>
                        </div>
                      ) : (
                        <div className="flex gap-1">
                          <button
                            onClick={() => startEdit(row)}
                            className="p-1.5 text-blue-600 hover:bg-blue-100 rounded transition-colors"
                            title="Editar"
                          >
                            <Edit3 size={16} />
                          </button>
                          <button
                            onClick={() => handleDelete(row)}
                            className="p-1.5 text-red-600 hover:bg-red-100 rounded transition-colors"
                            title="Excluir"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      )}
                    </td>
                    {columns.map(col => (
                      <td key={col.key} className={`px-3 py-2 whitespace-nowrap ${col.format ? 'font-semibold text-blue-600' : ''}`}>
                        {editingId === row._id && col.editable ? (
                          <div>
                            <input
                              type={col.type || 'text'}
                              value={editData[col.key] || ''}
                              onChange={(e) => setEditData(prev => ({ ...prev, [col.key]: e.target.value }))}
                              className={`w-full px-2 py-1 border rounded text-sm focus:ring-1 focus:ring-blue-500 ${validationErrors[col.key] ? 'border-red-500' : ''}`}
                              step={col.type === 'number' ? '0.01' : undefined}
                            />
                            {validationErrors[col.key] && (
                              <span className="text-xs text-red-500">{validationErrors[col.key]}</span>
                            )}
                          </div>
                        ) : (
                          col.format ? col.format(row[col.key]) : (row[col.key] || '-')
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="text-center py-10 text-gray-500">
            <Settings size={48} className="mx-auto mb-4 opacity-30" />
            <p>Nenhuma equipe encontrada.</p>
            <p className="text-sm">Importe um arquivo Excel com a "Planilha2" ou adicione manualmente.</p>
          </div>
        )}

        <div className="p-3 border-t bg-gray-50 text-sm text-gray-600">
          <strong>Total:</strong> {filteredData.length} equipe(s)
        </div>
      </div>

      {/* Modal de Adicionar Nova Equipe */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-2xl max-w-2xl w-full mx-4 max-h-[90vh] overflow-hidden animate-scale-in">
            <div className="p-4 bg-green-50 border-b flex items-center justify-between">
              <h3 className="font-semibold text-lg text-green-700 flex items-center gap-2">
                <Plus size={20} />
                Adicionar Nova Equipe
              </h3>
              <button onClick={() => setShowAddModal(false)} className="p-1 hover:bg-green-100 rounded">
                <X size={20} />
              </button>
            </div>
            <div className="p-6 overflow-y-auto max-h-[60vh]">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {columns.filter(col => col.editable).map(col => (
                  <div key={col.key}>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      {col.label}
                      {col.required && <span className="text-red-500 ml-1">*</span>}
                    </label>
                    <input
                      type={col.type || 'text'}
                      value={newEquipeData[col.key] || ''}
                      onChange={(e) => setNewEquipeData(prev => ({ ...prev, [col.key]: e.target.value }))}
                      className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 ${validationErrors[col.key] ? 'border-red-500' : ''}`}
                      step={col.type === 'number' ? '0.01' : undefined}
                    />
                    {validationErrors[col.key] && (
                      <span className="text-xs text-red-500">{validationErrors[col.key]}</span>
                    )}
                  </div>
                ))}
              </div>
            </div>
            <div className="px-6 pb-6 flex gap-3 justify-end border-t pt-4">
              <button
                onClick={() => setShowAddModal(false)}
                className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
              >
                Cancelar
              </button>
              <button
                onClick={handleAddNew}
                className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 flex items-center gap-2"
              >
                <Check size={18} />
                Adicionar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal de Confirmação */}
      <ConfirmModal
        isOpen={confirmModal.isOpen}
        title={confirmModal.title}
        message={confirmModal.message}
        onConfirm={confirmModal.type === 'save' ? confirmSave : confirmDelete}
        onCancel={() => setConfirmModal({ isOpen: false })}
        confirmText={confirmModal.type === 'save' ? 'Salvar' : 'Excluir'}
        type={confirmModal.type === 'save' ? 'info' : 'danger'}
      />
    </>
  );
};

// ============================================
// COMPONENTE PRINCIPAL
// ============================================
function GlosaAnalyzerContent() {
  const { addToast } = useToast();
  const [data, setData] = useState([]);
  const [equipesTable, setEquipesTable] = useState([]);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [filters, setFilters] = useState({ dateStart: '', dateEnd: '', equipes: [], responsabilidades: [], meses: [], supervisoes: [], localidades: [] });
  const [recalculatedCount, setRecalculatedCount] = useState(0);

  const valorHoraMap = useMemo(() => {
    const map = {};
    equipesTable.forEach(eq => {
      if (eq.EQUIPE && eq['VALOR HORA']) {
        map[eq.EQUIPE] = parseFloat(eq['VALOR HORA']) || 0;
      }
    });
    return map;
  }, [equipesTable]);

  const supervisaoMap = useMemo(() => {
    const map = {};
    equipesTable.forEach(eq => {
      if (eq.EQUIPE && eq['SUPERVISÃO']) {
        map[eq.EQUIPE] = eq['SUPERVISÃO'];
      }
    });
    return map;
  }, [equipesTable]);

  const localidadeMap = useMemo(() => {
    const map = {};
    equipesTable.forEach(eq => {
      if (eq.EQUIPE && eq['LOCALIDADE']) {
        map[eq.EQUIPE] = eq['LOCALIDADE'];
      }
    });
    return map;
  }, [equipesTable]);

  const handleFileUpload = useCallback((event) => {
    const file = event.target.files[0];
    if (!file) return;

    setLoading(true);
    const reader = new FileReader();

    reader.onload = (e) => {
      try {
        const workbook = XLSX.read(e.target.result, { type: 'array' });

        const tempValorHoraMap = {};
        if (workbook.SheetNames.includes('Planilha2')) {
          const equipesSheet = workbook.Sheets['Planilha2'];
          const equipesData = XLSX.utils.sheet_to_json(equipesSheet, { raw: true });
          setEquipesTable(equipesData.map((row, idx) => ({
            _id: `eq_${idx}`,
            ...row,
            'VALOR HORA': parseFloat(row['VALOR HORA']) || 0,
            'VALOR DIA': parseFloat(row['VALOR DIA']) || 0,
            'R$ EQUIPE': parseFloat(row['R$ EQUIPE']) || 0
          })));
          equipesData.forEach(eq => {
            if (eq.EQUIPE && eq['VALOR HORA']) {
              tempValorHoraMap[eq.EQUIPE] = parseFloat(eq['VALOR HORA']) || 0;
            }
          });
        }

        const dataSheetName = workbook.SheetNames.includes('Dados') ? 'Dados' : workbook.SheetNames[0];
        const worksheet = workbook.Sheets[dataSheetName];
        const jsonData = XLSX.utils.sheet_to_json(worksheet, { raw: false });

        const processedData = jsonData.map((row, index) => {
          const indisponibilidade = parseFloat(row['Indisponibilidade Apurada']) || parseFloat(row.Indisponibilidade) || 0;
          const equipe = row.EQUIPE;
          const valorHora = tempValorHoraMap[equipe] || parseFloat(row['Vlr. Hr.']) || 0;
          const valorGlosaCalculado = indisponibilidade * valorHora;

          return {
            _id: `data_${index}_${Date.now()}`,
            ...row,
            Data: row.Data ? new Date(row.Data) : null,
            Indisponibilidade: parseFloat(row.Indisponibilidade) || 0,
            'Vlr. Glosa': valorGlosaCalculado || parseFloat(row['Vlr. Glosa']) || 0,
            'Vlr. Hr.': valorHora,
            'Indisponibilidade Apurada': indisponibilidade,
            Mês: parseInt(row['Mês']) || 0,
            _valorHoraOrigem: tempValorHoraMap[equipe] ? 'Planilha2' : 'Original'
          };
        });

        setData(processedData);
        addToast(`Arquivo importado: ${processedData.length} registros de glosa`, 'success');
      } catch (error) {
        console.error('Erro ao processar arquivo:', error);
        addToast('Erro ao processar arquivo. Verifique o formato.', 'error');
      } finally {
        setLoading(false);
      }
    };

    reader.readAsArrayBuffer(file);
  }, [addToast]);

  const recalcularGlosas = useCallback(() => {
    if (!equipesTable.length) {
      addToast('Tabela de equipes não carregada.', 'warning');
      return;
    }

    let count = 0;
    setData(prev => prev.map(row => {
      const valorHora = valorHoraMap[row.EQUIPE];
      if (valorHora) {
        const indisponibilidade = row['Indisponibilidade Apurada'] || row.Indisponibilidade || 0;
        const novoValor = indisponibilidade * valorHora;
        if (novoValor !== row['Vlr. Glosa']) count++;
        return { ...row, 'Vlr. Hr.': valorHora, 'Vlr. Glosa': novoValor, _valorHoraOrigem: 'Planilha2' };
      }
      return row;
    }));
    setRecalculatedCount(count);
    addToast(`${count} registro(s) recalculado(s)!`, 'success');
    setTimeout(() => setRecalculatedCount(0), 3000);
  }, [valorHoraMap, equipesTable.length, addToast]);

  const filteredData = useMemo(() => {
    return data.filter(row => {
      // Filtro de equipes (múltiplas)
      if (filters.equipes.length > 0 && !filters.equipes.includes(row.EQUIPE)) return false;

      // Filtro de responsabilidades (múltiplas)
      if (filters.responsabilidades.length > 0 && !filters.responsabilidades.includes(row.Responsabilidade)) return false;

      // Filtro de meses (múltiplos)
      if (filters.meses.length > 0 && !filters.meses.includes(row.Mês)) return false;

      // Filtro de supervisões (múltiplas) - via lookup na tabela de equipes
      if (filters.supervisoes.length > 0) {
        const supervisao = supervisaoMap[row.EQUIPE];
        if (!supervisao || !filters.supervisoes.includes(supervisao)) return false;
      }

      // Filtro de localidades (múltiplas) - via lookup na tabela de equipes
      if (filters.localidades.length > 0) {
        const localidade = localidadeMap[row.EQUIPE];
        if (!localidade || !filters.localidades.includes(localidade)) return false;
      }

      // Filtros de data (intervalo)
      if (filters.dateStart && row.Data && row.Data < new Date(filters.dateStart)) return false;
      if (filters.dateEnd && row.Data && row.Data > new Date(filters.dateEnd)) return false;

      return true;
    });
  }, [data, filters, supervisaoMap, localidadeMap]);

  const filterOptions = useMemo(() => ({
    equipes: [...new Set(data.map(d => d.EQUIPE).filter(Boolean))].sort(),
    responsabilidades: [...new Set(data.map(d => d.Responsabilidade).filter(Boolean))].sort(),
    meses: [...new Set(data.map(d => d.Mês).filter(Boolean))].sort((a, b) => a - b),
    supervisoes: [...new Set(equipesTable.map(eq => eq['SUPERVISÃO']).filter(Boolean))].sort(),
    localidades: [...new Set(equipesTable.map(eq => eq['LOCALIDADE']).filter(Boolean))].sort()
  }), [data, equipesTable]);

  const kpis = useMemo(() => {
    if (!filteredData.length) return null;
    const totalGlosas = filteredData.length;
    const valorTotal = filteredData.reduce((sum, d) => sum + (d['Vlr. Glosa'] || 0), 0);
    const horasTotal = filteredData.reduce((sum, d) => sum + (d['Indisponibilidade Apurada'] || 0), 0);
    const equipesAfetadas = new Set(filteredData.map(d => d.EQUIPE)).size;
    const mediaValorGlosa = valorTotal / totalGlosas;
    const mediaHorasPerdidas = horasTotal / totalGlosas;

    const mesesUnicos = [...new Set(filteredData.map(d => d.Mês))].sort((a, b) => a - b);
    let tendenciaValor = null;
    if (mesesUnicos.length >= 2) {
      const mesAtual = mesesUnicos[mesesUnicos.length - 1];
      const mesAnterior = mesesUnicos[mesesUnicos.length - 2];
      const valorMesAtual = filteredData.filter(d => d.Mês === mesAtual).reduce((s, d) => s + (d['Vlr. Glosa'] || 0), 0);
      const valorMesAnterior = filteredData.filter(d => d.Mês === mesAnterior).reduce((s, d) => s + (d['Vlr. Glosa'] || 0), 0);
      if (valorMesAnterior > 0) tendenciaValor = ((valorMesAtual - valorMesAnterior) / valorMesAnterior) * 100;
    }
    return { totalGlosas, valorTotal, horasTotal, equipesAfetadas, mediaValorGlosa, mediaHorasPerdidas, tendenciaValor };
  }, [filteredData]);

  const analysisByEquipe = useMemo(() => {
    const grouped = {};
    filteredData.forEach(row => {
      const equipe = row.EQUIPE || 'N/A';
      if (!grouped[equipe]) grouped[equipe] = { equipe, qtd: 0, valor: 0, horas: 0, valorHora: valorHoraMap[equipe] || 0 };
      grouped[equipe].qtd++;
      grouped[equipe].valor += row['Vlr. Glosa'] || 0;
      grouped[equipe].horas += row['Indisponibilidade Apurada'] || 0;
    });
    return Object.values(grouped)
      .map(e => ({ ...e, mediaValor: e.valor / e.qtd, mediaHoras: e.horas / e.qtd, percentualTotal: kpis ? (e.valor / kpis.valorTotal) * 100 : 0 }))
      .sort((a, b) => b.valor - a.valor);
  }, [filteredData, kpis, valorHoraMap]);

  const analysisByCausaRaiz = useMemo(() => {
    const grouped = {};
    filteredData.forEach(row => {
      const causa = row.Responsabilidade || 'Não Identificada';
      if (!grouped[causa]) grouped[causa] = { causa, qtd: 0, valor: 0, horas: 0 };
      grouped[causa].qtd++;
      grouped[causa].valor += row['Vlr. Glosa'] || 0;
      grouped[causa].horas += row['Indisponibilidade Apurada'] || 0;
    });
    const result = Object.values(grouped).sort((a, b) => b.valor - a.valor);
    let acumulado = 0;
    const total = result.reduce((s, r) => s + r.valor, 0);
    return result.map(r => {
      acumulado += r.valor;
      return { ...r, percentual: total > 0 ? (r.valor / total) * 100 : 0, percentualAcumulado: total > 0 ? (acumulado / total) * 100 : 0 };
    });
  }, [filteredData]);

  const analysisBySupervisao = useMemo(() => {
    const grouped = {};
    filteredData.forEach(row => {
      const supervisao = supervisaoMap[row.EQUIPE] || 'Não Informada';
      if (!grouped[supervisao]) grouped[supervisao] = { supervisao, qtd: 0, valor: 0, horas: 0, equipes: new Set() };
      grouped[supervisao].qtd++;
      grouped[supervisao].valor += row['Vlr. Glosa'] || 0;
      grouped[supervisao].horas += row['Indisponibilidade Apurada'] || 0;
      grouped[supervisao].equipes.add(row.EQUIPE);
    });
    return Object.values(grouped)
      .map(s => ({
        ...s,
        qtdEquipes: s.equipes.size,
        equipes: Array.from(s.equipes),
        mediaValor: s.valor / s.qtd,
        mediaHoras: s.horas / s.qtd,
        percentualTotal: kpis ? (s.valor / kpis.valorTotal) * 100 : 0
      }))
      .sort((a, b) => b.valor - a.valor);
  }, [filteredData, supervisaoMap, kpis]);

  const analysisByLocalidade = useMemo(() => {
    const grouped = {};
    filteredData.forEach(row => {
      const localidade = localidadeMap[row.EQUIPE] || 'Não Informada';
      if (!grouped[localidade]) grouped[localidade] = { localidade, qtd: 0, valor: 0, horas: 0, equipes: new Set() };
      grouped[localidade].qtd++;
      grouped[localidade].valor += row['Vlr. Glosa'] || 0;
      grouped[localidade].horas += row['Indisponibilidade Apurada'] || 0;
      grouped[localidade].equipes.add(row.EQUIPE);
    });
    return Object.values(grouped)
      .map(l => ({
        ...l,
        qtdEquipes: l.equipes.size,
        equipes: Array.from(l.equipes),
        mediaValor: l.valor / l.qtd,
        mediaHoras: l.horas / l.qtd,
        percentualTotal: kpis ? (l.valor / kpis.valorTotal) * 100 : 0
      }))
      .sort((a, b) => b.valor - a.valor);
  }, [filteredData, localidadeMap, kpis]);

  const evolucaoMensal = useMemo(() => {
    const grouped = {};
    filteredData.forEach(row => {
      const mes = row.Mês || 0;
      if (!grouped[mes]) grouped[mes] = { mes, qtd: 0, valor: 0, horas: 0 };
      grouped[mes].qtd++;
      grouped[mes].valor += row['Vlr. Glosa'] || 0;
      grouped[mes].horas += row['Indisponibilidade Apurada'] || 0;
    });
    const mesesNome = ['', 'Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
    return Object.values(grouped).sort((a, b) => a.mes - b.mes).map(m => ({ ...m, mesNome: mesesNome[m.mes] || `Mês ${m.mes}` }));
  }, [filteredData]);

  const rankingEquipes = useMemo(() => analysisByEquipe.slice(0, 10).map((eq, idx) => ({ ...eq, rank: idx + 1 })), [analysisByEquipe]);

  const performanceIndicators = useMemo(() => {
    if (!filteredData.length || !kpis) return null;
    const equipesRecorrentes = analysisByEquipe.filter(e => e.qtd > 5).length;
    const taxaRecorrencia = (equipesRecorrentes / analysisByEquipe.length) * 100;
    const top5Valor = analysisByEquipe.slice(0, 5).reduce((s, e) => s + e.valor, 0);
    const concentracaoTop5 = kpis.valorTotal > 0 ? (top5Valor / kpis.valorTotal) * 100 : 0;
    const causaPrincipal = analysisByCausaRaiz[0] || { causa: 'N/A', percentual: 0 };
    const equipeCritica = analysisByEquipe[0] || { equipe: 'N/A', valor: 0 };
    return { taxaRecorrencia, concentracaoTop5, causaPrincipal, equipeCritica, equipesRecorrentes, totalEquipes: analysisByEquipe.length };
  }, [filteredData, kpis, analysisByEquipe, analysisByCausaRaiz]);

  // CRUD para Dados
  const handleDataUpdate = useCallback((id, newData) => {
    setData(prev => prev.map(row => {
      if (row._id === id) {
        const indisponibilidade = parseFloat(newData['Indisponibilidade Apurada']) || 0;
        const valorHora = valorHoraMap[newData.EQUIPE] || parseFloat(newData['Vlr. Hr.']) || 0;
        return { ...row, ...newData, 'Vlr. Hr.': valorHora, 'Vlr. Glosa': indisponibilidade * valorHora };
      }
      return row;
    }));
  }, [valorHoraMap]);

  const handleDataDelete = useCallback((ids) => {
    setData(prev => prev.filter(row => !ids.includes(row._id)));
  }, []);

  const handleDataAdd = useCallback((newData) => {
    const indisponibilidade = parseFloat(newData['Indisponibilidade Apurada']) || 0;
    const valorHora = valorHoraMap[newData.EQUIPE] || 0;
    const newRow = {
      _id: generateId(),
      ...newData,
      'Vlr. Hr.': valorHora,
      'Vlr. Glosa': indisponibilidade * valorHora,
      'Indisponibilidade Apurada': indisponibilidade,
      Mês: parseInt(newData.Mês) || new Date().getMonth() + 1
    };
    setData(prev => [newRow, ...prev]);
  }, [valorHoraMap]);

  // CRUD para Equipes
  const handleEquipeUpdate = useCallback((id, newData) => {
    setEquipesTable(prev => prev.map(row => row._id === id ? { ...row, ...newData } : row));
    // Recalcular glosas automaticamente após atualizar equipe
    setTimeout(() => {
      setData(prevData => prevData.map(row => {
        if (row.EQUIPE === newData.EQUIPE) {
          const indisponibilidade = row['Indisponibilidade Apurada'] || row.Indisponibilidade || 0;
          const novoValorHora = parseFloat(newData['VALOR HORA']) || 0;
          return { ...row, 'Vlr. Hr.': novoValorHora, 'Vlr. Glosa': indisponibilidade * novoValorHora };
        }
        return row;
      }));
    }, 100);
  }, []);

  const handleEquipeDelete = useCallback((id) => {
    setEquipesTable(prev => prev.filter(row => row._id !== id));
  }, []);

  const handleEquipeAdd = useCallback((newData) => {
    const newEquipe = {
      _id: generateId(),
      ...newData
    };
    setEquipesTable(prev => [newEquipe, ...prev]);
  }, []);

  const handleExport = useCallback(() => {
    const wb = XLSX.utils.book_new();
    const exportData = filteredData.map(({ _id, _valorHoraOrigem, ...rest }) => rest);
    const ws = XLSX.utils.json_to_sheet(exportData);
    XLSX.utils.book_append_sheet(wb, ws, 'Dados');
    if (equipesTable.length) {
      const equipesExport = equipesTable.map(({ _id, ...rest }) => rest);
      const ws2 = XLSX.utils.json_to_sheet(equipesExport);
      XLSX.utils.book_append_sheet(wb, ws2, 'Equipes');
    }
    XLSX.writeFile(wb, `glosas_analise_${new Date().toISOString().split('T')[0]}.xlsx`);
    addToast('Arquivo exportado com sucesso!', 'success');
  }, [filteredData, equipesTable, addToast]);

  const tableColumns = [
    { key: 'Data', label: 'Data', format: (v) => v ? new Date(v).toLocaleDateString('pt-BR') : '-' },
    { key: 'EQUIPE', label: 'Equipe', editable: true, required: true },
    { key: 'Status', label: 'Status', editable: true },
    { key: 'Desvio', label: 'Desvio', editable: true },
    { key: 'Indisponibilidade Apurada', label: 'Horas', format: (v) => formatNumber(v, 2), editable: true, type: 'number', min: 0, required: true },
    { key: 'Vlr. Hr.', label: 'Vlr. Hora', format: formatCurrency, className: 'text-blue-600' },
    { key: 'Vlr. Glosa', label: 'Valor Glosa', format: formatCurrency, className: 'font-semibold text-red-600' },
    { key: 'Responsabilidade', label: 'Causa Raiz', editable: true },
    { key: 'Parecer Final EDP', label: 'Parecer', editable: true },
    { key: 'Mês', label: 'Mês', editable: true, type: 'number', min: 1 }
  ];

  const renderContent = () => {
    if (loading) {
      return <TableSkeleton rows={8} cols={6} />;
    }

    if (!data.length) {
      return (
        <div className="flex flex-col items-center justify-center py-20 bg-white rounded-xl shadow-lg">
          <FileSpreadsheet size={64} className="text-gray-300 mb-4" aria-hidden="true" />
          <h3 className="text-xl font-semibold text-gray-600 mb-2">Nenhum dado carregado</h3>
          <p className="text-gray-400 mb-2">Importe um arquivo Excel para começar a análise</p>
          <p className="text-sm text-gray-400 mb-6">O arquivo deve conter "Dados" e "Planilha2" (valores hora-equipe)</p>
          <label className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg cursor-pointer hover:bg-blue-700 transition-colors">
            <Upload size={20} aria-hidden="true" />
            <span>Selecionar Arquivo</span>
            <input type="file" accept=".xlsx,.xls" onChange={handleFileUpload} className="hidden" />
          </label>
        </div>
      );
    }

    switch (activeTab) {
      case 'dashboard':
        return (
          <div className="space-y-6">
            {equipesTable.length > 0 && (
              <div className="bg-green-50 border border-green-200 rounded-lg p-3 flex items-center justify-between">
                <div className="flex items-center gap-2 text-green-700">
                  <CheckCircle size={18} aria-hidden="true" />
                  <span className="text-sm">
                    <strong>Tabela carregada:</strong> {equipesTable.length} equipes. Fórmula: <code className="bg-green-100 px-1 rounded">Vlr. Glosa = Horas × Vlr. Hora</code>
                  </span>
                </div>
                <button onClick={recalcularGlosas} className="flex items-center gap-1 px-3 py-1 bg-green-600 text-white rounded hover:bg-green-700 text-sm transition-colors">
                  <RefreshCw size={14} aria-hidden="true" />
                  Recalcular
                </button>
              </div>
            )}

            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
              <KPICard title="Total de Glosas" value={kpis?.totalGlosas || 0} subtitle="ocorrências" icon={AlertTriangle} color="red" />
              <KPICard title="Valor Total" value={formatCurrency(kpis?.valorTotal || 0)} subtitle="em glosas" icon={DollarSign} color="red" trend={kpis?.tendenciaValor > 0 ? 'up' : 'down'} trendValue={kpis?.tendenciaValor ? `${formatNumber(Math.abs(kpis.tendenciaValor))}% vs mês ant.` : null} />
              <KPICard title="Horas Perdidas" value={formatNumber(kpis?.horasTotal || 0, 1)} subtitle="horas totais" icon={Clock} color="yellow" />
              <KPICard title="Equipes Afetadas" value={kpis?.equipesAfetadas || 0} subtitle="equipes" icon={Users} color="blue" />
              <KPICard title="Média por Glosa" value={formatCurrency(kpis?.mediaValorGlosa || 0)} subtitle="valor médio" icon={Target} color="purple" />
              <KPICard title="Média Horas/Glosa" value={formatNumber(kpis?.mediaHorasPerdidas || 0, 1)} subtitle="horas médias" icon={Activity} color="green" />
            </div>

            {performanceIndicators && (
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="bg-gradient-to-br from-red-500 to-red-600 text-white p-4 rounded-xl">
                  <div className="text-sm opacity-80">Equipe Mais Crítica</div>
                  <div className="text-lg font-bold truncate">{performanceIndicators.equipeCritica.equipe}</div>
                  <div className="text-sm">{formatCurrency(performanceIndicators.equipeCritica.valor)}</div>
                </div>
                <div className="bg-gradient-to-br from-orange-500 to-orange-600 text-white p-4 rounded-xl">
                  <div className="text-sm opacity-80">Causa Raiz Principal</div>
                  <div className="text-lg font-bold truncate">{performanceIndicators.causaPrincipal.causa}</div>
                  <div className="text-sm">{formatPercent(performanceIndicators.causaPrincipal.percentual)} do total</div>
                </div>
                <div className="bg-gradient-to-br from-purple-500 to-purple-600 text-white p-4 rounded-xl">
                  <div className="text-sm opacity-80">Concentração Top 5</div>
                  <div className="text-lg font-bold">{formatPercent(performanceIndicators.concentracaoTop5)}</div>
                  <div className="text-sm">do valor em 5 equipes</div>
                </div>
                <div className="bg-gradient-to-br from-blue-500 to-blue-600 text-white p-4 rounded-xl">
                  <div className="text-sm opacity-80">Taxa Recorrência</div>
                  <div className="text-lg font-bold">{formatPercent(performanceIndicators.taxaRecorrencia)}</div>
                  <div className="text-sm">{performanceIndicators.equipesRecorrentes} de {performanceIndicators.totalEquipes} equipes</div>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white p-6 rounded-xl shadow-lg">
                <h3 className="text-lg font-semibold mb-4 flex items-center gap-2"><TrendingUp size={20} className="text-blue-600" aria-hidden="true" />Evolução Mensal</h3>
                <ResponsiveContainer width="100%" height={280}>
                  <ComposedChart data={evolucaoMensal}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                    <XAxis dataKey="mesNome" tick={{ fontSize: 12 }} />
                    <YAxis yAxisId="left" tickFormatter={(v) => `R$${(v / 1000).toFixed(0)}k`} tick={{ fontSize: 11 }} />
                    <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 11 }} />
                    <Tooltip formatter={(value, name) => [name === 'valor' ? formatCurrency(value) : value, name === 'valor' ? 'Valor' : 'Quantidade']} />
                    <Legend />
                    <Bar yAxisId="left" dataKey="valor" name="Valor (R$)" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                    <Line yAxisId="right" type="monotone" dataKey="qtd" name="Quantidade" stroke="#ef4444" strokeWidth={2} dot={{ fill: '#ef4444' }} />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>

              <div className="bg-white p-6 rounded-xl shadow-lg">
                <h3 className="text-lg font-semibold mb-4 flex items-center gap-2"><Award size={20} className="text-yellow-600" aria-hidden="true" />Top 10 Equipes</h3>
                <ResponsiveContainer width="100%" height={280}>
                  <BarChart data={rankingEquipes} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                    <XAxis type="number" tickFormatter={(v) => `R$${(v / 1000).toFixed(0)}k`} tick={{ fontSize: 11 }} />
                    <YAxis type="category" dataKey="equipe" width={80} tick={{ fontSize: 10 }} />
                    <Tooltip formatter={(v) => formatCurrency(v)} />
                    <Bar dataKey="valor" fill="#ef4444" radius={[0, 4, 4, 0]}>
                      {rankingEquipes.map((entry, index) => (<Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="bg-white p-6 rounded-xl shadow-lg">
                <h3 className="text-lg font-semibold mb-4 flex items-center gap-2"><Circle size={20} className="text-purple-600" aria-hidden="true" />Distribuição por Causa Raiz</h3>
                <ResponsiveContainer width="100%" height={280}>
                  <PieChart>
                    <Pie data={analysisByCausaRaiz.slice(0, 6)} cx="50%" cy="50%" innerRadius={60} outerRadius={100} dataKey="valor" nameKey="causa" label={({ causa, percentual }) => `${causa.substring(0, 10)}.. ${formatPercent(percentual)}`} labelLine={{ stroke: '#94a3b8', strokeWidth: 1 }}>
                      {analysisByCausaRaiz.slice(0, 6).map((entry, index) => (<Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />))}
                    </Pie>
                    <Tooltip formatter={(v) => formatCurrency(v)} />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div className="bg-white p-6 rounded-xl shadow-lg">
                <h3 className="text-lg font-semibold mb-4 flex items-center gap-2"><BarChart3 size={20} className="text-green-600" aria-hidden="true" />Pareto - Causas</h3>
                <ResponsiveContainer width="100%" height={280}>
                  <ComposedChart data={analysisByCausaRaiz.slice(0, 8)}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                    <XAxis dataKey="causa" tick={{ fontSize: 9 }} angle={-20} textAnchor="end" height={60} />
                    <YAxis yAxisId="left" tickFormatter={(v) => `R$${(v / 1000).toFixed(0)}k`} tick={{ fontSize: 11 }} />
                    <YAxis yAxisId="right" orientation="right" domain={[0, 100]} tickFormatter={(v) => `${v}%`} tick={{ fontSize: 11 }} />
                    <Tooltip formatter={(v, n) => n === 'percentualAcumulado' ? `${formatNumber(v)}%` : formatCurrency(v)} />
                    <Bar yAxisId="left" dataKey="valor" name="Valor" fill="#22c55e" radius={[4, 4, 0, 0]} />
                    <Line yAxisId="right" type="monotone" dataKey="percentualAcumulado" name="% Acumulado" stroke="#f59e0b" strokeWidth={2} dot={{ fill: '#f59e0b' }} />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        );

      case 'equipes':
        return (
          <div className="bg-white p-6 rounded-xl shadow-lg">
            <h3 className="text-lg font-semibold mb-4">Análise por Equipe</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left font-semibold">Rank</th>
                    <th className="px-4 py-3 text-left font-semibold">Equipe</th>
                    <th className="px-4 py-3 text-right font-semibold">Vlr. Hora</th>
                    <th className="px-4 py-3 text-right font-semibold">Ocorrências</th>
                    <th className="px-4 py-3 text-right font-semibold">Valor Total</th>
                    <th className="px-4 py-3 text-right font-semibold">Média/Glosa</th>
                    <th className="px-4 py-3 text-right font-semibold">Horas</th>
                    <th className="px-4 py-3 text-right font-semibold">% Total</th>
                    <th className="px-4 py-3 text-center font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {analysisByEquipe.map((eq, idx) => (
                    <tr key={eq.equipe} className="hover:bg-gray-50">
                      <td className="px-4 py-3"><span className={`inline-flex items-center justify-center w-6 h-6 rounded-full text-xs font-bold ${idx < 3 ? 'bg-red-100 text-red-600' : 'bg-gray-100 text-gray-600'}`}>{idx + 1}</span></td>
                      <td className="px-4 py-3 font-medium">{eq.equipe}</td>
                      <td className="px-4 py-3 text-right text-blue-600">{formatCurrency(eq.valorHora)}</td>
                      <td className="px-4 py-3 text-right">{eq.qtd}</td>
                      <td className="px-4 py-3 text-right font-semibold text-red-600">{formatCurrency(eq.valor)}</td>
                      <td className="px-4 py-3 text-right">{formatCurrency(eq.mediaValor)}</td>
                      <td className="px-4 py-3 text-right">{formatNumber(eq.horas, 1)}h</td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <div className="w-16 bg-gray-200 rounded-full h-2"><div className="bg-blue-600 h-2 rounded-full" style={{ width: `${Math.min(eq.percentualTotal, 100)}%` }} /></div>
                          <span className="text-xs">{formatPercent(eq.percentualTotal)}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-center">
                        {eq.qtd > 10 ? <span className="px-2 py-1 bg-red-100 text-red-600 text-xs rounded-full">Crítico</span> : eq.qtd > 5 ? <span className="px-2 py-1 bg-yellow-100 text-yellow-600 text-xs rounded-full">Atenção</span> : <span className="px-2 py-1 bg-green-100 text-green-600 text-xs rounded-full">Normal</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        );

      case 'supervisao':
        return (
          <div className="bg-white p-6 rounded-xl shadow-lg">
            <h3 className="text-lg font-semibold mb-4">Análise por Supervisão</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left font-semibold">Rank</th>
                    <th className="px-4 py-3 text-left font-semibold">Supervisão</th>
                    <th className="px-4 py-3 text-right font-semibold">Equipes</th>
                    <th className="px-4 py-3 text-right font-semibold">Ocorrências</th>
                    <th className="px-4 py-3 text-right font-semibold">Valor Total</th>
                    <th className="px-4 py-3 text-right font-semibold">Média/Glosa</th>
                    <th className="px-4 py-3 text-right font-semibold">Horas</th>
                    <th className="px-4 py-3 text-right font-semibold">% Total</th>
                    <th className="px-4 py-3 text-center font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {analysisBySupervisao.map((sup, idx) => (
                    <tr key={sup.supervisao} className="hover:bg-gray-50">
                      <td className="px-4 py-3"><span className={`inline-flex items-center justify-center w-6 h-6 rounded-full text-xs font-bold ${idx < 3 ? 'bg-red-100 text-red-600' : 'bg-gray-100 text-gray-600'}`}>{idx + 1}</span></td>
                      <td className="px-4 py-3 font-medium">{sup.supervisao}</td>
                      <td className="px-4 py-3 text-right">
                        <span className="inline-flex items-center gap-1 px-2 py-1 bg-blue-50 text-blue-700 rounded-full text-xs font-medium" title={sup.equipes.join(', ')}>
                          <Users size={12} />
                          {sup.qtdEquipes}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">{sup.qtd}</td>
                      <td className="px-4 py-3 text-right font-semibold text-red-600">{formatCurrency(sup.valor)}</td>
                      <td className="px-4 py-3 text-right">{formatCurrency(sup.mediaValor)}</td>
                      <td className="px-4 py-3 text-right">{formatNumber(sup.horas, 1)}h</td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <div className="w-16 bg-gray-200 rounded-full h-2"><div className="bg-blue-600 h-2 rounded-full" style={{ width: `${Math.min(sup.percentualTotal, 100)}%` }} /></div>
                          <span className="text-xs">{formatPercent(sup.percentualTotal)}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-center">
                        {sup.qtd > 20 ? <span className="px-2 py-1 bg-red-100 text-red-600 text-xs rounded-full">Crítico</span> : sup.qtd > 10 ? <span className="px-2 py-1 bg-yellow-100 text-yellow-600 text-xs rounded-full">Atenção</span> : <span className="px-2 py-1 bg-green-100 text-green-600 text-xs rounded-full">Normal</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        );

      case 'localidade':
        return (
          <div className="bg-white p-6 rounded-xl shadow-lg">
            <h3 className="text-lg font-semibold mb-4">Análise por Localidade</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left font-semibold">Rank</th>
                    <th className="px-4 py-3 text-left font-semibold">Localidade</th>
                    <th className="px-4 py-3 text-right font-semibold">Equipes</th>
                    <th className="px-4 py-3 text-right font-semibold">Ocorrências</th>
                    <th className="px-4 py-3 text-right font-semibold">Valor Total</th>
                    <th className="px-4 py-3 text-right font-semibold">Média/Glosa</th>
                    <th className="px-4 py-3 text-right font-semibold">Horas</th>
                    <th className="px-4 py-3 text-right font-semibold">% Total</th>
                    <th className="px-4 py-3 text-center font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {analysisByLocalidade.map((loc, idx) => (
                    <tr key={loc.localidade} className="hover:bg-gray-50">
                      <td className="px-4 py-3"><span className={`inline-flex items-center justify-center w-6 h-6 rounded-full text-xs font-bold ${idx < 3 ? 'bg-red-100 text-red-600' : 'bg-gray-100 text-gray-600'}`}>{idx + 1}</span></td>
                      <td className="px-4 py-3 font-medium">
                        <div className="flex items-center gap-2">
                          <MapPin size={14} className="text-gray-400" />
                          {loc.localidade}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <span className="inline-flex items-center gap-1 px-2 py-1 bg-blue-50 text-blue-700 rounded-full text-xs font-medium" title={loc.equipes.join(', ')}>
                          <Users size={12} />
                          {loc.qtdEquipes}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">{loc.qtd}</td>
                      <td className="px-4 py-3 text-right font-semibold text-red-600">{formatCurrency(loc.valor)}</td>
                      <td className="px-4 py-3 text-right">{formatCurrency(loc.mediaValor)}</td>
                      <td className="px-4 py-3 text-right">{formatNumber(loc.horas, 1)}h</td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <div className="w-16 bg-gray-200 rounded-full h-2"><div className="bg-blue-600 h-2 rounded-full" style={{ width: `${Math.min(loc.percentualTotal, 100)}%` }} /></div>
                          <span className="text-xs">{formatPercent(loc.percentualTotal)}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-center">
                        {loc.qtd > 20 ? <span className="px-2 py-1 bg-red-100 text-red-600 text-xs rounded-full">Crítico</span> : loc.qtd > 10 ? <span className="px-2 py-1 bg-yellow-100 text-yellow-600 text-xs rounded-full">Atenção</span> : <span className="px-2 py-1 bg-green-100 text-green-600 text-xs rounded-full">Normal</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        );

      case 'causas':
        return (
          <div className="bg-white p-6 rounded-xl shadow-lg">
            <h3 className="text-lg font-semibold mb-4">Análise por Causa Raiz</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left font-semibold">Causa Raiz</th>
                    <th className="px-4 py-3 text-right font-semibold">Ocorrências</th>
                    <th className="px-4 py-3 text-right font-semibold">Valor Total</th>
                    <th className="px-4 py-3 text-right font-semibold">Horas</th>
                    <th className="px-4 py-3 text-right font-semibold">% Individual</th>
                    <th className="px-4 py-3 text-right font-semibold">% Acumulado</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {analysisByCausaRaiz.map((causa) => (
                    <tr key={causa.causa} className={`hover:bg-gray-50 ${causa.percentualAcumulado <= 80 ? 'bg-red-50' : ''}`}>
                      <td className="px-4 py-3 font-medium">{causa.causa}</td>
                      <td className="px-4 py-3 text-right">{causa.qtd}</td>
                      <td className="px-4 py-3 text-right font-semibold text-red-600">{formatCurrency(causa.valor)}</td>
                      <td className="px-4 py-3 text-right">{formatNumber(causa.horas, 1)}h</td>
                      <td className="px-4 py-3 text-right">{formatPercent(causa.percentual)}</td>
                      <td className="px-4 py-3 text-right"><span className={`font-semibold ${causa.percentualAcumulado <= 80 ? 'text-red-600' : 'text-gray-600'}`}>{formatPercent(causa.percentualAcumulado)}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="mt-4 p-3 bg-yellow-50 border border-yellow-200 rounded-lg text-sm"><strong>Regra 80/20:</strong> Linhas destacadas somam até 80% do valor total.</div>
          </div>
        );

      case 'tabela-equipes':
        return (
          <EditableEquipesTable
            data={equipesTable}
            onUpdate={handleEquipeUpdate}
            onDelete={handleEquipeDelete}
            onAdd={handleEquipeAdd}
          />
        );

      case 'dados':
        return (
          <EditableDataTable
            data={filteredData}
            onUpdate={handleDataUpdate}
            onDelete={handleDataDelete}
            onAdd={handleDataAdd}
            columns={tableColumns}
            equipesOptions={filterOptions.equipes}
          />
        );

      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-gray-100">
      <header className="bg-gradient-to-r from-blue-700 to-blue-900 text-white shadow-lg">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-white/20 rounded-lg"><BarChart3 size={28} aria-hidden="true" /></div>
              <div>
                <h1 className="text-xl font-bold">Análise de Glosas</h1>
                <p className="text-blue-200 text-sm">Hub de Serviços - Energinova</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <label className="flex items-center gap-2 px-4 py-2 bg-white/20 rounded-lg cursor-pointer hover:bg-white/30 transition-colors">
                <Upload size={18} aria-hidden="true" /><span className="text-sm">Importar</span>
                <input type="file" accept=".xlsx,.xls" onChange={handleFileUpload} className="hidden" aria-label="Importar arquivo Excel" />
              </label>
              {data.length > 0 && (
                <button onClick={handleExport} className="flex items-center gap-2 px-4 py-2 bg-green-600 rounded-lg hover:bg-green-700 transition-colors">
                  <Download size={18} aria-hidden="true" /><span className="text-sm">Exportar</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-6">
        {data.length > 0 && (
          <div className="bg-white rounded-xl shadow-lg p-4 mb-6">
            <div className="flex items-center gap-2 mb-3"><Filter size={18} className="text-gray-500" aria-hidden="true" /><span className="font-semibold text-gray-700">Filtros</span></div>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7 gap-4">
              <div>
                <label htmlFor="filter-date-start" className="block text-xs text-gray-500 mb-1">Data Início</label>
                <input id="filter-date-start" type="date" value={filters.dateStart} onChange={(e) => setFilters(f => ({ ...f, dateStart: e.target.value }))} className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-blue-500" />
              </div>
              <div>
                <label htmlFor="filter-date-end" className="block text-xs text-gray-500 mb-1">Data Fim</label>
                <input id="filter-date-end" type="date" value={filters.dateEnd} onChange={(e) => setFilters(f => ({ ...f, dateEnd: e.target.value }))} className="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-blue-500" />
              </div>
              <MultiSelect
                label="Equipes"
                options={filterOptions.equipes}
                selectedValues={filters.equipes}
                onChange={(values) => setFilters(f => ({ ...f, equipes: values }))}
                placeholder="Todas"
              />
              <MultiSelect
                label="Supervisão"
                options={filterOptions.supervisoes}
                selectedValues={filters.supervisoes}
                onChange={(values) => setFilters(f => ({ ...f, supervisoes: values }))}
                placeholder="Todas"
              />
              <MultiSelect
                label="Localidade"
                options={filterOptions.localidades}
                selectedValues={filters.localidades}
                onChange={(values) => setFilters(f => ({ ...f, localidades: values }))}
                placeholder="Todas"
              />
              <MultiSelect
                label="Causas Raiz"
                options={filterOptions.responsabilidades}
                selectedValues={filters.responsabilidades}
                onChange={(values) => setFilters(f => ({ ...f, responsabilidades: values }))}
                placeholder="Todas"
              />
              <MultiSelect
                label="Meses"
                options={filterOptions.meses}
                selectedValues={filters.meses}
                onChange={(values) => setFilters(f => ({ ...f, meses: values }))}
                placeholder="Todos"
                formatOption={(mes) => `Mês ${mes}`}
              />
            </div>
            {(filters.dateStart || filters.dateEnd || filters.equipes.length > 0 || filters.supervisoes.length > 0 || filters.localidades.length > 0 || filters.responsabilidades.length > 0 || filters.meses.length > 0) && (
              <button onClick={() => setFilters({ dateStart: '', dateEnd: '', equipes: [], supervisoes: [], localidades: [], responsabilidades: [], meses: [] })} className="mt-3 text-sm text-blue-600 hover:underline">Limpar filtros</button>
            )}
          </div>
        )}

        {data.length > 0 && (
          <nav className="flex gap-2 mb-6 overflow-x-auto pb-2" aria-label="Navegação por abas">
            {[
              { id: 'dashboard', label: 'Dashboard', icon: BarChart3 },
              { id: 'equipes', label: 'Por Equipe', icon: Users },
              { id: 'supervisao', label: 'Por Supervisão', icon: Activity },
              { id: 'localidade', label: 'Por Localidade', icon: MapPin },
              { id: 'causas', label: 'Causas Raiz', icon: Target },
              { id: 'tabela-equipes', label: 'Vlr. Hora-Equipe', icon: Settings },
              { id: 'dados', label: 'Dados', icon: FileSpreadsheet }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors whitespace-nowrap ${activeTab === tab.id ? 'bg-blue-600 text-white' : 'bg-white text-gray-600 hover:bg-gray-100'}`}
                aria-current={activeTab === tab.id ? 'page' : undefined}
              >
                <tab.icon size={18} aria-hidden="true" />{tab.label}
              </button>
            ))}
          </nav>
        )}

        {renderContent()}
      </main>
    </div>
  );
}

// Componente wrapper com Provider de Toast
export default function GlosaAnalyzer() {
  return (
    <ToastProvider>
      <GlosaAnalyzerContent />
    </ToastProvider>
  );
}
