import React, { useEffect, useRef, useState } from 'react';
import { Eraser, EyeOff, PenTool, Printer, Type, Upload } from 'lucide-react';
import { compressImageFile } from '../utils/formatters.js';

const MODES = [
  { id: 'none', label: 'Não incluir', icon: EyeOff },
  { id: 'blank', label: 'Linha p/ imprimir', icon: Printer },
  { id: 'typed', label: 'Digitar', icon: Type },
  { id: 'drawn', label: 'Assinar online', icon: PenTool },
];

export default function SignaturePad({
  label,
  value,
  onChange,
  allowNone = true,
  extraAction = null,
}) {
  const sig = value || {
    mode: 'blank',
    typedName: '',
    typedRole: '',
    signerDoc: '',
    imageData: '',
  };

  const canvasRef = useRef(null);
  const isDrawingRef = useRef(false);
  const [uploadError, setUploadError] = useState('');

  const modes = allowNone ? MODES : MODES.filter((m) => m.id !== 'none');

  const updateField = (patch) => {
    onChange({ ...sig, ...patch });
  };

  // Initialize / redraw canvas when entering drawn mode or when imageData changes externally
  useEffect(() => {
    if (sig.mode !== 'drawn') return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const dpr = window.devicePixelRatio || 1;
    const width = 460;
    const height = 150;
    canvas.width = width * dpr;
    canvas.height = height * dpr;

    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = '#0f172a';

    if (sig.imageData) {
      const img = new Image();
      img.onload = () => {
        ctx.clearRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
      };
      img.src = sig.imageData;
    }
  }, [sig.mode]);

  const getPointerPos = (e) => {
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const scaleX = 460 / rect.width;
    const scaleY = 150 / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const handlePointerDown = (e) => {
    e.preventDefault();
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.setPointerCapture?.(e.pointerId);
    const ctx = canvas.getContext('2d');
    const pos = getPointerPos(e);
    ctx.beginPath();
    ctx.moveTo(pos.x, pos.y);
    isDrawingRef.current = true;
  };

  const handlePointerMove = (e) => {
    if (!isDrawingRef.current) return;
    e.preventDefault();
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const pos = getPointerPos(e);
    ctx.lineTo(pos.x, pos.y);
    ctx.stroke();
  };

  const handlePointerUp = () => {
    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dataUrl = canvas.toDataURL('image/png');
    updateField({ imageData: dataUrl });
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    updateField({ imageData: '' });
  };

  const handleUploadSignature = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError('');
    try {
      const dataUrl = await compressImageFile(file, {
        maxWidth: 600,
        maxHeight: 220,
        preserveAlpha: true,
      });
      updateField({ mode: 'drawn', imageData: dataUrl });
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        const img = new Image();
        img.onload = () => {
          ctx.clearRect(0, 0, 460, 150);
          const ratio = Math.min(440 / img.width, 130 / img.height, 1);
          const w = img.width * ratio;
          const h = img.height * ratio;
          ctx.drawImage(img, (460 - w) / 2, (150 - h) / 2, w, h);
        };
        img.src = dataUrl;
      }
    } catch (err) {
      setUploadError(err.message || 'Erro ao carregar assinatura.');
    }
    e.target.value = '';
  };

  return (
    <div className="sig-box">
      <div className="sig-box-header">
        <span className="sig-box-title">{label}</span>
        {extraAction}
      </div>

      <div className="sig-mode-pills" role="tablist" aria-label={`Modo de ${label}`}>
        {modes.map((m) => {
          const Icon = m.icon;
          const active = sig.mode === m.id;
          return (
            <button
              key={m.id}
              type="button"
              className={`sig-pill ${active ? 'active' : ''}`}
              onClick={() => updateField({ mode: m.id })}
            >
              <Icon size={14} />
              <span>{m.label}</span>
            </button>
          );
        })}
      </div>

      {sig.mode === 'none' && (
        <p className="sig-hint">
          Este bloco de assinatura será omitido no PDF gerado.
        </p>
      )}

      {sig.mode === 'blank' && (
        <div className="sig-fields-grid">
          <p className="sig-hint full-span">
            Será exibida uma linha em branco no documento para assinatura manual após a impressão.
          </p>
          <div className="field">
            <label>Nome abaixo da linha (opcional)</label>
            <input
              type="text"
              placeholder="Ex: João da Silva"
              value={sig.typedName || ''}
              onChange={(e) => updateField({ typedName: e.target.value })}
            />
          </div>
          <div className="field">
            <label>Cargo / Função (opcional)</label>
            <input
              type="text"
              placeholder="Ex: Técnico Responsável"
              value={sig.typedRole || ''}
              onChange={(e) => updateField({ typedRole: e.target.value })}
            />
          </div>
        </div>
      )}

      {sig.mode === 'typed' && (
        <div className="sig-fields-grid">
          <div className="field full-span">
            <label>Nome da assinatura digitada</label>
            <input
              type="text"
              placeholder="Digite o nome completo para gerar a assinatura"
              value={sig.typedName || ''}
              onChange={(e) => updateField({ typedName: e.target.value })}
            />
          </div>
          <div className="field">
            <label>Cargo / Função (opcional)</label>
            <input
              type="text"
              placeholder="Ex: Diretor / Cliente"
              value={sig.typedRole || ''}
              onChange={(e) => updateField({ typedRole: e.target.value })}
            />
          </div>
          <div className="field">
            <label>CPF / Registro (opcional)</label>
            <input
              type="text"
              placeholder="Ex: CPF 000.000.000-00"
              value={sig.signerDoc || ''}
              onChange={(e) => updateField({ signerDoc: e.target.value })}
            />
          </div>
          {sig.typedName && (
            <div className="sig-typed-preview full-span">
              <span className="sig-cursive">{sig.typedName}</span>
            </div>
          )}
        </div>
      )}

      {sig.mode === 'drawn' && (
        <div className="sig-drawn-area">
          <div className="sig-canvas-wrap">
            <canvas
              ref={canvasRef}
              className="sig-canvas"
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
            />
            {!sig.imageData && (
              <span className="sig-canvas-placeholder">
                Desenhe sua assinatura aqui (mouse ou dedo)
              </span>
            )}
          </div>

          <div className="sig-canvas-actions">
            <button type="button" className="btn btn-ghost btn-sm" onClick={clearCanvas}>
              <Eraser size={14} />
              Limpar
            </button>
            <label className="btn btn-ghost btn-sm upload-label">
              <Upload size={14} />
              Enviar imagem
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                hidden
                onChange={handleUploadSignature}
              />
            </label>
          </div>
          {uploadError && <p className="error-text">{uploadError}</p>}

          <div className="sig-fields-grid">
            <div className="field">
              <label>Nome legível (opcional)</label>
              <input
                type="text"
                placeholder="Nome completo"
                value={sig.typedName || ''}
                onChange={(e) => updateField({ typedName: e.target.value })}
              />
            </div>
            <div className="field">
              <label>Cargo / CPF (opcional)</label>
              <input
                type="text"
                placeholder="Ex: Técnico • CPF ..."
                value={sig.typedRole || ''}
                onChange={(e) => updateField({ typedRole: e.target.value })}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
