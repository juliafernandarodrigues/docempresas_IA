import React, { useEffect, useRef, useState } from 'react';
import { Download, Edit3, Loader2, Printer, Save } from 'lucide-react';
import {
  DOCUMENT_TYPES,
  calculateDocumentTotals,
  formatCurrency,
  formatDateBR,
  parseNumber,
  valorPorExtenso,
} from '../utils/formatters.js';

function SignatureRender({ sig, defaultLabel }) {
  if (!sig || sig.mode === 'none') return null;

  return (
    <div className="pdf-sig-block">
      <div className="pdf-sig-visual">
        {sig.mode === 'drawn' && sig.imageData && (
          <img src={sig.imageData} alt="Assinatura digital" className="pdf-sig-img" />
        )}
        {sig.mode === 'typed' && sig.typedName && (
          <span className="pdf-sig-cursive">{sig.typedName}</span>
        )}
      </div>
      <div className="pdf-sig-line" />
      <div className="pdf-sig-meta">
        <strong>{sig.typedName || defaultLabel}</strong>
        {sig.typedRole && <span>{sig.typedRole}</span>}
        {sig.signerDoc && <span>{sig.signerDoc}</span>}
      </div>
    </div>
  );
}

export default function DocumentPreview({
  doc,
  company,
  previewRef,
  exporting,
  onEdit,
  onSaveDraft,
  onSaveAndExportPDF,
}) {
  const wrapRef = useRef(null);
  const [scale, setScale] = useState(1);
  const [contentHeight, setContentHeight] = useState(1123);

  const typeMeta = DOCUMENT_TYPES[doc.type] || DOCUMENT_TYPES.orcamento;
  const effectiveCompany =
    company?.tradeName || company?.name ? company : doc.companySnapshot || {};
  const accentColor = effectiveCompany.accentColor || '#1d4ed8';
  const totals = calculateDocumentTotals(doc);

  const hasItems = Array.isArray(doc.items) && doc.items.some((i) => i.description || parseNumber(i.unitPrice) > 0);
  const showProviderSig = doc.signatures?.provider && doc.signatures.provider.mode !== 'none';
  const showClientSig = doc.signatures?.client && doc.signatures.client.mode !== 'none';

  // Responsively scale the 794px A4 sheet on smaller screens so it fits without horizontal scroll
  useEffect(() => {
    const updateScale = () => {
      if (!wrapRef.current) return;
      const availableWidth = wrapRef.current.clientWidth - 16;
      const nextScale = Math.min(1, availableWidth / 794);
      setScale(nextScale > 0.25 ? nextScale : 1);
      if (previewRef.current) {
        setContentHeight(previewRef.current.scrollHeight);
      }
    };

    updateScale();
    window.addEventListener('resize', updateScale);
    const timer = setTimeout(updateScale, 150);
    return () => {
      window.removeEventListener('resize', updateScale);
      clearTimeout(timer);
    };
  }, [doc, previewRef]);

  const receiptWords =
    doc.receiptAmountWords ||
    (totals.total > 0 ? valorPorExtenso(totals.total) : 'zero reais');

  return (
    <div className="preview-page">
      {/* Top Preview Toolbar */}
      <div className="preview-toolbar no-print">
        <div className="preview-toolbar-left">
          <button type="button" className="btn btn-secondary" onClick={onEdit}>
            <Edit3 size={16} />
            Voltar e Editar
          </button>
          <button type="button" className="btn btn-ghost" onClick={onSaveDraft}>
            <Save size={16} />
            Salvar Rascunho
          </button>
        </div>

        <div className="preview-toolbar-right">
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => window.print()}
          >
            <Printer size={16} />
            Imprimir
          </button>
          <button
            type="button"
            className="btn btn-primary"
            disabled={exporting}
            onClick={onSaveAndExportPDF}
          >
            {exporting ? (
              <>
                <Loader2 size={17} className="spin" />
                Gerando PDF...
              </>
            ) : (
              <>
                <Download size={17} />
                Salvar e Exportar PDF
              </>
            )}
          </button>
        </div>
      </div>

      {/* Responsive A4 Viewport */}
      <div className="a4-viewport" ref={wrapRef}>
        <div
          className="a4-scaler"
          style={{
            width: 794 * scale,
            height: contentHeight * scale,
          }}
        >
          <article
            ref={previewRef}
            className="a4-sheet"
            style={{
              '--doc-accent': accentColor,
              transform: `scale(${scale})`,
              transformOrigin: 'top left',
            }}
          >
            {/* Accent Top Bar */}
            <div className="pdf-top-stripe" />

            {/* Header: Company & Document Info */}
            <header className="pdf-header">
              <div className="pdf-company-block">
                {effectiveCompany.logo && (
                  <img
                    src={effectiveCompany.logo}
                    alt="Logo da empresa"
                    className="pdf-logo"
                  />
                )}
                <div className="pdf-company-text">
                  <h1>
                    {effectiveCompany.tradeName ||
                      effectiveCompany.name ||
                      'Sua Empresa'}
                  </h1>
                  {effectiveCompany.name &&
                    effectiveCompany.tradeName &&
                    effectiveCompany.name !== effectiveCompany.tradeName && (
                      <p className="pdf-company-razao">{effectiveCompany.name}</p>
                    )}
                  <div className="pdf-company-details">
                    {effectiveCompany.document && (
                      <span>CNPJ/CPF: {effectiveCompany.document}</span>
                    )}
                    {effectiveCompany.stateRegistration && (
                      <span>IE/IM: {effectiveCompany.stateRegistration}</span>
                    )}
                    {effectiveCompany.phone && <span>Tel: {effectiveCompany.phone}</span>}
                    {effectiveCompany.email && <span>{effectiveCompany.email}</span>}
                    {effectiveCompany.website && <span>{effectiveCompany.website}</span>}
                    {effectiveCompany.address && <span>{effectiveCompany.address}</span>}
                  </div>
                </div>
              </div>

              <div className="pdf-doc-badge">
                <span className="pdf-doc-type">{typeMeta.label}</span>
                <strong className="pdf-doc-number">Nº {doc.number || '001'}</strong>
                <div className="pdf-doc-dates">
                  <span>Emissão: {formatDateBR(doc.issueDate)}</span>
                  {doc.type === 'orcamento' && doc.dueDate && (
                    <span>Validade: {formatDateBR(doc.dueDate)}</span>
                  )}
                  {doc.status && <span className="pdf-status-pill">{doc.status}</span>}
                </div>
              </div>
            </header>

            <div className="pdf-section-title-banner">{typeMeta.title}</div>

            {/* Client Card */}
            <section className="pdf-card">
              <h2 className="pdf-card-heading">DADOS DO CLIENTE</h2>
              <div className="pdf-info-grid">
                <div>
                  <span className="pdf-lbl">Cliente / Razão Social:</span>
                  <strong>{doc.client?.name || 'Não informado'}</strong>
                </div>
                {doc.client?.document && (
                  <div>
                    <span className="pdf-lbl">CPF / CNPJ:</span>
                    <span>{doc.client.document}</span>
                  </div>
                )}
                {doc.client?.phone && (
                  <div>
                    <span className="pdf-lbl">Telefone:</span>
                    <span>{doc.client.phone}</span>
                  </div>
                )}
                {doc.client?.email && (
                  <div>
                    <span className="pdf-lbl">E-mail:</span>
                    <span>{doc.client.email}</span>
                  </div>
                )}
                {doc.client?.address && (
                  <div className="full-span">
                    <span className="pdf-lbl">Endereço:</span>
                    <span>{doc.client.address}</span>
                  </div>
                )}
              </div>
            </section>

            {/* Receipt Statement */}
            {doc.type === 'recibo' && (
              <section className="pdf-receipt-box">
                <div className="pdf-receipt-amount">
                  <span>VALOR RECEBIDO</span>
                  <strong>{formatCurrency(totals.total)}</strong>
                </div>
                <p className="pdf-receipt-text">
                  Recebemos de{' '}
                  <strong>{doc.client?.name || '____________________________'}</strong>
                  {doc.client?.document ? ` (CPF/CNPJ: ${doc.client.document})` : ''}, a
                  importância de <strong>{formatCurrency(totals.total)}</strong> (
                  <em>{receiptWords}</em>), referente a:{' '}
                  <strong>
                    {doc.receiptReference ||
                      'serviços prestados / fornecimento de produtos conforme discriminado.'}
                  </strong>
                </p>
                <div className="pdf-receipt-meta">
                  <span>
                    <strong>Forma de pagamento:</strong> {doc.paymentMethod || 'PIX'}
                  </span>
                  <span>
                    {effectiveCompany.city ? `${effectiveCompany.city}, ` : ''}
                    {formatDateBR(doc.issueDate)}
                  </span>
                </div>
              </section>
            )}

            {/* Equipment / Technical Report / OS Details */}
            {(doc.type === 'os' || doc.type === 'laudo') && (
              <section className="pdf-card">
                <h2 className="pdf-card-heading">
                  {doc.type === 'laudo'
                    ? 'IDENTIFICAÇÃO DO EQUIPAMENTO E AVALIAÇÃO TÉCNICA'
                    : 'DADOS DO EQUIPAMENTO E ORDEM DE SERVIÇO'}
                </h2>
                <div className="pdf-info-grid pdf-info-grid-3">
                  <div>
                    <span className="pdf-lbl">Equipamento:</span>
                    <strong>{doc.equipment?.name || '—'}</strong>
                  </div>
                  <div>
                    <span className="pdf-lbl">Marca / Modelo:</span>
                    <span>
                      {[doc.equipment?.brand, doc.equipment?.model]
                        .filter(Boolean)
                        .join(' / ') || '—'}
                    </span>
                  </div>
                  <div>
                    <span className="pdf-lbl">Nº de Série:</span>
                    <span>{doc.equipment?.serialNumber || '—'}</span>
                  </div>
                  {doc.equipment?.patrimony && (
                    <div>
                      <span className="pdf-lbl">Patrimônio / TAG:</span>
                      <span>{doc.equipment.patrimony}</span>
                    </div>
                  )}
                  {doc.equipment?.technicianName && (
                    <div>
                      <span className="pdf-lbl">Técnico Responsável:</span>
                      <span>
                        {doc.equipment.technicianName}
                        {doc.equipment.technicianRegistry
                          ? ` (${doc.equipment.technicianRegistry})`
                          : ''}
                      </span>
                    </div>
                  )}
                  {doc.type === 'os' && (
                    <div>
                      <span className="pdf-lbl">Entrada / Previsão:</span>
                      <span>
                        {formatDateBR(doc.equipment?.entryDate)}
                        {doc.equipment?.exitDate
                          ? ` → ${formatDateBR(doc.equipment.exitDate)}`
                          : ''}
                      </span>
                    </div>
                  )}
                  {doc.type === 'os' && doc.equipment?.accessories && (
                    <div className="full-span">
                      <span className="pdf-lbl">Acessórios / Estado de Entrada:</span>
                      <span>{doc.equipment.accessories}</span>
                    </div>
                  )}
                </div>

                {doc.equipment?.reportedIssue && (
                  <div className="pdf-tech-paragraph">
                    <strong>
                      {doc.type === 'laudo'
                        ? 'Motivo da Vistoria / Problema Relatado:'
                        : 'Defeito Relatado:'}
                    </strong>
                    <p>{doc.equipment.reportedIssue}</p>
                  </div>
                )}

                {doc.equipment?.diagnosis && (
                  <div className="pdf-tech-paragraph">
                    <strong>
                      {doc.type === 'laudo'
                        ? 'Inspeção, Testes e Diagnóstico Técnico:'
                        : 'Diagnóstico Técnico:'}
                    </strong>
                    <p>{doc.equipment.diagnosis}</p>
                  </div>
                )}

                {doc.type === 'os' && doc.equipment?.servicesPerformed && (
                  <div className="pdf-tech-paragraph">
                    <strong>Serviços Executados:</strong>
                    <p>{doc.equipment.servicesPerformed}</p>
                  </div>
                )}

                {doc.type === 'laudo' && doc.equipment?.conclusion && (
                  <div className="pdf-tech-paragraph pdf-conclusion-box">
                    <strong>Conclusão / Parecer Técnico:</strong>
                    <p>{doc.equipment.conclusion}</p>
                  </div>
                )}

                {doc.type === 'laudo' && doc.equipment?.recommendations && (
                  <div className="pdf-tech-paragraph">
                    <strong>Recomendações:</strong>
                    <p>{doc.equipment.recommendations}</p>
                  </div>
                )}
              </section>
            )}

            {/* Equipment Photos (Laudo / OS) */}
            {(doc.type === 'laudo' || doc.type === 'os') &&
              doc.photos &&
              doc.photos.length > 0 && (
                <section className="pdf-card">
                  <h2 className="pdf-card-heading">REGISTRO FOTOGRÁFICO</h2>
                  <div className="pdf-photos-grid">
                    {doc.photos.map((photo, idx) => (
                      <figure key={photo.id} className="pdf-photo-item">
                        <img
                          src={photo.dataUrl}
                          alt={photo.caption || `Foto ${idx + 1}`}
                        />
                        <figcaption>
                          <strong>Foto {idx + 1}</strong>
                          {photo.caption ? ` — ${photo.caption}` : ''}
                        </figcaption>
                      </figure>
                    ))}
                  </div>
                </section>
              )}

            {/* Items Table (Orçamento, OS, or itemized Recibo) */}
            {(doc.type === 'orcamento' || doc.type === 'os' || (doc.type === 'recibo' && hasItems)) && (
              <section className="pdf-table-section">
                <table className="pdf-table">
                  <thead>
                    <tr>
                      <th style={{ width: '48%' }}>Descrição</th>
                      <th className="text-center" style={{ width: '10%' }}>
                        Unid.
                      </th>
                      <th className="text-right" style={{ width: '10%' }}>
                        Qtd
                      </th>
                      <th className="text-right" style={{ width: '16%' }}>
                        Unitário
                      </th>
                      <th className="text-right" style={{ width: '16%' }}>
                        Subtotal
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {(doc.items || []).map((item) => {
                      const sub = parseNumber(item.quantity) * parseNumber(item.unitPrice);
                      return (
                        <tr key={item.id}>
                          <td>{item.description || '—'}</td>
                          <td className="text-center">{item.unit || 'un'}</td>
                          <td className="text-right">{item.quantity}</td>
                          <td className="text-right">{formatCurrency(item.unitPrice)}</td>
                          <td className="text-right">
                            <strong>{formatCurrency(sub)}</strong>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>

                <div className="pdf-financial-row">
                  <div className="pdf-payment-info">
                    {doc.paymentMethod && (
                      <p>
                        <strong>Forma de Pagamento:</strong> {doc.paymentMethod}
                      </p>
                    )}
                    {doc.paymentConditions && (
                      <p>
                        <strong>Condições:</strong> {doc.paymentConditions}
                      </p>
                    )}
                    {doc.type === 'orcamento' && doc.executionDeadline && (
                      <p>
                        <strong>Prazo de Execução/Entrega:</strong>{' '}
                        {doc.executionDeadline}
                      </p>
                    )}
                  </div>

                  <div className="pdf-totals-table">
                    <div>
                      <span>Subtotal</span>
                      <span>{formatCurrency(totals.itemsSubtotal)}</span>
                    </div>
                    {totals.discount > 0 && (
                      <div>
                        <span>Desconto</span>
                        <span>- {formatCurrency(totals.discount)}</span>
                      </div>
                    )}
                    {totals.addition > 0 && (
                      <div>
                        <span>Acréscimo / Frete</span>
                        <span>+ {formatCurrency(totals.addition)}</span>
                      </div>
                    )}
                    <div className="pdf-grand-total">
                      <span>TOTAL</span>
                      <span>{formatCurrency(totals.total)}</span>
                    </div>
                  </div>
                </div>
              </section>
            )}

            {/* Warranty Term */}
            {doc.warranty?.enabled && (
              <section className="pdf-warranty-box">
                <div className="pdf-warranty-head">
                  <strong>TERMO DE GARANTIA</strong>
                  {doc.warranty.duration && (
                    <span className="pdf-warranty-badge">
                      Prazo: {doc.warranty.duration}
                    </span>
                  )}
                </div>
                <p>{doc.warranty.terms}</p>
              </section>
            )}

            {/* Notes */}
            {doc.notes && (
              <section className="pdf-notes-box">
                <strong>OBSERVAÇÕES:</strong>
                <p>{doc.notes}</p>
              </section>
            )}

            {/* Optional Signatures */}
            {(showProviderSig || showClientSig) && (
              <section
                className={`pdf-signatures-row ${
                  showProviderSig && showClientSig ? 'two-cols' : 'one-col'
                }`}
              >
                {showProviderSig && (
                  <SignatureRender
                    sig={doc.signatures.provider}
                    defaultLabel={
                      effectiveCompany.tradeName ||
                      effectiveCompany.name ||
                      'Prestador de Serviço'
                    }
                  />
                )}
                {showClientSig && (
                  <SignatureRender
                    sig={doc.signatures.client}
                    defaultLabel={doc.client?.name || 'Cliente'}
                  />
                )}
              </section>
            )}

            <footer className="pdf-footer">
              <span>
                Documento gerado em {formatDateBR(doc.issueDate)}
                {effectiveCompany.tradeName ? ` • ${effectiveCompany.tradeName}` : ''}
              </span>
            </footer>
          </article>
        </div>
      </div>
    </div>
  );
}
