import React, { useState } from 'react';
import { Building2, Check, ImagePlus, Trash2, X } from 'lucide-react';
import { compressImageFile, DEFAULT_WARRANTY_TEXT } from '../utils/formatters.js';
import SignaturePad from './SignaturePad.jsx';

const ACCENT_COLORS = [
  { label: 'Azul Corporativo', value: '#1d4ed8' },
  { label: 'Grafite Executivo', value: '#1e293b' },
  { label: 'Verde Esmeralda', value: '#047857' },
  { label: 'Índigo', value: '#4338ca' },
  { label: 'Terracota', value: '#b45309' },
  { label: 'Vinho', value: '#9f1239' },
];

export default function CompanySettingsModal({ company, onSave, onClose }) {
  const [form, setForm] = useState({ ...company });
  const [logoError, setLogoError] = useState('');

  const update = (field, val) => {
    setForm((prev) => ({ ...prev, [field]: val }));
  };

  const handleLogoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setLogoError('');
    try {
      const dataUrl = await compressImageFile(file, {
        maxWidth: 500,
        maxHeight: 280,
        preserveAlpha: true,
      });
      update('logo', dataUrl);
    } catch (err) {
      setLogoError(err.message || 'Erro ao carregar a logo.');
    }
    e.target.value = '';
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave(form);
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Dados da Empresa">
      <div className="modal-card modal-lg">
        <div className="modal-header">
          <div className="modal-title-group">
            <Building2 size={20} />
            <div>
              <h2>Configurações da Empresa</h2>
              <p>Estes dados ficam salvos no dispositivo e preenchem seus documentos automaticamente.</p>
            </div>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Fechar">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="modal-body">
          <div className="settings-section">
            <h3>Logotipo & Identidade Visual</h3>
            <div className="logo-upload-row">
              <div className="logo-preview-box">
                {form.logo ? (
                  <img src={form.logo} alt="Logo da empresa" />
                ) : (
                  <span>Sem logo</span>
                )}
              </div>
              <div className="logo-actions">
                <label className="btn btn-secondary btn-sm upload-label">
                  <ImagePlus size={16} />
                  {form.logo ? 'Trocar Logo' : 'Enviar Logo'}
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/svg+xml"
                    hidden
                    onChange={handleLogoUpload}
                  />
                </label>
                {form.logo && (
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm danger-text"
                    onClick={() => update('logo', '')}
                  >
                    <Trash2 size={15} />
                    Remover
                  </button>
                )}
                <p className="field-help">
                  Formatos PNG, JPG ou WEBP. Fundo transparente recomendado.
                </p>
                {logoError && <p className="error-text">{logoError}</p>}
              </div>
            </div>

            <div className="field" style={{ marginTop: 14 }}>
              <label>Cor principal do PDF</label>
              <div className="color-swatches">
                {ACCENT_COLORS.map((c) => (
                  <button
                    key={c.value}
                    type="button"
                    title={c.label}
                    className={`color-swatch ${form.accentColor === c.value ? 'selected' : ''}`}
                    style={{ backgroundColor: c.value }}
                    onClick={() => update('accentColor', c.value)}
                  />
                ))}
                <input
                  type="color"
                  className="color-input"
                  value={form.accentColor || '#1d4ed8'}
                  onChange={(e) => update('accentColor', e.target.value)}
                  title="Escolher cor personalizada"
                />
              </div>
            </div>
          </div>

          <div className="settings-section">
            <h3>Informações Cadastrais</h3>
            <div className="form-grid">
              <div className="field">
                <label>Nome Fantasia / Empresa *</label>
                <input
                  type="text"
                  required
                  placeholder="Ex: TechFix Soluções"
                  value={form.tradeName || ''}
                  onChange={(e) => update('tradeName', e.target.value)}
                />
              </div>
              <div className="field">
                <label>Razão Social (opcional)</label>
                <input
                  type="text"
                  placeholder="Ex: TechFix Soluções Ltda"
                  value={form.name || ''}
                  onChange={(e) => update('name', e.target.value)}
                />
              </div>
              <div className="field">
                <label>CNPJ ou CPF</label>
                <input
                  type="text"
                  placeholder="00.000.000/0001-00"
                  value={form.document || ''}
                  onChange={(e) => update('document', e.target.value)}
                />
              </div>
              <div className="field">
                <label>Insc. Estadual / Municipal (opcional)</label>
                <input
                  type="text"
                  placeholder="Opcional"
                  value={form.stateRegistration || ''}
                  onChange={(e) => update('stateRegistration', e.target.value)}
                />
              </div>
              <div className="field">
                <label>Telefone / WhatsApp</label>
                <input
                  type="text"
                  placeholder="(11) 99999-9999"
                  value={form.phone || ''}
                  onChange={(e) => update('phone', e.target.value)}
                />
              </div>
              <div className="field">
                <label>E-mail</label>
                <input
                  type="email"
                  placeholder="contato@empresa.com.br"
                  value={form.email || ''}
                  onChange={(e) => update('email', e.target.value)}
                />
              </div>
              <div className="field">
                <label>Cidade / UF</label>
                <input
                  type="text"
                  placeholder="Ex: São Paulo - SP"
                  value={form.city || ''}
                  onChange={(e) => update('city', e.target.value)}
                />
              </div>
              <div className="field">
                <label>Site ou Instagram (opcional)</label>
                <input
                  type="text"
                  placeholder="www.suaempresa.com.br"
                  value={form.website || ''}
                  onChange={(e) => update('website', e.target.value)}
                />
              </div>
              <div className="field full-span">
                <label>Endereço Completo</label>
                <input
                  type="text"
                  placeholder="Rua, número, bairro, CEP"
                  value={form.address || ''}
                  onChange={(e) => update('address', e.target.value)}
                />
              </div>
            </div>
          </div>

          <div className="settings-section">
            <h3>Termo de Garantia Padrão</h3>
            <div className="form-grid">
              <div className="field">
                <label>Prazo padrão de garantia</label>
                <input
                  type="text"
                  placeholder="Ex: 90 dias"
                  value={form.defaultWarrantyDays || ''}
                  onChange={(e) => update('defaultWarrantyDays', e.target.value)}
                />
              </div>
              <div className="field full-span">
                <div className="label-row">
                  <label>Texto padrão da garantia</label>
                  <button
                    type="button"
                    className="link-btn"
                    onClick={() => update('defaultWarrantyTerm', DEFAULT_WARRANTY_TEXT)}
                  >
                    Restaurar texto padrão
                  </button>
                </div>
                <textarea
                  rows={3}
                  value={form.defaultWarrantyTerm || ''}
                  onChange={(e) => update('defaultWarrantyTerm', e.target.value)}
                />
              </div>
            </div>
          </div>

          <div className="settings-section">
            <h3>Assinatura Padrão do Prestador</h3>
            <SignaturePad
              label="Assinatura da Empresa / Técnico"
              value={form.defaultProviderSignature}
              onChange={(sig) => update('defaultProviderSignature', sig)}
            />
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-ghost" onClick={onClose}>
              Cancelar
            </button>
            <button type="submit" className="btn btn-primary">
              <Check size={16} />
              Salvar Configurações
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
