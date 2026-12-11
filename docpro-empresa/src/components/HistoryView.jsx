import React, { useMemo, useState } from 'react';
import {
  Copy,
  Edit3,
  Eye,
  FileText,
  FolderOpen,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import {
  DOCUMENT_TYPES,
  calculateDocumentTotals,
  formatCurrency,
  formatDateBR,
} from '../utils/formatters.js';

export default function HistoryView({
  documents,
  onEdit,
  onPreview,
  onDuplicate,
  onDelete,
  onNewDocument,
}) {
  const [filterType, setFilterType] = useState('all');
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return documents.filter((doc) => {
      if (filterType !== 'all' && doc.type !== filterType) return false;
      if (!q) return true;
      const haystack = [
        doc.number,
        doc.client?.name,
        doc.client?.document,
        doc.equipment?.name,
        doc.equipment?.model,
        doc.receiptReference,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [documents, filterType, search]);

  return (
    <div className="history-container">
      <div className="card history-header-card">
        <div className="history-title-row">
          <div>
            <h2>Documentos Salvos</h2>
            <p>Reabra para editar, duplique ou exporte novamente em PDF quando precisar.</p>
          </div>
          <button type="button" className="btn btn-primary btn-sm" onClick={onNewDocument}>
            <Plus size={16} />
            Novo Documento
          </button>
        </div>

        <div className="history-controls">
          <div className="search-input-wrap">
            <Search size={16} />
            <input
              type="text"
              placeholder="Buscar por número, cliente ou equipamento..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="filter-pills">
            <button
              type="button"
              className={`filter-pill ${filterType === 'all' ? 'active' : ''}`}
              onClick={() => setFilterType('all')}
            >
              Todos ({documents.length})
            </button>
            {Object.values(DOCUMENT_TYPES).map((t) => (
              <button
                key={t.id}
                type="button"
                className={`filter-pill ${filterType === t.id ? 'active' : ''}`}
                onClick={() => setFilterType(t.id)}
              >
                {t.shortLabel}
              </button>
            ))}
          </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="card empty-history">
          <FolderOpen size={36} />
          <h3>Nenhum documento encontrado</h3>
          <p>
            {documents.length === 0
              ? 'Os documentos que você salvar ou exportar em PDF aparecerão aqui.'
              : 'Tente alterar os filtros ou o termo de busca.'}
          </p>
        </div>
      ) : (
        <div className="history-grid">
          {filtered.map((doc) => {
            const typeMeta = DOCUMENT_TYPES[doc.type] || DOCUMENT_TYPES.orcamento;
            const totals = calculateDocumentTotals(doc);
            return (
              <div key={doc.id} className="card history-item-card">
                <div className="history-item-top">
                  <span className={`doc-type-chip chip-${doc.type}`}>
                    <FileText size={13} />
                    {typeMeta.label}
                  </span>
                  <span className="history-date">{formatDateBR(doc.issueDate)}</span>
                </div>

                <div className="history-item-body">
                  <h3>{doc.number || 'Sem número'}</h3>
                  <p className="history-client">
                    {doc.client?.name || 'Cliente não informado'}
                  </p>
                  {doc.equipment?.name && (
                    <p className="history-sub">
                      Equipamento: {doc.equipment.name}
                      {doc.equipment.model ? ` (${doc.equipment.model})` : ''}
                    </p>
                  )}
                  <div className="history-meta-row">
                    {doc.status && <span className="status-tag">{doc.status}</span>}
                    {doc.type !== 'laudo' || totals.total > 0 ? (
                      <strong className="history-total">
                        {formatCurrency(totals.total)}
                      </strong>
                    ) : null}
                  </div>
                </div>

                <div className="history-item-actions">
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => onEdit(doc)}
                  >
                    <Edit3 size={14} />
                    Editar
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => onPreview(doc)}
                  >
                    <Eye size={14} />
                    PDF
                  </button>
                  <button
                    type="button"
                    className="icon-btn"
                    title="Duplicar documento"
                    onClick={() => onDuplicate(doc)}
                  >
                    <Copy size={15} />
                  </button>
                  <button
                    type="button"
                    className="icon-btn danger-text"
                    title="Excluir documento"
                    onClick={() => onDelete(doc.id)}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
