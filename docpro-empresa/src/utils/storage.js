import {
  DEFAULT_WARRANTY_TEXT,
  DOCUMENT_TYPES,
  addDaysISO,
  getTodayISO,
} from './formatters.js';

const KEYS = {
  COMPANY: 'docpro_company_v1',
  DOCUMENTS: 'docpro_documents_v1',
  CLIENTS: 'docpro_clients_v1',
  COUNTERS: 'docpro_counters_v1',
};

export const DEFAULT_COMPANY = {
  name: '',
  tradeName: '',
  document: '',
  stateRegistration: '',
  phone: '',
  email: '',
  website: '',
  address: '',
  city: '',
  logo: '',
  accentColor: '#1d4ed8',
  defaultWarrantyTerm: DEFAULT_WARRANTY_TEXT,
  defaultWarrantyDays: '90 dias',
  defaultProviderSignature: {
    mode: 'none',
    typedName: '',
    typedRole: '',
    imageData: '',
    signerDoc: '',
  },
};

export function createEmptySignature(roleLabel = '') {
  return {
    mode: 'blank', // 'none' | 'blank' | 'typed' | 'drawn'
    typedName: '',
    typedRole: roleLabel,
    signerDoc: '',
    imageData: '',
  };
}

export function loadCompany() {
  try {
    const raw = localStorage.getItem(KEYS.COMPANY);
    if (!raw) return { ...DEFAULT_COMPANY };
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_COMPANY,
      ...parsed,
      defaultProviderSignature: {
        ...DEFAULT_COMPANY.defaultProviderSignature,
        ...(parsed.defaultProviderSignature || {}),
      },
    };
  } catch {
    return { ...DEFAULT_COMPANY };
  }
}

export function saveCompany(company) {
  localStorage.setItem(KEYS.COMPANY, JSON.stringify(company));
}

export function loadCounters() {
  try {
    const raw = localStorage.getItem(KEYS.COUNTERS);
    return raw
      ? JSON.parse(raw)
      : { orcamento: 1, recibo: 1, os: 1, laudo: 1 };
  } catch {
    return { orcamento: 1, recibo: 1, os: 1, laudo: 1 };
  }
}

export function getNextDocNumber(type) {
  const counters = loadCounters();
  const num = counters[type] || 1;
  const prefix = DOCUMENT_TYPES[type]?.prefix || 'DOC';
  const year = new Date().getFullYear();
  return `${prefix}-${year}-${String(num).padStart(3, '0')}`;
}

export function bumpDocCounter(type) {
  const counters = loadCounters();
  counters[type] = (counters[type] || 1) + 1;
  localStorage.setItem(KEYS.COUNTERS, JSON.stringify(counters));
}

export function loadDocuments() {
  try {
    const raw = localStorage.getItem(KEYS.DOCUMENTS);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveDocumentToHistory(doc) {
  const list = loadDocuments();
  const now = new Date().toISOString();
  const existingIdx = list.findIndex((item) => item.id === doc.id);
  const record = {
    ...doc,
    updatedAt: now,
    createdAt: doc.createdAt || now,
  };

  if (existingIdx >= 0) {
    list[existingIdx] = record;
  } else {
    list.unshift(record);
    bumpDocCounter(doc.type);
  }

  localStorage.setItem(KEYS.DOCUMENTS, JSON.stringify(list));

  // Auto-save client to quick-pick directory if name is provided
  if (doc.client?.name?.trim()) {
    upsertClient(doc.client);
  }

  return record;
}

export function deleteDocumentFromHistory(id) {
  const list = loadDocuments().filter((item) => item.id !== id);
  localStorage.setItem(KEYS.DOCUMENTS, JSON.stringify(list));
  return list;
}

export function loadClients() {
  try {
    const raw = localStorage.getItem(KEYS.CLIENTS);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function upsertClient(client) {
  if (!client?.name?.trim()) return;
  const clients = loadClients();
  const key = (client.document || client.name).trim().toLowerCase();
  const idx = clients.findIndex(
    (c) => (c.document || c.name).trim().toLowerCase() === key
  );
  const cleanClient = {
    id: idx >= 0 ? clients[idx].id : `cli_${Date.now()}`,
    name: client.name.trim(),
    document: client.document || '',
    phone: client.phone || '',
    email: client.email || '',
    address: client.address || '',
  };
  if (idx >= 0) {
    clients[idx] = cleanClient;
  } else {
    clients.unshift(cleanClient);
  }
  localStorage.setItem(KEYS.CLIENTS, JSON.stringify(clients.slice(0, 50)));
}

export function createNewDocument(type = 'orcamento', company = loadCompany()) {
  const today = getTodayISO();
  const docType = DOCUMENT_TYPES[type] ? type : 'orcamento';
  const defaultStatus = DOCUMENT_TYPES[docType].statuses[0];

  const hasSavedSig =
    company?.defaultProviderSignature?.mode &&
    company.defaultProviderSignature.mode !== 'none';

  return {
    id: `doc_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    type: docType,
    number: getNextDocNumber(docType),
    issueDate: today,
    dueDate: docType === 'orcamento' ? addDaysISO(today, 15) : '',
    executionDeadline: docType === 'orcamento' ? 'A combinar após aprovação' : '',
    status: defaultStatus,
    companySnapshot: { ...company },
    client: {
      name: '',
      document: '',
      phone: '',
      email: '',
      address: '',
    },
    equipment: {
      name: '',
      brand: '',
      model: '',
      serialNumber: '',
      patrimony: '',
      accessories: '',
      reportedIssue: '',
      diagnosis: '',
      servicesPerformed: '',
      conclusion: '',
      recommendations: '',
      technicianName: '',
      technicianRegistry: '',
      entryDate: today,
      exitDate: '',
    },
    photos: [],
    items:
      docType === 'recibo'
        ? []
        : [
            {
              id: `item_${Date.now()}`,
              description: '',
              unit: 'un',
              quantity: 1,
              unitPrice: 0,
            },
          ],
    receiptAmount: 0,
    receiptAmountWords: '',
    receiptReference: '',
    paymentMethod: 'PIX',
    paymentConditions: '',
    discount: 0,
    addition: 0,
    warranty: {
      enabled: docType === 'orcamento' || docType === 'os',
      duration: company?.defaultWarrantyDays || '90 dias',
      terms: company?.defaultWarrantyTerm || DEFAULT_WARRANTY_TEXT,
    },
    notes: '',
    signatures: {
      provider: hasSavedSig
        ? { ...company.defaultProviderSignature }
        : createEmptySignature('Prestador de Serviço / Técnico'),
      client: createEmptySignature('Cliente / Responsável'),
    },
  };
}
