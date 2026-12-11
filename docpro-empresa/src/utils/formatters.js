export const DOCUMENT_TYPES = {
  orcamento: {
    id: 'orcamento',
    label: 'Orçamento',
    shortLabel: 'Orçamento',
    prefix: 'ORC',
    title: 'ORÇAMENTO DE SERVIÇOS E PRODUTOS',
    statuses: ['Em aberto', 'Enviado', 'Aprovado', 'Recusado', 'Expirado'],
  },
  recibo: {
    id: 'recibo',
    label: 'Recibo',
    shortLabel: 'Recibo',
    prefix: 'REC',
    title: 'RECIBO DE PAGAMENTO',
    statuses: ['Pago', 'Pagamento Parcial', 'Aguardando compensação'],
  },
  os: {
    id: 'os',
    label: 'Ordem de Serviço',
    shortLabel: 'O.S.',
    prefix: 'OS',
    title: 'ORDEM DE SERVIÇO',
    statuses: [
      'Aberta',
      'Em análise',
      'Aguardando aprovação',
      'Em execução',
      'Concluída',
      'Entregue',
    ],
  },
  laudo: {
    id: 'laudo',
    label: 'Laudo Técnico',
    shortLabel: 'Laudo',
    prefix: 'LAU',
    title: 'LAUDO TÉCNICO DE AVALIAÇÃO',
    statuses: ['Em elaboração', 'Finalizado', 'Entregue ao cliente'],
  },
};

export const PAYMENT_METHODS = [
  'PIX',
  'Dinheiro',
  'Cartão de Crédito',
  'Cartão de Débito',
  'Transferência Bancária (TED/DOC)',
  'Boleto Bancário',
  'A combinar',
];

export const DEFAULT_WARRANTY_TEXT =
  'Garantia válida pelo prazo informado acima para os serviços executados e/ou peças substituídas, contada a partir da data de entrega ou conclusão. A garantia cobre exclusivamente defeitos de fabricação ou falhas decorrentes do serviço prestado, não cobrindo mau uso, quedas, umidade, oscilações elétricas, violação de lacres ou intervenção de terceiros não autorizados.';

export function getTodayISO() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysISO(baseDateISO, days) {
  const date = baseDateISO ? new Date(`${baseDateISO}T12:00:00`) : new Date();
  date.setDate(date.getDate() + days);
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatDateBR(dateStr) {
  if (!dateStr) return '—';
  const parts = String(dateStr).split('-');
  if (parts.length !== 3) return dateStr;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export function parseNumber(value) {
  if (typeof value === 'number') return Number.isFinite(value) ? value : 0;
  if (!value) return 0;
  const normalized = String(value).replace(/\s/g, '').replace(',', '.');
  const parsed = Number.parseFloat(normalized);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function formatCurrency(value) {
  const num = parseNumber(value);
  return num.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });
}

export function calculateDocumentTotals(doc) {
  const items = Array.isArray(doc?.items) ? doc.items : [];
  const itemsSubtotal = items.reduce((sum, item) => {
    const qty = parseNumber(item.quantity);
    const unit = parseNumber(item.unitPrice);
    return sum + qty * unit;
  }, 0);

  const baseAmount =
    doc?.type === 'recibo' && items.length === 0
      ? parseNumber(doc.receiptAmount)
      : itemsSubtotal;

  const discount = parseNumber(doc?.discount);
  const addition = parseNumber(doc?.addition);
  const total = Math.max(0, baseAmount - discount + addition);

  return {
    itemsSubtotal,
    baseAmount,
    discount,
    addition,
    total,
  };
}

export function valorPorExtenso(valor) {
  const num = parseNumber(valor);
  if (num <= 0) return 'zero reais';

  const unidades = [
    '',
    'um',
    'dois',
    'três',
    'quatro',
    'cinco',
    'seis',
    'sete',
    'oito',
    'nove',
  ];
  const especiais = [
    'dez',
    'onze',
    'doze',
    'treze',
    'quatorze',
    'quinze',
    'dezesseis',
    'dezessete',
    'dezoito',
    'dezenove',
  ];
  const dezenas = [
    '',
    '',
    'vinte',
    'trinta',
    'quarenta',
    'cinquenta',
    'sessenta',
    'setenta',
    'oitenta',
    'noventa',
  ];
  const centenas = [
    '',
    'cento',
    'duzentos',
    'trezentos',
    'quatrocentos',
    'quinhentos',
    'seiscentos',
    'setecentos',
    'oitocentos',
    'novecentos',
  ];

  function grupoExtenso(n) {
    if (n === 0) return '';
    if (n === 100) return 'cem';
    const c = Math.floor(n / 100);
    const d = Math.floor((n % 100) / 10);
    const u = n % 10;
    const parts = [];
    if (c > 0) parts.push(centenas[c]);
    if (d === 1) {
      parts.push(especiais[u]);
    } else {
      if (d > 1) parts.push(dezenas[d]);
      if (u > 0) parts.push(unidades[u]);
    }
    return parts.join(' e ');
  }

  const inteiro = Math.floor(num);
  const centavos = Math.round((num - inteiro) * 100);

  const escalas = [
    ['', ''],
    ['mil', 'mil'],
    ['milhão', 'milhões'],
    ['bilhão', 'bilhões'],
  ];

  let restante = inteiro;
  const grupos = [];
  let idx = 0;

  while (restante > 0 && idx < escalas.length) {
    const g = restante % 1000;
    if (g > 0) {
      let texto = grupoExtenso(g);
      if (idx === 1 && g === 1) {
        texto = 'mil';
      } else if (idx > 0) {
        texto += ` ${g === 1 ? escalas[idx][0] : escalas[idx][1]}`;
      }
      grupos.unshift(texto);
    }
    restante = Math.floor(restante / 1000);
    idx += 1;
  }

  let textoInteiro = '';
  if (inteiro > 0) {
    textoInteiro = grupos.join(', ');
    if (inteiro === 1) {
      textoInteiro += ' real';
    } else if (inteiro % 1000000 === 0) {
      textoInteiro += ' de reais';
    } else {
      textoInteiro += ' reais';
    }
  }

  let textoCentavos = '';
  if (centavos > 0) {
    textoCentavos = `${grupoExtenso(centavos)} ${centavos === 1 ? 'centavo' : 'centavos'}`;
  }

  if (textoInteiro && textoCentavos) return `${textoInteiro} e ${textoCentavos}`;
  return textoInteiro || textoCentavos || 'zero reais';
}

export function compressImageFile(file, { maxWidth = 960, maxHeight = 960, quality = 0.82, preserveAlpha = false } = {}) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Não foi possível ler a imagem.'));
    reader.onload = (event) => {
      const img = new Image();
      img.onerror = () => reject(new Error('Arquivo de imagem inválido.'));
      img.onload = () => {
        let { width, height } = img;
        const ratio = Math.min(maxWidth / width, maxHeight / height, 1);
        width = Math.round(width * ratio);
        height = Math.round(height * ratio);

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);

        const isPng = preserveAlpha || file.type === 'image/png';
        const mimeType = isPng ? 'image/png' : 'image/jpeg';
        resolve(canvas.toDataURL(mimeType, quality));
      };
      img.src = event.target.result;
    };
    reader.readAsDataURL(file);
  });
}

export function sanitizeFilename(name) {
  return String(name || 'documento')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}
