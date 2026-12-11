import React, { useRef, useState } from 'react';
import {
  Building2,
  CheckCircle2,
  Eye,
  FilePlus2,
  FileText,
  FolderClock,
  PenSquare,
} from 'lucide-react';
import CompanySettingsModal from './components/CompanySettingsModal.jsx';
import DocumentForm from './components/DocumentForm.jsx';
import DocumentPreview from './components/DocumentPreview.jsx';
import HistoryView from './components/HistoryView.jsx';
import { DOCUMENT_TYPES } from './utils/formatters.js';
import { exportElementToPDF } from './utils/pdfExport.js';
import {
  createNewDocument,
  deleteDocumentFromHistory,
  getNextDocNumber,
  loadClients,
  loadCompany,
  loadDocuments,
  saveCompany,
  saveDocumentToHistory,
} from './utils/storage.js';

export default function App() {
  const [company, setCompany] = useState(() => loadCompany());
  const [documents, setDocuments] = useState(() => loadDocuments());
  const [clients, setClients] = useState(() => loadClients());
  const [activeDoc, setActiveDoc] = useState(() =>
    createNewDocument('orcamento', loadCompany())
  );
  const [view, setView] = useState('editor'); // 'editor' | 'preview' | 'history'
  const [showCompanyModal, setShowCompanyModal] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [toast, setToast] = useState(null);

  const previewRef = useRef(null);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => {
      setToast((curr) => (curr?.message === message ? null : curr));
    }, 3600);
  };

  const handleSaveCompany = (updatedCompany) => {
    saveCompany(updatedCompany);
    setCompany(updatedCompany);
    setActiveDoc((prev) => ({
      ...prev,
      companySnapshot: { ...updatedCompany },
    }));
    setShowCompanyModal(false);
    showToast('Dados da empresa salvos com sucesso!');
  };

  const handleSaveDefaultProviderSig = (sig) => {
    const nextCompany = {
      ...company,
      defaultProviderSignature: sig ? { ...sig } : company.defaultProviderSignature,
    };
    saveCompany(nextCompany);
    setCompany(nextCompany);
    showToast('Assinatura padrão do prestador atualizada!');
  };

  const handleChangeDocType = (newType) => {
    if (newType === activeDoc.type) return;
    const typeMeta = DOCUMENT_TYPES[newType];
    const isExistingSaved = documents.some((d) => d.id === activeDoc.id);
    const shouldEnableWarranty = newType === 'orcamento' || newType === 'os';

    setActiveDoc((prev) => ({
      ...prev,
      type: newType,
      number: isExistingSaved ? prev.number : getNextDocNumber(newType),
      status: typeMeta.statuses[0],
      warranty: {
        ...prev.warranty,
        enabled: shouldEnableWarranty,
      },
      items:
        newType === 'recibo'
          ? []
          : prev.items && prev.items.length > 0
            ? prev.items
            : [
                {
                  id: `item_${Date.now()}`,
                  description: '',
                  unit: 'un',
                  quantity: 1,
                  unitPrice: 0,
                },
              ],
    }));
  };

  const persistActiveDoc = () => {
    const docToSave = {
      ...activeDoc,
      companySnapshot: { ...company },
    };
    const saved = saveDocumentToHistory(docToSave);
    setActiveDoc(saved);
    setDocuments(loadDocuments());
    setClients(loadClients());
    return saved;
  };

  const handleSaveDraft = () => {
    persistActiveDoc();
    showToast('Documento salvo no histórico!');
  };

  const handleSaveAndExportPDF = async () => {
    if (!previewRef.current) return;
    setExporting(true);
    try {
      const saved = persistActiveDoc();
      const filename = await exportElementToPDF(previewRef.current, saved);
      showToast(`Salvo e exportado: ${filename}`);
    } catch (err) {
      showToast(err?.message || 'Erro ao gerar o PDF.', 'error');
    } finally {
      setExporting(false);
    }
  };

  const handleNewDocument = (type = activeDoc.type) => {
    setActiveDoc(createNewDocument(type, company));
    setView('editor');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleEditFromHistory = (doc) => {
    setActiveDoc(doc);
    setView('editor');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handlePreviewFromHistory = (doc) => {
    setActiveDoc(doc);
    setView('preview');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDuplicateFromHistory = (doc) => {
    const fresh = createNewDocument(doc.type, company);
    setActiveDoc({
      ...doc,
      id: fresh.id,
      number: getNextDocNumber(doc.type),
      issueDate: fresh.issueDate,
      createdAt: undefined,
      updatedAt: undefined,
    });
    setView('editor');
    showToast('Cópia criada! Edite os detalhes e salve.');
  };

  const handleDeleteFromHistory = (id) => {
    const updated = deleteDocumentFromHistory(id);
    setDocuments(updated);
    showToast('Documento excluído.');
  };

  return (
    <div className="app-shell">
      <header className="topbar no-print">
        <div className="topbar-inner">
          <div className="brand">
            <div className="brand-icon">
              <FileText size={20} />
            </div>
            <div>
              <span className="brand-name">DocPro Empresa</span>
              <span className="brand-sub">Orçamentos • Recibos • O.S. • Laudos</span>
            </div>
          </div>

          <nav className="main-nav" aria-label="Navegação principal">
            <button
              type="button"
              className={`nav-btn ${view === 'editor' ? 'active' : ''}`}
              onClick={() => setView('editor')}
            >
              <PenSquare size={16} />
              <span>Editar</span>
            </button>
            <button
              type="button"
              className={`nav-btn ${view === 'preview' ? 'active' : ''}`}
              onClick={() => setView('preview')}
            >
              <Eye size={16} />
              <span>Pré-visualizar</span>
            </button>
            <button
              type="button"
              className={`nav-btn ${view === 'history' ? 'active' : ''}`}
              onClick={() => setView('history')}
            >
              <FolderClock size={16} />
              <span>Salvos ({documents.length})</span>
            </button>
          </nav>

          <div className="topbar-actions">
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => handleNewDocument(activeDoc.type)}
              title="Criar novo documento em branco"
            >
              <FilePlus2 size={16} />
              <span className="hide-sm">Novo</span>
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setShowCompanyModal(true)}
            >
              <Building2 size={16} />
              <span className="hide-sm">Empresa</span>
            </button>
          </div>
        </div>
      </header>

      <main className="main-content">
        {view === 'editor' && (
          <DocumentForm
            doc={activeDoc}
            company={company}
            clients={clients}
            onChange={setActiveDoc}
            onChangeType={handleChangeDocType}
            onOpenCompanySettings={() => setShowCompanyModal(true)}
            onSaveDraft={handleSaveDraft}
            onGoToPreview={() => {
              setView('preview');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onSaveDefaultProviderSig={handleSaveDefaultProviderSig}
          />
        )}

        {view === 'preview' && (
          <DocumentPreview
            doc={activeDoc}
            company={company}
            previewRef={previewRef}
            exporting={exporting}
            onEdit={() => {
              setView('editor');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onSaveDraft={handleSaveDraft}
            onSaveAndExportPDF={handleSaveAndExportPDF}
          />
        )}

        {view === 'history' && (
          <HistoryView
            documents={documents}
            onEdit={handleEditFromHistory}
            onPreview={handlePreviewFromHistory}
            onDuplicate={handleDuplicateFromHistory}
            onDelete={handleDeleteFromHistory}
            onNewDocument={() => handleNewDocument('orcamento')}
          />
        )}
      </main>

      {showCompanyModal && (
        <CompanySettingsModal
          company={company}
          onSave={handleSaveCompany}
          onClose={() => setShowCompanyModal(false)}
        />
      )}

      {toast && (
        <div className={`toast toast-${toast.type} no-print`} role="status">
          <CheckCircle2 size={17} />
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  );
}
