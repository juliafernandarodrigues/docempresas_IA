import React, { useState } from 'react';
import {
  Building2,
  Camera,
  CheckCircle2,
  ClipboardList,
  Eye,
  FileCheck2,
  FileText,
  Plus,
  Receipt,
  Save,
  ShieldCheck,
  Trash2,
  User,
  Wrench,
} from 'lucide-react';
import {
  DOCUMENT_TYPES,
  PAYMENT_METHODS,
  calculateDocumentTotals,
  compressImageFile,
  formatCurrency,
  parseNumber,
  valorPorExtenso,
} from '../utils/formatters.js';
import SignaturePad from './SignaturePad.jsx';

const TYPE_ICONS = {
  orcamento: FileText,
  recibo: Receipt,
  os: Wrench,
  laudo: FileCheck2,
};

export default function DocumentForm({
  doc,
  company,
  clients,
  onChange,
  onChangeType,
  onOpenCompanySettings,
  onSaveDraft,
  onGoToPreview,
  onSaveDefaultProviderSig,
}) {
  const [photoLoading, setPhotoLoading] = useState(false);
  const [photoError, setPhotoError] = useState('');
  const [showReceiptItems, setShowReceiptItems] = useState(
    doc.type === 'recibo' && doc.items?.length > 0
  );

  const typeMeta = DOCUMENT_TYPES[doc.type] || DOCUMENT_TYPES.orcamento;
  const totals = calculateDocumentTotals(doc);
  const effectiveCompany = company?.tradeName || company?.name ? company : doc.companySnapshot;

  const updateDoc = (patch) => {
    onChange({ ...doc, ...patch });
  };

  const updateClient = (field, value) => {
    updateDoc({ client: { ...doc.client, [field]: value } });
  };

  const updateEquipment = (field, value) => {
    updateDoc({ equipment: { ...doc.equipment, [field]: value } });
  };

  const updateWarranty = (patch) => {
    updateDoc({ warranty: { ...doc.warranty, ...patch } });
  };

  const updateSignature = (who, sigValue) => {
    updateDoc({
      signatures: {
        ...doc.signatures,
        [who]: sigValue,
      },
    });
  };

  const handleSelectSavedClient = (e) => {
    const id = e.target.value;
    if (!id) return;
    const found = clients.find((c) => c.id === id);
    if (found) {
      updateDoc({
        client: {
          name: found.name || '',
          document: found.document || '',
          phone: found.phone || '',
          email: found.email || '',
          address: found.address || '',
        },
      });
    }
    e.target.value = '';
  };

  // Item handlers
  const addItem = () => {
    const newItem = {
      id: `item_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      description: '',
      unit: 'un',
      quantity: 1,
      unitPrice: 0,
    };
    updateDoc({ items: [...(doc.items || []), newItem] });
  };

  const updateItem = (id, field, value) => {
    const next = (doc.items || []).map((item) =>
      item.id === id ? { ...item, [field]: value } : item
    );
    updateDoc({ items: next });
  };

  const removeItem = (id) => {
    updateDoc({ items: (doc.items || []).filter((item) => item.id !== id) });
  };

  // Equipment photos handlers
  const handleAddPhotos = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setPhotoLoading(true);
    setPhotoError('');
    try {
      const processed = [];
      for (const file of files) {
        const dataUrl = await compressImageFile(file, {
          maxWidth: 1000,
          maxHeight: 1000,
          quality: 0.8,
        });
        processed.push({
          id: `pho_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          dataUrl,
          caption: '',
        });
      }
      updateDoc({ photos: [...(doc.photos || []), ...processed] });
    } catch (err) {
      setPhotoError(err.message || 'Não foi possível processar uma ou mais imagens.');
    } finally {
      setPhotoLoading(false);
      e.target.value = '';
    }
  };

  const updatePhotoCaption = (id, caption) => {
    updateDoc({
      photos: (doc.photos || []).map((p) => (p.id === id ? { ...p, caption } : p)),
    });
  };

  const removePhoto = (id) => {
    updateDoc({
      photos: (doc.photos || []).filter((p) => p.id !== id),
    });
  };

  const handleReceiptAmountChange = (val) => {
    const num = parseNumber(val);
    updateDoc({
      receiptAmount: val,
      receiptAmountWords: num > 0 ? valorPorExtenso(num) : '',
    });
  };

  const showItemsSection =
    doc.type === 'orcamento' ||
    doc.type === 'os' ||
    (doc.type === 'recibo' && showReceiptItems);

  const showEquipmentSection = doc.type === 'os' || doc.type === 'laudo';
  const showPhotosSection = doc.type === 'laudo' || doc.type === 'os';

  return (
    <div className="editor-container">
      {/* Document Type Switcher */}
      <section className="card type-switcher-card">
        <div className="type-tabs" role="tablist" aria-label="Tipo de documento">
          {Object.values(DOCUMENT_TYPES).map((t) => {
            const Icon = TYPE_ICONS[t.id];
            const active = doc.type === t.id;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={active}
                className={`type-tab ${active ? 'active' : ''}`}
                onClick={() => onChangeType(t.id)}
              >
                <Icon size={18} />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Company Banner / Summary */}
      <section className="card company-summary-card">
        <div className="company-summary-left">
          {effectiveCompany?.logo ? (
            <img
              src={effectiveCompany.logo}
              alt="Logo da empresa"
              className="company-mini-logo"
            />
          ) : (
            <div className="company-mini-placeholder">
              <Building2 size={22} />
            </div>
          )}
          <div>
            <h3>
              {effectiveCompany?.tradeName ||
                effectiveCompany?.name ||
                'Configure os dados e logo da sua empresa'}
            </h3>
            <p>
              {effectiveCompany?.document || effectiveCompany?.phone || effectiveCompany?.email
                ? [
                    effectiveCompany.document,
                    effectiveCompany.phone,
                    effectiveCompany.email,
                  ]
                    .filter(Boolean)
                    .join(' • ')
                : 'Adicione CNPJ, endereço, telefone e logotipo para aparecerem automaticamente no PDF.'}
            </p>
          </div>
        </div>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={onOpenCompanySettings}
        >
          <Building2 size={15} />
          {effectiveCompany?.tradeName || effectiveCompany?.name
            ? 'Editar Empresa / Logo'
            : 'Configurar Empresa'}
        </button>
      </section>

      {/* 1. Identification */}
      <section className="card form-section">
        <div className="section-title">
          <ClipboardList size={18} />
          <h2>Identificação do Documento</h2>
        </div>
        <div className="form-grid form-grid-4">
          <div className="field">
            <label>Número</label>
            <input
              type="text"
              value={doc.number || ''}
              onChange={(e) => updateDoc({ number: e.target.value })}
            />
          </div>
          <div className="field">
            <label>Data de Emissão</label>
            <input
              type="date"
              value={doc.issueDate || ''}
              onChange={(e) => updateDoc({ issueDate: e.target.value })}
            />
          </div>
          <div className="field">
            <label>Status</label>
            <select
              value={doc.status || ''}
              onChange={(e) => updateDoc({ status: e.target.value })}
            >
              {typeMeta.statuses.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>
          {doc.type === 'orcamento' && (
            <div className="field">
              <label>Validade da Proposta</label>
              <input
                type="date"
                value={doc.dueDate || ''}
                onChange={(e) => updateDoc({ dueDate: e.target.value })}
              />
            </div>
          )}
          {doc.type === 'orcamento' && (
            <div className="field full-span">
              <label>Prazo de Entrega / Execução</label>
              <input
                type="text"
                placeholder="Ex: 5 dias úteis após aprovação"
                value={doc.executionDeadline || ''}
                onChange={(e) => updateDoc({ executionDeadline: e.target.value })}
              />
            </div>
          )}
        </div>
      </section>

      {/* 2. Client Information */}
      <section className="card form-section">
        <div className="section-header-row">
          <div className="section-title">
            <User size={18} />
            <h2>Dados do Cliente</h2>
          </div>
          {clients.length > 0 && (
            <select
              className="client-picker"
              defaultValue=""
              onChange={handleSelectSavedClient}
              aria-label="Selecionar cliente salvo"
            >
              <option value="">Carregar cliente salvo...</option>
              {clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} {c.document ? `(${c.document})` : ''}
                </option>
              ))}
            </select>
          )}
        </div>

        <div className="form-grid">
          <div className="field">
            <label>Nome Completo / Razão Social *</label>
            <input
              type="text"
              placeholder="Nome do cliente ou empresa"
              value={doc.client?.name || ''}
              onChange={(e) => updateClient('name', e.target.value)}
            />
          </div>
          <div className="field">
            <label>CPF / CNPJ</label>
            <input
              type="text"
              placeholder="000.000.000-00 ou CNPJ"
              value={doc.client?.document || ''}
              onChange={(e) => updateClient('document', e.target.value)}
            />
          </div>
          <div className="field">
            <label>Telefone / WhatsApp</label>
            <input
              type="text"
              placeholder="(00) 00000-0000"
              value={doc.client?.phone || ''}
              onChange={(e) => updateClient('phone', e.target.value)}
            />
          </div>
          <div className="field">
            <label>E-mail</label>
            <input
              type="email"
              placeholder="cliente@email.com"
              value={doc.client?.email || ''}
              onChange={(e) => updateClient('email', e.target.value)}
            />
          </div>
          <div className="field full-span">
            <label>Endereço</label>
            <input
              type="text"
              placeholder="Rua, número, complemento, bairro, cidade/UF"
              value={doc.client?.address || ''}
              onChange={(e) => updateClient('address', e.target.value)}
            />
          </div>
        </div>
      </section>

      {/* 3. Equipment & Technical Details (OS & Laudo Técnico) */}
      {showEquipmentSection && (
        <section className="card form-section">
          <div className="section-title">
            <Wrench size={18} />
            <h2>
              {doc.type === 'laudo'
                ? 'Dados do Equipamento e Análise Técnica'
                : 'Dados do Equipamento e Serviço (O.S.)'}
            </h2>
          </div>

          <div className="form-grid">
            <div className="field">
              <label>Equipamento / Objeto</label>
              <input
                type="text"
                placeholder="Ex: Notebook, Ar-Condicionado Split, Compressor..."
                value={doc.equipment?.name || ''}
                onChange={(e) => updateEquipment('name', e.target.value)}
              />
            </div>
            <div className="field">
              <label>Marca</label>
              <input
                type="text"
                placeholder="Ex: Dell, Samsung, Elgin..."
                value={doc.equipment?.brand || ''}
                onChange={(e) => updateEquipment('brand', e.target.value)}
              />
            </div>
            <div className="field">
              <label>Modelo</label>
              <input
                type="text"
                placeholder="Ex: Inspiron 15 3520"
                value={doc.equipment?.model || ''}
                onChange={(e) => updateEquipment('model', e.target.value)}
              />
            </div>
            <div className="field">
              <label>Número de Série</label>
              <input
                type="text"
                placeholder="S/N do equipamento"
                value={doc.equipment?.serialNumber || ''}
                onChange={(e) => updateEquipment('serialNumber', e.target.value)}
              />
            </div>
            <div className="field">
              <label>Patrimônio / TAG (opcional)</label>
              <input
                type="text"
                placeholder="Código interno ou patrimônio"
                value={doc.equipment?.patrimony || ''}
                onChange={(e) => updateEquipment('patrimony', e.target.value)}
              />
            </div>
            <div className="field">
              <label>Técnico Responsável</label>
              <input
                type="text"
                placeholder="Nome do técnico"
                value={doc.equipment?.technicianName || ''}
                onChange={(e) => updateEquipment('technicianName', e.target.value)}
              />
            </div>

            {doc.type === 'laudo' && (
              <div className="field">
                <label>Registro Profissional (CREA / CFT / CRT)</label>
                <input
                  type="text"
                  placeholder="Opcional"
                  value={doc.equipment?.technicianRegistry || ''}
                  onChange={(e) => updateEquipment('technicianRegistry', e.target.value)}
                />
              </div>
            )}

            {doc.type === 'os' && (
              <>
                <div className="field">
                  <label>Data de Entrada</label>
                  <input
                    type="date"
                    value={doc.equipment?.entryDate || ''}
                    onChange={(e) => updateEquipment('entryDate', e.target.value)}
                  />
                </div>
                <div className="field">
                  <label>Previsão / Data de Saída</label>
                  <input
                    type="date"
                    value={doc.equipment?.exitDate || ''}
                    onChange={(e) => updateEquipment('exitDate', e.target.value)}
                  />
                </div>
                <div className="field full-span">
                  <label>Acessórios entregues / Estado visual de entrada</label>
                  <input
                    type="text"
                    placeholder="Ex: Fonte original, bolsa. Sem riscos aparentes."
                    value={doc.equipment?.accessories || ''}
                    onChange={(e) => updateEquipment('accessories', e.target.value)}
                  />
                </div>
              </>
            )}

            <div className="field full-span">
              <label>
                {doc.type === 'laudo'
                  ? 'Motivo da Vistoria / Problema Relatado'
                  : 'Defeito / Problema Relatado pelo Cliente'}
              </label>
              <textarea
                rows={2}
                placeholder="Descreva os sintomas ou solicitações informadas..."
                value={doc.equipment?.reportedIssue || ''}
                onChange={(e) => updateEquipment('reportedIssue', e.target.value)}
              />
            </div>

            <div className="field full-span">
              <label>
                {doc.type === 'laudo'
                  ? 'Inspeção, Testes Realizados e Diagnóstico Técnico'
                  : 'Diagnóstico / Laudo da Análise'}
              </label>
              <textarea
                rows={3}
                placeholder="Detalhe os testes, medições e constatações técnicas encontradas..."
                value={doc.equipment?.diagnosis || ''}
                onChange={(e) => updateEquipment('diagnosis', e.target.value)}
              />
            </div>

            {doc.type === 'os' && (
              <div className="field full-span">
                <label>Serviços Executados / Procedimentos</label>
                <textarea
                  rows={2}
                  placeholder="Descreva os reparos ou manutenções efetuadas..."
                  value={doc.equipment?.servicesPerformed || ''}
                  onChange={(e) => updateEquipment('servicesPerformed', e.target.value)}
                />
              </div>
            )}

            {doc.type === 'laudo' && (
              <>
                <div className="field full-span">
                  <label>Conclusão / Parecer Técnico</label>
                  <textarea
                    rows={3}
                    placeholder="Parecer final sobre condições de uso, viabilidade de reparo ou condenação..."
                    value={doc.equipment?.conclusion || ''}
                    onChange={(e) => updateEquipment('conclusion', e.target.value)}
                  />
                </div>
                <div className="field full-span">
                  <label>Recomendações (opcional)</label>
                  <textarea
                    rows={2}
                    placeholder="Sugestões preventivas, troca de peças ou cuidados operacionais..."
                    value={doc.equipment?.recommendations || ''}
                    onChange={(e) => updateEquipment('recommendations', e.target.value)}
                  />
                </div>
              </>
            )}
          </div>
        </section>
      )}

      {/* 4. Equipment Photos (Laudo Técnico + OS) */}
      {showPhotosSection && (
        <section className="card form-section">
          <div className="section-header-row">
            <div className="section-title">
              <Camera size={18} />
              <h2>
                Fotos do Equipamento
                {doc.type === 'os' ? ' (opcional)' : ''}
              </h2>
            </div>
            <label className="btn btn-secondary btn-sm upload-label">
              <Camera size={15} />
              {photoLoading ? 'Processando...' : 'Adicionar Fotos'}
              <input
                type="file"
                accept="image/*"
                multiple
                hidden
                disabled={photoLoading}
                onChange={handleAddPhotos}
              />
            </label>
          </div>

          {photoError && <p className="error-text">{photoError}</p>}

          {(!doc.photos || doc.photos.length === 0) ? (
            <div className="empty-photos-box">
              <Camera size={28} />
              <p>
                Nenhuma foto adicionada. Você pode enviar várias fotos da câmera ou galeria e colocar uma legenda em cada uma para sair no PDF.
              </p>
            </div>
          ) : (
            <div className="photos-grid">
              {doc.photos.map((photo, idx) => (
                <div key={photo.id} className="photo-card">
                  <div className="photo-thumb-wrap">
                    <img src={photo.dataUrl} alt={photo.caption || `Foto ${idx + 1}`} />
                    <button
                      type="button"
                      className="photo-remove-btn"
                      onClick={() => removePhoto(photo.id)}
                      title="Remover foto"
                    >
                      <Trash2 size={14} />
                    </button>
                    <span className="photo-badge">Foto {idx + 1}</span>
                  </div>
                  <input
                    type="text"
                    className="photo-caption-input"
                    placeholder="Legenda ou descrição da foto..."
                    value={photo.caption || ''}
                    onChange={(e) => updatePhotoCaption(photo.id, e.target.value)}
                  />
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* 5. Receipt Main Section */}
      {doc.type === 'recibo' && (
        <section className="card form-section">
          <div className="section-header-row">
            <div className="section-title">
              <Receipt size={18} />
              <h2>Dados do Pagamento / Recibo</h2>
            </div>
            <label className="toggle-inline">
              <input
                type="checkbox"
                checked={showReceiptItems}
                onChange={(e) => {
                  const checked = e.target.checked;
                  setShowReceiptItems(checked);
                  if (!checked) {
                    updateDoc({ items: [] });
                  } else if (!doc.items || doc.items.length === 0) {
                    addItem();
                  }
                }}
              />
              <span>Detalhar itens/serviços</span>
            </label>
          </div>

          <div className="form-grid">
            {!showReceiptItems && (
              <div className="field">
                <label>Valor Recebido (R$) *</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder="0,00"
                  value={doc.receiptAmount || ''}
                  onChange={(e) => handleReceiptAmountChange(e.target.value)}
                />
              </div>
            )}
            <div className="field">
              <label>Forma de Pagamento</label>
              <select
                value={doc.paymentMethod || 'PIX'}
                onChange={(e) => updateDoc({ paymentMethod: e.target.value })}
              >
                {PAYMENT_METHODS.map((pm) => (
                  <option key={pm} value={pm}>
                    {pm}
                  </option>
                ))}
              </select>
            </div>
            <div className="field full-span">
              <div className="label-row">
                <label>Valor por Extenso</label>
                <button
                  type="button"
                  className="link-btn"
                  onClick={() =>
                    updateDoc({
                      receiptAmountWords: valorPorExtenso(totals.total),
                    })
                  }
                >
                  Gerar automaticamente ({formatCurrency(totals.total)})
                </button>
              </div>
              <input
                type="text"
                placeholder="Ex: quinhentos reais"
                value={
                  doc.receiptAmountWords ||
                  (totals.total > 0 ? valorPorExtenso(totals.total) : '')
                }
                onChange={(e) => updateDoc({ receiptAmountWords: e.target.value })}
              />
            </div>
            <div className="field full-span">
              <label>Referente a (Descrição do serviço/produto pago)</label>
              <textarea
                rows={3}
                placeholder="Ex: Prestação de serviços de manutenção preventiva conforme O.S. nº 012..."
                value={doc.receiptReference || ''}
                onChange={(e) => updateDoc({ receiptReference: e.target.value })}
              />
            </div>
          </div>
        </section>
      )}

      {/* 6. Items & Financials */}
      {showItemsSection && (
        <section className="card form-section">
          <div className="section-header-row">
            <div className="section-title">
              <CheckCircle2 size={18} />
              <h2>Produtos e Serviços</h2>
            </div>
            <button type="button" className="btn btn-secondary btn-sm" onClick={addItem}>
              <Plus size={15} />
              Adicionar Item
            </button>
          </div>

          <div className="items-list">
            {(doc.items || []).map((item, index) => {
              const subtotal = parseNumber(item.quantity) * parseNumber(item.unitPrice);
              return (
                <div key={item.id} className="item-row-card">
                  <div className="item-row-num">#{index + 1}</div>
                  <div className="item-row-fields">
                    <div className="field item-desc">
                      <label>Descrição do Produto ou Serviço</label>
                      <input
                        type="text"
                        placeholder="Ex: Troca de compressor / Mão de obra técnica"
                        value={item.description || ''}
                        onChange={(e) => updateItem(item.id, 'description', e.target.value)}
                      />
                    </div>
                    <div className="field item-unit">
                      <label>Unid.</label>
                      <select
                        value={item.unit || 'un'}
                        onChange={(e) => updateItem(item.id, 'unit', e.target.value)}
                      >
                        <option value="un">un</option>
                        <option value="serv">serv</option>
                        <option value="h">h</option>
                        <option value="pç">pç</option>
                        <option value="kit">kit</option>
                        <option value="m">m</option>
                        <option value="m²">m²</option>
                      </select>
                    </div>
                    <div className="field item-qty">
                      <label>Qtd</label>
                      <input
                        type="number"
                        min="0"
                        step="any"
                        value={item.quantity}
                        onChange={(e) => updateItem(item.id, 'quantity', e.target.value)}
                      />
                    </div>
                    <div className="field item-price">
                      <label>Valor Unit. (R$)</label>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={item.unitPrice}
                        onChange={(e) => updateItem(item.id, 'unitPrice', e.target.value)}
                      />
                    </div>
                    <div className="field item-sub">
                      <label>Subtotal</label>
                      <div className="item-subtotal-val">{formatCurrency(subtotal)}</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="icon-btn danger-text item-del-btn"
                    onClick={() => removeItem(item.id)}
                    title="Remover item"
                    disabled={(doc.items || []).length <= 1 && doc.type !== 'recibo'}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              );
            })}
          </div>

          <div className="financial-summary-grid">
            <div className="form-grid">
              <div className="field">
                <label>Forma de Pagamento</label>
                <select
                  value={doc.paymentMethod || 'PIX'}
                  onChange={(e) => updateDoc({ paymentMethod: e.target.value })}
                >
                  {PAYMENT_METHODS.map((pm) => (
                    <option key={pm} value={pm}>
                      {pm}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label>Desconto (R$)</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={doc.discount || ''}
                  onChange={(e) => updateDoc({ discount: e.target.value })}
                />
              </div>
              <div className="field">
                <label>Acréscimo / Deslocamento (R$)</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={doc.addition || ''}
                  onChange={(e) => updateDoc({ addition: e.target.value })}
                />
              </div>
              <div className="field">
                <label>Condições de Pagamento (opcional)</label>
                <input
                  type="text"
                  placeholder="Ex: 50% entrada + 50% na entrega"
                  value={doc.paymentConditions || ''}
                  onChange={(e) => updateDoc({ paymentConditions: e.target.value })}
                />
              </div>
            </div>

            <div className="totals-box">
              <div className="totals-line">
                <span>Subtotal</span>
                <span>{formatCurrency(totals.itemsSubtotal)}</span>
              </div>
              {totals.discount > 0 && (
                <div className="totals-line discount">
                  <span>Desconto</span>
                  <span>- {formatCurrency(totals.discount)}</span>
                </div>
              )}
              {totals.addition > 0 && (
                <div className="totals-line">
                  <span>Acréscimo / Frete</span>
                  <span>+ {formatCurrency(totals.addition)}</span>
                </div>
              )}
              <div className="totals-line grand-total">
                <span>TOTAL</span>
                <span>{formatCurrency(totals.total)}</span>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 7. Termo de Garantia */}
      <section className="card form-section">
        <div className="section-header-row">
          <div className="section-title">
            <ShieldCheck size={18} />
            <h2>Termo de Garantia</h2>
          </div>
          <label className="toggle-inline">
            <input
              type="checkbox"
              checked={Boolean(doc.warranty?.enabled)}
              onChange={(e) => updateWarranty({ enabled: e.target.checked })}
            />
            <span>Incluir no documento</span>
          </label>
        </div>

        {doc.warranty?.enabled ? (
          <div className="form-grid">
            <div className="field">
              <label>Prazo da Garantia</label>
              <input
                type="text"
                placeholder="Ex: 90 dias, 6 meses, 1 ano"
                value={doc.warranty?.duration || ''}
                onChange={(e) => updateWarranty({ duration: e.target.value })}
              />
            </div>
            <div className="field full-span">
              <div className="label-row">
                <label>Condições do Termo de Garantia</label>
                {company?.defaultWarrantyTerm && (
                  <button
                    type="button"
                    className="link-btn"
                    onClick={() =>
                      updateWarranty({
                        duration: company.defaultWarrantyDays || '90 dias',
                        terms: company.defaultWarrantyTerm,
                      })
                    }
                  >
                    Carregar padrão da empresa
                  </button>
                )}
              </div>
              <textarea
                rows={3}
                value={doc.warranty?.terms || ''}
                onChange={(e) => updateWarranty({ terms: e.target.value })}
              />
            </div>
          </div>
        ) : (
          <p className="muted-note">
            Ative a opção acima se desejar exibir um Termo de Garantia no documento final.
          </p>
        )}
      </section>

      {/* 8. Observações */}
      <section className="card form-section">
        <div className="section-title">
          <FileText size={18} />
          <h2>Observações Gerais (opcional)</h2>
        </div>
        <div className="field">
          <textarea
            rows={2}
            placeholder="Informações complementares, dados bancários/chave PIX ou instruções para o cliente..."
            value={doc.notes || ''}
            onChange={(e) => updateDoc({ notes: e.target.value })}
          />
        </div>
      </section>

      {/* 9. Assinaturas (Prestador & Cliente - Opcional) */}
      <section className="card form-section">
        <div className="section-title">
          <FileCheck2 size={18} />
          <h2>Assinaturas (Opcional)</h2>
        </div>
        <p className="muted-note" style={{ marginBottom: 14 }}>
          Escolha para cada parte se deseja omitir, deixar linha em branco para imprimir, digitar ou assinar online na tela.
        </p>

        <div className="signatures-editor-grid">
          <SignaturePad
            label="Assinatura do Prestador de Serviço"
            value={doc.signatures?.provider}
            onChange={(sig) => updateSignature('provider', sig)}
            extraAction={
              <button
                type="button"
                className="link-btn"
                onClick={() => onSaveDefaultProviderSig(doc.signatures?.provider)}
              >
                Definir como padrão
              </button>
            }
          />
          <SignaturePad
            label="Assinatura do Cliente"
            value={doc.signatures?.client}
            onChange={(sig) => updateSignature('client', sig)}
          />
        </div>
      </section>

      {/* Sticky Bottom Action Bar */}
      <div className="editor-bottom-bar">
        <button type="button" className="btn btn-secondary" onClick={onSaveDraft}>
          <Save size={17} />
          Salvar Rascunho
        </button>
        <button type="button" className="btn btn-primary btn-lg" onClick={onGoToPreview}>
          <Eye size={18} />
          Pré-visualizar & Gerar PDF
        </button>
      </div>
    </div>
  );
}
