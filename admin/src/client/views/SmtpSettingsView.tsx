import React, { useState, useEffect, useCallback } from 'react';
import {
  Mail, Save, CheckCircle, XCircle, RefreshCw, Eye, EyeOff,
  Send, Server, Shield, ChevronDown, ChevronUp, AlertCircle, Clock,
  FileText, Check, HelpCircle, Code2, RotateCcw, Plus, Trash2
} from 'lucide-react';
import { UiLanguage } from '../types';
import { BBCodeEditor, bbcodeToHtml } from '../components/BBCodeEditor';

interface SmtpSettingsViewProps { uiLang: UiLanguage; }

interface AccountSmtpConfig {
  host?: string;
  port?: string;
  secure?: boolean;
  user?: string;
  password?: string;
  from_name?: string;
  from_email?: string;
  enabled?: boolean;
  has_password?: boolean;
}

interface SmtpForm {
  host: string;
  port: string;
  secure: boolean;
  user: string;
  password: string;
  from_name: string;
  from_email: string;
  notify_email: string;
  enabled: boolean;
  rfq_email: string;
  producer_email: string;
  contact_email: string;
  info_email: string;
  akbar_email: string;
  sales_email: string;
  export_email: string;
  sourcing_email: string;
  logistics_email: string;
  procurement_email: string;
  partnerships_email: string;
  support_email: string;
  finance_email: string;
  ahmed_email: string;
  email_routes?: Record<string, AccountSmtpConfig>;
}

interface EmailLog {
  id: string;
  created_at: string;
  recipient: string;
  subject: string;
  status: 'sent' | 'failed' | 'skipped';
  error_message?: string | null;
}

const EMPTY_FORM: SmtpForm = {
  host: 'mail.azexbuy.com',
  port: '465',
  secure: true,
  user: 'info@azexbuy.com',
  password: '',
  from_name: 'AZEXBUY',
  from_email: 'info@azexbuy.com',
  notify_email: 'info@azexbuy.com',
  enabled: false,
  rfq_email: 'procurement@azexbuy.com',
  producer_email: 'export@azexbuy.com',
  contact_email: 'info@azexbuy.com',
  info_email: 'info@azexbuy.com',
  akbar_email: 'akbar@azexbuy.com',
  sales_email: 'sales@azexbuy.com',
  export_email: 'export@azexbuy.com',
  sourcing_email: 'sourcing@azexbuy.com',
  logistics_email: 'logistics@azexbuy.com',
  procurement_email: 'procurement@azexbuy.com',
  partnerships_email: 'partnerships@azexbuy.com',
  support_email: 'support@azexbuy.com',
  finance_email: 'finance@azexbuy.com',
  ahmed_email: 'ahmed@azexbuy.com',
  email_routes: {},
};

const PRESETS = [
  { label: 'Gmail', host: 'smtp.gmail.com', port: '587', secure: false },
  { label: 'Outlook / 365', host: 'smtp.office365.com', port: '587', secure: false },
  { label: 'Yandex', host: 'smtp.yandex.com', port: '465', secure: true },
  { label: 'Zoho', host: 'smtp.zoho.com', port: '587', secure: false },
  { label: 'Webmail / cPanel', host: 'mail.azexbuy.com', port: '465', secure: true },
  { label: 'SendGrid', host: 'smtp.sendgrid.net', port: '587', secure: false },
];

const DEPARTMENTS = [
  { key: 'info_email', email: 'info@azexbuy.com', title: 'Ümumi Müraciətlər & Desk' },
  { key: 'procurement_email', email: 'procurement@azexbuy.com', title: 'Alıcı RFQ & Tədarük' },
  { key: 'export_email', email: 'export@azexbuy.com', title: 'İxracat & İstehsalçılar' },
  { key: 'sales_email', email: 'sales@azexbuy.com', title: 'Satış & Yeni Müqavilələr' },
  { key: 'logistics_email', email: 'logistics@azexbuy.com', title: 'Daşınma & Orta Dəhliz' },
  { key: 'sourcing_email', email: 'sourcing@azexbuy.com', title: 'Təchizatçı Sourcing' },
  { key: 'partnerships_email', email: 'partnerships@azexbuy.com', title: 'Qlobal Tərəfdaşlıq' },
  { key: 'support_email', email: 'support@azexbuy.com', title: 'Müştəri Dəstəyi' },
  { key: 'finance_email', email: 'finance@azexbuy.com', title: 'Maliyyə & Hesablaşma' },
  { key: 'akbar_email', email: 'akbar@azexbuy.com', title: 'Akbar (Şəxsi İş Poçtu)' },
  { key: 'ahmed_email', email: 'ahmed@azexbuy.com', title: 'Ahmed (Əməliyyatlar)' },
];

interface TemplateVarDef {
  key: string;
  label: string;
}

const TEMPLATE_META: Record<string, { title: string; routeField: keyof SmtpForm; vars: TemplateVarDef[]; sample: Record<string, string> }> = {
  rfq: {
    title: 'Alıcı RFQ',
    routeField: 'rfq_email',
    vars: [
      { key: 'id', label: 'Sifariş ID' },
      { key: 'buyerCompany', label: 'Şirkət' },
      { key: 'country', label: 'Ölkə' },
      { key: 'contactName', label: 'Əlaqə Şəxsi' },
      { key: 'email', label: 'E-poçt' },
      { key: 'incoterm', label: 'İnkoterm' },
      { key: 'destinationPort', label: 'Liman' },
      { key: 'items', label: 'Məhsullar' },
      { key: 'notes', label: 'Qeydlər' },
    ],
    sample: {
      id: 'RFQ-2026-1042',
      buyerCompany: 'Nordic Trade GmbH',
      country: 'Germany',
      contactName: 'Markus Weber',
      email: 'm.weber@nordictrade.de',
      incoterm: 'FOB',
      destinationPort: 'Hamburg Port',
      items: '• Pomegranate Concentrate — 20 MT (HS: 200989)\n• Hazelnut Kernels — 15 MT (HS: 080222)',
      notes: 'Need SGS quality certificate before loading.',
    },
  },
  producer: {
    title: 'İstehsalçı Qeydiyyatı',
    routeField: 'producer_email',
    vars: [
      { key: 'id', label: 'Qeydiyyat ID' },
      { key: 'companyName', label: 'Şirkət' },
      { key: 'voenTin', label: 'VÖEN' },
      { key: 'contactPerson', label: 'Əlaqə Şəxsi' },
      { key: 'email', label: 'E-poçt' },
      { key: 'productName', label: 'Məhsul' },
      { key: 'hsCode', label: 'HS Kod' },
      { key: 'monthlyCapacity', label: 'Aylıq Həcm' },
      { key: 'certs', label: 'Sertifikatlar' },
      { key: 'markets', label: 'Bazarlar' },
      { key: 'outsourcedDesk', label: 'İxrac Masası' },
    ],
    sample: {
      id: 'PRD-2026-0815',
      companyName: 'Ganja Agro Export MMC',
      voenTin: '1405928311',
      contactPerson: 'Elvin Məmmədov',
      email: 'export@ganjaagro.az',
      productName: 'Fresh Pomegranates',
      hsCode: '081090',
      monthlyCapacity: '60 Metric Tons',
      certs: 'ISO 22000, GlobalG.A.P',
      markets: 'EU, Gulf Countries',
      outsourcedDesk: 'Bəli',
    },
  },
  service: {
    title: 'Xidmət Müraciəti',
    routeField: 'export_email',
    vars: [
      { key: 'id', label: 'Müraciət ID' },
      { key: 'fullName', label: 'Ad Soyad' },
      { key: 'company', label: 'Şirkət' },
      { key: 'country', label: 'Ölkə' },
      { key: 'email', label: 'E-poçt' },
      { key: 'phone', label: 'Telefon' },
      { key: 'services', label: 'Xidmətlər' },
      { key: 'details', label: 'Əlavə Məlumat' },
    ],
    sample: {
      id: 'SVC-2026-0309',
      fullName: 'Leyla Həsənova',
      company: 'Caspian Foods LLC',
      country: 'Azerbaijan',
      email: 'leyla@caspianfoods.az',
      phone: '+994 50 321 44 55',
      services: 'Export Readiness Audit, Global Buyer Matching',
      details: 'Looking to enter UAE and Saudi retail chains in Q2.',
    },
  },
  contact: {
    title: 'Əlaqə Formu',
    routeField: 'contact_email',
    vars: [
      { key: 'id', label: 'Mesaj ID' },
      { key: 'fullName', label: 'Ad Soyad' },
      { key: 'organization', label: 'Şirkət' },
      { key: 'email', label: 'E-poçt' },
      { key: 'inquiryType', label: 'Mövzu' },
      { key: 'targetRecipient', label: 'Qəbul Edən' },
      { key: 'message', label: 'Mesaj' },
    ],
    sample: {
      id: 'CNT-2026-0512',
      fullName: 'David Miller',
      organization: 'EuroFood Partners',
      email: 'd.miller@eurofood.eu',
      inquiryType: 'Buyer Sourcing Inquiry',
      targetRecipient: 'info@azexbuy.com',
      message: 'Please connect us with verified Azerbaijani tomato paste producers.',
    },
  },
};

export const SmtpSettingsView: React.FC<SmtpSettingsViewProps> = () => {
  const [activeSubTab, setActiveSubTab] = useState<'smtp' | 'templates'>('smtp');
  const [form, setForm] = useState<SmtpForm>({ ...EMPTY_FORM });
  const [hasStoredPassword, setHasStoredPassword] = useState(false);
  const [showPw, setShowPw] = useState(false);

  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const [testing, setTesting] = useState(false);
  const [testMsg, setTestMsg] = useState<{ ok: boolean; msg: string } | null>(null);
  const [testTo, setTestTo] = useState('');
  const [testFrom, setTestFrom] = useState('info@azexbuy.com');

  const [loading, setLoading] = useState(true);
  const [logs, setLogs] = useState<EmailLog[]>([]);
  const [loadingLogs, setLoadingLogs] = useState(false);

  // Mail Template Editor state
  const [templates, setTemplates] = useState<Record<string, { label: string; subject: string; body: string }>>({});
  const [defaultTemplates, setDefaultTemplates] = useState<Record<string, { label: string; subject: string; body: string }>>({});
  const [activeTemplateKey, setActiveTemplateKey] = useState<'rfq' | 'producer' | 'service' | 'contact'>('rfq');
  const [savingTemplates, setSavingTemplates] = useState(false);
  const [templateMsg, setTemplateMsg] = useState<{ ok: boolean; msg: string } | null>(null);
  const [testingTemplate, setTestingTemplate] = useState(false);

  // Per-account customization accordion & dynamic email list
  const [accounts, setAccounts] = useState<Array<{ key: string; email: string; title: string }>>(() => [...DEPARTMENTS]);
  const [showAddEmail, setShowAddEmail] = useState(false);
  const [newAccTitle, setNewAccTitle] = useState('');
  const [newAccEmail, setNewAccEmail] = useState('');
  const [newAccPass, setNewAccPass] = useState('');
  const [expandedAcc, setExpandedAcc] = useState<string | null>(null);
  const [showAccPw, setShowAccPw] = useState<Record<string, boolean>>({});
  const [showServerConfig, setShowServerConfig] = useState(false);

  const getToken = () =>
    (typeof window !== 'undefined'
      ? localStorage.getItem('octotech_admin_jwt') ||
        sessionStorage.getItem('octotech_admin_jwt') ||
        localStorage.getItem('azexbuy_admin_token')
      : '') || '';

  const authH = useCallback(() => {
    const t = getToken();
    return {
      'Content-Type': 'application/json',
      ...(t ? { Authorization: `Bearer ${t}` } : {}),
    };
  }, []);

  // Fetch settings & logs
  const fetchSettings = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await fetch('/api/smtp-settings', { headers: authH() });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const d = await res.json();
      if (d && !d.error) {
        setHasStoredPassword(Boolean(d.password));
        setForm({
          host: d.host || 'mail.azexbuy.com',
          port: String(d.port || 465),
          secure: d.host ? Boolean(d.secure) : true,
          user: d.user || 'info@azexbuy.com',
          password: d.password || '',
          from_name: d.from_name || 'AZEXBUY',
          from_email: d.from_email || d.user || 'info@azexbuy.com',
          notify_email: d.notify_email || 'info@azexbuy.com',
          enabled: Boolean(d.enabled),
          rfq_email: d.rfq_email || 'procurement@azexbuy.com',
          producer_email: d.producer_email || 'export@azexbuy.com',
          contact_email: d.contact_email || 'info@azexbuy.com',
          info_email: d.info_email || 'info@azexbuy.com',
          akbar_email: d.akbar_email || 'akbar@azexbuy.com',
          sales_email: d.sales_email || 'sales@azexbuy.com',
          export_email: d.export_email || 'export@azexbuy.com',
          sourcing_email: d.sourcing_email || 'sourcing@azexbuy.com',
          logistics_email: d.logistics_email || 'logistics@azexbuy.com',
          procurement_email: d.procurement_email || 'procurement@azexbuy.com',
          partnerships_email: d.partnerships_email || 'partnerships@azexbuy.com',
          support_email: d.support_email || 'support@azexbuy.com',
          finance_email: d.finance_email || 'finance@azexbuy.com',
          ahmed_email: d.ahmed_email || 'ahmed@azexbuy.com',
          email_routes: d.email_routes || {},
        });
        const savedList = (d.email_routes as any)?.__accounts?.items;
        if (Array.isArray(savedList) && savedList.length > 0) {
          setAccounts(savedList);
        }
        if (d.notify_email) {
          setTestTo(prev => prev || d.notify_email);
        }
      }
    } catch (err: any) {
      console.error('[SMTP Settings Load Error]:', err);
      setErrorMsg('SMTP ayarları yüklənə bilmədi: ' + (err?.message || 'Server xətası'));
    } finally {
      setLoading(false);
    }
  }, [authH]);

  const fetchEmailLogs = useCallback(async () => {
    setLoadingLogs(true);
    try {
      const res = await fetch('/api/email-logs', { headers: authH() });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data)) setLogs(data);
      }
    } catch (e) {
      console.error('[Email Logs Load Error]:', e);
    } finally {
      setLoadingLogs(false);
    }
  }, [authH]);

  const fetchTemplates = useCallback(async () => {
    try {
      const res = await fetch('/api/email-templates', { headers: authH() });
      if (res.ok) {
        const data = await res.json();
        if (data?.templates) setTemplates(data.templates);
        if (data?.defaults) setDefaultTemplates(data.defaults);
      }
    } catch (e) {
      console.error('[Email Templates Load Error]:', e);
    }
  }, [authH]);

  useEffect(() => {
    fetchSettings();
    fetchEmailLogs();
    fetchTemplates();
  }, [fetchSettings, fetchEmailLogs, fetchTemplates]);

  const handleSaveTemplates = async () => {
    setSavingTemplates(true);
    setTemplateMsg(null);
    try {
      const res = await fetch('/api/email-templates', {
        method: 'PUT',
        headers: authH(),
        body: JSON.stringify({ templates }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        if (data.templates) setTemplates(data.templates);
        setTemplateMsg({ ok: true, msg: 'Mail şablonları uğurla yadda saxlanıldı!' });
        setTimeout(() => setTemplateMsg(null), 4000);
      } else {
        throw new Error(data.error || 'Şablonlar saxlanılmadı');
      }
    } catch (err: any) {
      setTemplateMsg({ ok: false, msg: err?.message || 'Server xətası' });
    } finally {
      setSavingTemplates(false);
    }
  };

  const handleResetTemplate = () => {
    const def = defaultTemplates[activeTemplateKey];
    if (!def) return;
    setTemplates(prev => ({
      ...prev,
      [activeTemplateKey]: { ...def },
    }));
    setTemplateMsg({ ok: true, msg: `"${def.label}" standart şablona qaytarıldı (Yadda saxlamağı unutmayın).` });
  };

  const handleTestTemplate = async () => {
    const destination = (testTo || form.notify_email || form.user || '').trim();
    if (!destination) {
      setTemplateMsg({ ok: false, msg: 'Test e-poçtu göndərmək üçün SMTP Ayarlarında bildiriş ünvanını daxil edin.' });
      return;
    }
    setTestingTemplate(true);
    setTemplateMsg(null);
    try {
      // Save templates first so server renders latest edits
      await fetch('/api/email-templates', {
        method: 'PUT',
        headers: authH(),
        body: JSON.stringify({ templates }),
      });
      const res = await fetch('/api/smtp-test', {
        method: 'POST',
        headers: authH(),
        body: JSON.stringify({
          host: form.host,
          port: form.port,
          secure: form.secure,
          user: form.user,
          password: form.password,
          from_name: form.from_name,
          from_email: form.from_email || form.user,
          to: destination,
          templateKey: activeTemplateKey,
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setTemplateMsg({ ok: true, msg: `Test şablonu göndərildi: ${destination}` });
        fetchEmailLogs();
      } else {
        setTemplateMsg({ ok: false, msg: data.error || 'Test göndərilə bilmədi' });
      }
    } catch (err: any) {
      setTemplateMsg({ ok: false, msg: err?.message || 'Şəbəkə xətası' });
    } finally {
      setTestingTemplate(false);
    }
  };

  const persistAccountsNow = async (nextList: Array<{ key: string; email: string; title: string }>, nextRoutes: Record<string, any>) => {
    try {
      await fetch('/api/smtp-settings', {
        method: 'POST',
        headers: authH(),
        body: JSON.stringify({
          ...form,
          email_routes: { ...nextRoutes, __accounts: { items: nextList } },
        }),
      });
    } catch {
      // silent fallback; user can still click Save
    }
  };

  const handleAddAccount = () => {
    const emailClean = newAccEmail.trim().toLowerCase();
    if (!emailClean || !emailClean.includes('@')) return;
    const titleClean = newAccTitle.trim() || emailClean.split('@')[0];
    const key = `custom_${Date.now()}`;
    const nextList = [...accounts, { key, email: emailClean, title: titleClean }];
    const nextRoutes: Record<string, any> = { ...(form.email_routes || {}), __accounts: { items: nextList } };
    if (newAccPass.trim()) {
      nextRoutes[emailClean] = { ...(nextRoutes[emailClean] || {}), password: newAccPass.trim() };
    }
    setAccounts(nextList);
    setForm(f => ({ ...f, email_routes: nextRoutes }));
    setNewAccTitle('');
    setNewAccEmail('');
    setNewAccPass('');
    setShowAddEmail(false);
    persistAccountsNow(nextList, nextRoutes);
  };

  const handleRemoveAccount = (accKey: string, accEmail: string) => {
    const nextList = accounts.filter(a => a.key !== accKey);
    const nextRoutes: Record<string, any> = { ...(form.email_routes || {}), __accounts: { items: nextList } };
    delete nextRoutes[accEmail.toLowerCase().trim()];
    setAccounts(nextList);
    setForm(f => ({ ...f, email_routes: nextRoutes }));
    if (expandedAcc === accKey) setExpandedAcc(null);
    persistAccountsNow(nextList, nextRoutes);
  };

  const updateAccountEmail = (accKey: string, oldEmail: string, newEmail: string) => {
    const nextList = accounts.map(a => (a.key === accKey ? { ...a, email: newEmail } : a));
    setAccounts(nextList);
    setForm(f => {
      const routes: Record<string, any> = { ...(f.email_routes || {}) };
      routes.__accounts = { items: nextList };
      const oldK = oldEmail.toLowerCase().trim();
      const newK = newEmail.toLowerCase().trim();
      if (oldK && newK && oldK !== newK && routes[oldK]) {
        routes[newK] = { ...routes[oldK] };
        delete routes[oldK];
      }
      const nextForm: any = { ...f, email_routes: routes };
      if (accKey in f) nextForm[accKey] = newEmail;
      return nextForm;
    });
  };

  const handleSave = async () => {
    setSaving(true);
    setSavedMsg('');
    setErrorMsg('');
    try {
      const payload = {
        ...form,
        email_routes: {
          ...(form.email_routes || {}),
          __accounts: { items: accounts },
        },
      };
      const res = await fetch('/api/smtp-settings', {
        method: 'POST',
        headers: authH(),
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setSavedMsg('Bütün SMTP parametrləri uğurla saxlanıldı!');
        setHasStoredPassword(Boolean(form.password));
        setTimeout(() => setSavedMsg(''), 4000);
      } else {
        throw new Error(data.error || 'Saxlama xətası');
      }
    } catch (err: any) {
      setErrorMsg('Ayarları saxlayarkən xəta: ' + (err?.message || 'Server xətası'));
    } finally {
      setSaving(false);
    }
  };

  const handleTest = async (overrideTo?: string, departmentEmail?: string) => {
    const destination = (overrideTo || testTo || form.notify_email || form.user || '').trim();
    if (!destination) {
      setTestMsg({ ok: false, msg: 'Zəhmət olmasa test e-poçt ünvanı daxil edin' });
      return;
    }

    setTesting(true);
    setTestMsg(null);
    try {
      const deptKey = departmentEmail ? departmentEmail.toLowerCase().trim() : '';
      const accCfg = deptKey ? (form.email_routes?.[deptKey] || {}) : {};
      const payload = departmentEmail
        ? {
            host: accCfg.host || form.host || 'mail.azexbuy.com',
            port: accCfg.port || form.port || '465',
            secure: accCfg.port ? Boolean(accCfg.secure) : (form.port ? form.secure : true),
            user: accCfg.user || departmentEmail,
            password: accCfg.password || '',
            from_name: accCfg.from_name || form.from_name,
            from_email: accCfg.from_email || accCfg.user || departmentEmail,
            to: destination,
            departmentEmail,
          }
        : {
            host: form.host || 'mail.azexbuy.com',
            port: form.port || '465',
            secure: form.port ? form.secure : true,
            user: form.user || 'info@azexbuy.com',
            password: form.password,
            from_name: form.from_name,
            from_email: form.from_email || form.user || 'info@azexbuy.com',
            to: destination,
          };

      const res = await fetch('/api/smtp-test', {
        method: 'POST',
        headers: authH(),
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        setTestMsg({ ok: true, msg: data.message || `Test məktubu ${destination} ünvanına uğurla çatdırıldı!` });
        fetchEmailLogs();
      } else {
        setTestMsg({ ok: false, msg: data.error || 'Bağlantı xətası baş verdi' });
      }
    } catch (e: any) {
      setTestMsg({ ok: false, msg: e?.message || 'Şəbəkə xətası baş verdi' });
    } finally {
      setTesting(false);
    }
  };

  const applyPreset = (p: typeof PRESETS[0]) => {
    setForm(f => ({
      ...f,
      host: p.host,
      port: p.port,
      secure: p.secure,
    }));
  };

  const handlePortChange = (val: string) => {
    const portClean = val.trim();
    const shouldSecure = portClean === '465';
    setForm(f => ({
      ...f,
      port: portClean,
      secure: portClean === '465' ? true : (portClean === '587' || portClean === '25' ? false : f.secure),
    }));
  };

  const updateAccountRoute = (emailAddress: string, field: keyof AccountSmtpConfig, val: any) => {
    const key = emailAddress.toLowerCase().trim();
    setForm(f => {
      const routes = { ...(f.email_routes || {}) };
      const current = routes[key] || {};
      routes[key] = { ...current, [field]: val };
      const next: SmtpForm = { ...f, email_routes: routes };
      if (field === 'password' && key === (f.user || 'info@azexbuy.com').toLowerCase().trim()) {
        next.password = String(val || '');
      }
      return next;
    });
  };

  const F = ({
    label,
    name,
    placeholder,
    type = 'text',
    helperText
  }: {
    label: string;
    name: keyof SmtpForm;
    placeholder?: string;
    type?: string;
    helperText?: string;
  }) => (
    <div>
      <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1 font-mono">
        {label}
      </label>
      <input
        type={type}
        value={String(form[name] || '')}
        onChange={e => setForm(f => ({ ...f, [name]: e.target.value }))}
        placeholder={placeholder}
        className="w-full h-9 text-xs bg-slate-50 border border-slate-200 px-3 focus:outline-none focus:border-[#0f3156] focus:bg-white rounded-lg text-slate-900 font-medium transition-colors"
      />
      {helperText && <p className="text-[10px] text-slate-400 mt-1">{helperText}</p>}
    </div>
  );

  if (loading) {
    return (
      <div className="p-12 flex flex-col items-center justify-center gap-3 text-xs text-slate-500">
        <RefreshCw className="w-5 h-5 animate-spin text-[#0f3156]" />
        <span>SMTP ayarları yüklənir...</span>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-slate-50 font-sans">
      {/* Top action header */}
      <div className="bg-white border-b border-slate-200 px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shrink-0 shadow-2xs">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#0f3156] text-white flex items-center justify-center shadow-xs shrink-0">
            <Mail className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base font-bold text-slate-900">
                SMTP Server &amp; E-poçt Bildirişləri
              </h1>
              <span className={`px-2 py-0.5 rounded text-[10px] font-extrabold uppercase border ${
                form.enabled
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : 'bg-slate-100 text-slate-500 border-slate-200'
              }`}>
                {form.enabled ? 'Aktivdir' : 'Deaktivdir'}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Sayt üzərindən daxil olan RFQ, İstehsalçı qeydiyyatları və Xidmət müraciətlərinin e-poçtla çatdırılması
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {savedMsg && (
            <span className="text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-lg flex items-center gap-1.5 animate-pulse">
              <CheckCircle className="w-4 h-4 text-emerald-600" /> {savedMsg}
            </span>
          )}
          {errorMsg && (
            <span className="text-xs font-bold text-rose-700 bg-rose-50 border border-rose-200 px-3 py-1.5 rounded-lg flex items-center gap-1.5">
              <AlertCircle className="w-4 h-4 text-rose-500" /> {errorMsg}
            </span>
          )}
          <button
            type="button"
            data-testid="smtp-primary-save"
            onClick={activeSubTab === 'templates' ? handleSaveTemplates : handleSave}
            disabled={activeSubTab === 'templates' ? savingTemplates : saving}
            className="h-9 px-4 flex items-center gap-1.5 text-xs font-bold bg-[#0f3156] hover:bg-[#1a4a7a] text-white rounded-lg transition-colors disabled:opacity-50 cursor-pointer shadow-xs"
          >
            {(activeSubTab === 'templates' ? savingTemplates : saving)
              ? <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              : <Save className="w-3.5 h-3.5" />}
            <span>
              {activeSubTab === 'templates'
                ? (savingTemplates ? 'Saxlanılır...' : 'Şablonları Saxla')
                : (saving ? 'Saxlanılır...' : 'Ayarları Saxla')}
            </span>
          </button>
        </div>
      </div>

      {/* Sub-tab Switcher */}
      <div className="bg-white border-b border-slate-200 px-6 flex items-center gap-2 shrink-0">
        <button
          type="button"
          data-testid="smtp-tab-settings"
          onClick={() => setActiveSubTab('smtp')}
          className={`px-4 py-2.5 text-xs font-bold border-b-2 transition-colors cursor-pointer flex items-center gap-2 ${
            activeSubTab === 'smtp'
              ? 'border-[#0f3156] text-[#0f3156]'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Server className="w-3.5 h-3.5" />
          <span>SMTP Ayarları &amp; Form Yönləndirmə</span>
        </button>
        <button
          type="button"
          data-testid="smtp-tab-templates"
          onClick={() => setActiveSubTab('templates')}
          className={`px-4 py-2.5 text-xs font-bold border-b-2 transition-colors cursor-pointer flex items-center gap-2 ${
            activeSubTab === 'templates'
              ? 'border-[#0f3156] text-[#0f3156]'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Code2 className="w-3.5 h-3.5" />
          <span>Mail Template Editor (BBCode)</span>
        </button>
      </div>

      {/* Main scrollable content */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6 max-w-6xl mx-auto w-full">

      {activeSubTab === 'templates' ? (() => {
        const meta = TEMPLATE_META[activeTemplateKey];
        const curTpl = templates[activeTemplateKey] || defaultTemplates[activeTemplateKey] || { label: meta.title, subject: '', body: '' };
        const routeEmail = String(form[meta.routeField] || form.notify_email || 'info@azexbuy.com');

        const renderPreviewText = (str: string) =>
          str.replace(/\{\{(\w+)\}\}/g, (_m, k: string) => meta.sample[k] || '—');

        const insertPlaceholder = (v: string) => {
          const token = `{{${v}}}`;
          setTemplates(prev => {
            const existing = prev[activeTemplateKey] || curTpl;
            return {
              ...prev,
              [activeTemplateKey]: {
                ...existing,
                body: existing.body ? `${existing.body}\n${token}` : token,
              },
            };
          });
        };

        return (
          <div className="space-y-4">
            {/* Compact Form Selector Bar */}
            <div className="bg-white border border-slate-200 rounded-xl px-4 py-3 shadow-xs flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5">
                {(['rfq', 'producer', 'service', 'contact'] as const).map(key => {
                  const m = TEMPLATE_META[key];
                  const active = activeTemplateKey === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      data-testid={`tpl-tab-${key}`}
                      onClick={() => { setActiveTemplateKey(key); setTemplateMsg(null); }}
                      className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer border ${
                        active
                          ? 'bg-[#0f3156] text-white border-[#0f3156] shadow-2xs'
                          : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100 hover:text-slate-900'
                      }`}
                    >
                      {m.title}
                    </button>
                  );
                })}
              </div>

              <span className="text-xs font-medium text-slate-500">
                → <span className="text-slate-800 font-semibold">{routeEmail}</span>
              </span>
            </div>

            {templateMsg && (
              <div className={`p-3 rounded-xl text-xs font-semibold flex items-center gap-2 border ${
                templateMsg.ok
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : 'bg-rose-50 text-rose-700 border-rose-200'
              }`}>
                {templateMsg.ok ? <CheckCircle className="w-4 h-4 shrink-0" /> : <XCircle className="w-4 h-4 shrink-0" />}
                <span>{templateMsg.msg}</span>
              </div>
            )}

            {/* Clean 2-Column Workspace: Editor Left | Live Preview Right */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
              {/* Left Card: Subject + Friendly Chips + Light SCEditor */}
              <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 shadow-xs space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Mövzu
                  </label>
                  <input
                    type="text"
                    data-testid="tpl-subject-input"
                    value={curTpl.subject}
                    onChange={e => setTemplates(prev => ({
                      ...prev,
                      [activeTemplateKey]: { ...(prev[activeTemplateKey] || curTpl), subject: e.target.value },
                    }))}
                    className="w-full h-9 text-xs bg-slate-50 border border-slate-200 px-3 rounded-lg text-slate-900 font-medium focus:outline-none focus:border-[#0f3156] focus:bg-white transition-colors"
                  />
                </div>

                <div>
                  <div className="text-[11px] font-medium text-slate-500 mb-1.5">
                    Mətnə əlavə et:
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {meta.vars.map(v => (
                      <button
                        key={v.key}
                        type="button"
                        data-testid={`tpl-var-${v.key}`}
                        title={`{{${v.key}}}`}
                        onClick={() => insertPlaceholder(v.key)}
                        className="px-2.5 py-1 text-[11px] font-medium bg-slate-50 hover:bg-emerald-50 text-slate-700 hover:text-emerald-800 border border-slate-200 hover:border-emerald-200 rounded-md cursor-pointer transition-colors"
                      >
                        + {v.label}
                      </button>
                    ))}
                  </div>
                </div>

                <BBCodeEditor
                  simple
                  value={curTpl.body}
                  onChange={val => setTemplates(prev => ({
                    ...prev,
                    [activeTemplateKey]: { ...(prev[activeTemplateKey] || curTpl), body: val },
                  }))}
                  minHeight={300}
                />

                <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    data-testid="tpl-reset-btn"
                    onClick={handleResetTemplate}
                    className="text-xs font-medium text-slate-500 hover:text-slate-800 flex items-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <RotateCcw className="w-3.5 h-3.5" /> Standarta qaytar
                  </button>

                  <button
                    type="button"
                    data-testid="tpl-test-btn"
                    onClick={handleTestTemplate}
                    disabled={testingTemplate}
                    className="h-8 px-3.5 flex items-center gap-1.5 text-xs font-semibold bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 rounded-lg disabled:opacity-50 cursor-pointer transition-colors"
                  >
                    {testingTemplate ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                    <span>Test E-poçtu Göndər</span>
                  </button>
                </div>
              </div>

              {/* Right Card: Clean Email Preview */}
              <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 shadow-xs space-y-3">
                <div className="text-xs font-semibold text-slate-700">
                  Canlı Önizləmə
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded-lg px-3.5 py-2.5 text-xs space-y-1">
                  <div className="flex items-center gap-2 text-slate-500">
                    <span className="w-12 shrink-0">Kimə:</span>
                    <span className="font-medium text-slate-800">{routeEmail}</span>
                  </div>
                  <div className="flex items-center gap-2 text-slate-500">
                    <span className="w-12 shrink-0">Mövzu:</span>
                    <span className="font-semibold text-slate-900">{renderPreviewText(curTpl.subject)}</span>
                  </div>
                </div>

                <div className="bg-slate-100/70 border border-slate-200 rounded-lg p-4 overflow-y-auto max-h-[470px]">
                  <div className="bg-white border border-slate-200 rounded-lg p-5 max-w-lg mx-auto text-sm text-slate-800 shadow-2xs">
                    <div className="text-[10px] font-bold tracking-widest text-emerald-600 uppercase mb-2.5">AZEXBUY</div>
                    <div
                      className="text-xs leading-relaxed"
                      dangerouslySetInnerHTML={{ __html: bbcodeToHtml(renderPreviewText(curTpl.body)) }}
                    />
                    <div className="mt-5 pt-3 border-t border-slate-200 text-[11px] text-slate-400">
                      AZEXBUY Admin Panel: azexbuy.com/octo-admin
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      })() : (
        <>

        {/* Master ON/OFF Switch + Compact Server Summary */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-0.5">
              <div className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <span>E-poçt Bildirişlərini Göndər</span>
                <span className={`w-2 h-2 rounded-full ${form.enabled ? 'bg-emerald-500 animate-pulse' : 'bg-slate-300'}`} />
              </div>
              <p className="text-xs text-slate-500">
                Server: <span className="font-mono font-semibold text-slate-700">{form.host || 'mail.azexbuy.com'}:{form.port || '465'}</span> ({form.secure ? 'SSL/TLS' : 'STARTTLS'}) · Aktiv olduqda bütün formlar avtomatik e-poçt göndərir.
              </p>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setShowServerConfig(v => !v)}
                className="h-8 px-3 text-xs font-medium text-slate-600 hover:text-slate-900 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <Server className="w-3.5 h-3.5" />
                <span>Server ayarları</span>
                {showServerConfig ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              </button>

              <button
                type="button"
                onClick={() => setForm(f => ({ ...f, enabled: !f.enabled }))}
                className={`w-12 h-6 rounded-full transition-colors relative cursor-pointer ${
                  form.enabled ? 'bg-emerald-600' : 'bg-slate-300'
                }`}
              >
                <span
                  className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-all ${
                    form.enabled ? 'left-6.5' : 'left-0.5'
                  }`}
                />
              </button>
            </div>
          </div>

          {showServerConfig && (
            <div className="pt-4 border-t border-slate-100 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <F label="SMTP Server (Host)" name="host" placeholder="mail.azexbuy.com" />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1 font-mono">
                    Port
                  </label>
                  <input
                    type="text"
                    value={form.port}
                    onChange={e => handlePortChange(e.target.value)}
                    placeholder="465"
                    className="w-full h-9 text-xs bg-slate-50 border border-slate-200 px-3 focus:outline-none focus:border-[#0f3156] focus:bg-white rounded-lg text-slate-900 font-medium"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <F label="Göndərən Adı (From Name)" name="from_name" placeholder="AZEXBUY" />
                <F label="Admin Bildiriş Kopyası" name="notify_email" placeholder="info@azexbuy.com" />
              </div>

              <label className="flex items-center gap-2 cursor-pointer text-xs font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={form.secure}
                  onChange={e => setForm(f => ({ ...f, secure: e.target.checked }))}
                  className="rounded text-[#0f3156]"
                />
                <span>SSL / TLS Təhlükəsiz Bağlantı (Port 465)</span>
              </label>
            </div>
          )}
        </div>

        {/* Compact Test Email Bar (Choose Sender Account + Recipient) */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 shadow-xs space-y-3">
          <div className="text-xs font-bold text-slate-900 uppercase tracking-wide flex items-center gap-2">
            <Send className="w-4 h-4 text-emerald-600" />
            <span>Test E-poçtu Göndər</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
            <div className="sm:col-span-5">
              <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
                Hansı mail ilə göndərilsin
              </label>
              <select
                value={testFrom}
                onChange={e => setTestFrom(e.target.value)}
                className="w-full h-9 text-xs bg-slate-50 border border-slate-200 px-3 rounded-lg text-slate-900 font-medium focus:outline-none focus:border-[#0f3156] focus:bg-white"
              >
                {accounts.map(acc => {
                  const em = String((acc.key in form ? form[acc.key as keyof SmtpForm] : '') || acc.email);
                  return (
                    <option key={acc.key} value={em}>
                      {em} ({acc.title})
                    </option>
                  );
                })}
              </select>
            </div>
            <div className="sm:col-span-5">
              <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
                Haraya göndərilsin (Alıcı e-poçt)
              </label>
              <input
                type="email"
                value={testTo}
                onChange={e => setTestTo(e.target.value)}
                placeholder="alici@gmail.com və ya info@azexbuy.com"
                className="w-full h-9 text-xs bg-slate-50 border border-slate-200 px-3 rounded-lg text-slate-900 font-medium focus:outline-none focus:border-[#0f3156] focus:bg-white"
              />
            </div>
            <div className="sm:col-span-2">
              <button
                type="button"
                onClick={() => handleTest(testTo || testFrom, testFrom)}
                disabled={testing || !(testTo.trim() || testFrom)}
                className="w-full h-9 px-3 flex items-center justify-center gap-1.5 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg disabled:opacity-40 cursor-pointer transition-colors"
              >
                {testing ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                <span>{testing ? 'Göndərilir...' : 'Göndər'}</span>
              </button>
            </div>
          </div>

          {testMsg && (
            <div className={`p-3 rounded-lg border text-xs flex items-center gap-2.5 ${
              testMsg.ok
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-rose-50 border-rose-200 text-rose-800'
            }`}>
              {testMsg.ok ? (
                <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
              ) : (
                <XCircle className="w-4 h-4 text-rose-600 shrink-0" />
              )}
              <span className="font-medium leading-relaxed">{testMsg.msg}</span>
            </div>
          )}
        </div>

        {/* Department-specific Routing & Per-Email Passwords */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-xs font-bold text-slate-900 uppercase tracking-wide flex items-center gap-2">
                <Shield className="w-4 h-4 text-purple-600" />
                <span>Hər E-poçt Üçün Ayrı Şifrə &amp; Yönləndirmə ({accounts.length})</span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Hər bir e-poçt ünvanı üçün öz şifrəsini birbaşa daxil edin, yeni e-poçt əlavə edin və ya silin.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setShowAddEmail(v => !v)}
              className="h-8 px-3 bg-[#0f3156] hover:bg-[#1a4a7a] text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 cursor-pointer transition-colors shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>E-poçt Əlavə Et</span>
            </button>
          </div>

          {showAddEmail && (
            <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl grid grid-cols-1 sm:grid-cols-4 gap-2.5 items-end">
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Ad / Bölmə</label>
                <input
                  type="text"
                  value={newAccTitle}
                  onChange={e => setNewAccTitle(e.target.value)}
                  placeholder="məs: HR və ya Satış"
                  className="w-full h-8 text-xs bg-white border border-slate-200 px-2.5 rounded-lg text-slate-900 focus:outline-none focus:border-[#0f3156]"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">E-poçt Ünvanı</label>
                <input
                  type="email"
                  value={newAccEmail}
                  onChange={e => setNewAccEmail(e.target.value)}
                  placeholder="ad@azexbuy.com"
                  className="w-full h-8 text-xs bg-white border border-slate-200 px-2.5 rounded-lg text-slate-900 focus:outline-none focus:border-[#0f3156]"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Şifrə</label>
                <input
                  type="password"
                  value={newAccPass}
                  onChange={e => setNewAccPass(e.target.value)}
                  placeholder="Poçt şifrəsi"
                  className="w-full h-8 text-xs bg-white border border-slate-200 px-2.5 rounded-lg text-slate-900 focus:outline-none focus:border-[#0f3156]"
                />
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleAddAccount}
                  disabled={!newAccEmail.trim().includes('@')}
                  className="flex-1 h-8 px-3 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg cursor-pointer disabled:opacity-40 transition-colors"
                >
                  Əlavə Et
                </button>
                <button
                  type="button"
                  onClick={() => setShowAddEmail(false)}
                  className="h-8 px-2.5 bg-white hover:bg-slate-100 text-slate-600 border border-slate-200 text-xs rounded-lg cursor-pointer"
                >
                  Ləğv
                </button>
              </div>
            </div>
          )}

          <div className="space-y-2.5">
            {accounts.map((dept) => {
              const currentEmail = String((dept.key in form ? form[dept.key as keyof SmtpForm] : '') || dept.email);
              const customCfg = form.email_routes?.[currentEmail.toLowerCase().trim()] || {};
              const isExpanded = expandedAcc === dept.key;
              const hasPass = Boolean(customCfg.has_password || customCfg.password);
              const hasCustomServer = Boolean(customCfg.enabled && customCfg.host);

              return (
                <div key={dept.key} className="border border-slate-200 rounded-xl overflow-hidden bg-white shadow-2xs">
                  <div className="p-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                    {/* Left: Status dot + Title + Email */}
                    <div className="flex items-center gap-3 min-w-0 lg:w-64 shrink-0">
                      <div className={`w-2.5 h-2.5 rounded-full shrink-0 ${hasPass ? 'bg-emerald-500' : 'bg-slate-300'}`} />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-bold text-slate-900 truncate">{dept.title}</span>
                          {hasCustomServer && (
                            <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-purple-50 text-purple-700 border border-purple-200 shrink-0">
                              Fərdi Server
                            </span>
                          )}
                        </div>
                        <span className="text-[11px] font-mono text-slate-500 block truncate">{currentEmail}</span>
                      </div>
                    </div>

                    {/* Right: Direct Password Input + Test + Advanced Toggle + Delete */}
                    <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 flex-1 lg:justify-end">
                      <div className="relative flex-1 sm:max-w-xs min-w-[200px]">
                        <input
                          type={showAccPw[dept.key] ? 'text' : 'password'}
                          data-testid={`dept-pass-${dept.key}`}
                          value={customCfg.password || ''}
                          onChange={(e) => updateAccountRoute(currentEmail, 'password', e.target.value)}
                          placeholder={hasPass ? '•••••••• (Şifrə saxlanılıb)' : `${currentEmail} şifrəsi`}
                          className="w-full h-8 text-xs bg-slate-50 border border-slate-200 px-2.5 pr-8 rounded-lg text-slate-900 focus:outline-none focus:border-[#0f3156] focus:bg-white transition-colors"
                        />
                        <button
                          type="button"
                          onClick={() => setShowAccPw(p => ({ ...p, [dept.key]: !p[dept.key] }))}
                          className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                          title={showAccPw[dept.key] ? 'Gizlə' : 'Göstər'}
                        >
                          {showAccPw[dept.key] ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleTest(testTo || currentEmail, currentEmail)}
                        disabled={testing || !hasPass}
                        className="h-8 px-3 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-semibold rounded-lg cursor-pointer disabled:opacity-40 transition-colors shrink-0"
                        title="Bu e-poçtun şifrəsi ilə test məktubu göndər"
                      >
                        Test
                      </button>

                      <button
                        type="button"
                        onClick={() => setExpandedAcc(isExpanded ? null : dept.key)}
                        className="h-8 px-2.5 text-[11px] font-medium text-slate-500 hover:text-slate-800 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg flex items-center gap-1 cursor-pointer shrink-0 transition-colors"
                        title="E-poçt ünvanını və ya fərdi serveri dəyiş"
                      >
                        <span>Ayar</span>
                        {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleRemoveAccount(dept.key, currentEmail)}
                        className="h-8 w-8 flex items-center justify-center text-slate-400 hover:text-rose-600 hover:bg-rose-50 border border-slate-200 hover:border-rose-200 rounded-lg cursor-pointer shrink-0 transition-colors"
                        title="Bu e-poçtu siyahıdan sil"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="p-4 border-t border-slate-100 bg-slate-50/70 space-y-3.5">
                      <div>
                        <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1 font-mono">
                          Departament E-poçt Ünvanı
                        </label>
                        <input
                          type="email"
                          value={currentEmail}
                          onChange={e => updateAccountEmail(dept.key, currentEmail, e.target.value)}
                          className="w-full h-8 text-xs bg-white border border-slate-200 px-3 rounded-lg text-slate-900 focus:outline-none focus:border-[#0f3156]"
                        />
                      </div>

                      <div className="pt-2 border-t border-slate-200/80">
                        <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-slate-700 mb-3">
                          <input
                            type="checkbox"
                            checked={Boolean(customCfg.enabled)}
                            onChange={(e) => updateAccountRoute(currentEmail, 'enabled', e.target.checked)}
                            className="rounded text-[#0f3156]"
                          />
                          <span>Fərdi SMTP server (Host / Port) təyin et</span>
                        </label>

                        {customCfg.enabled && (
                          <div className="space-y-3 bg-white p-3.5 rounded-lg border border-slate-200">
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                              <div className="sm:col-span-2">
                                <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1 font-mono">
                                  Server (Host)
                                </label>
                                <input
                                  type="text"
                                  value={customCfg.host || ''}
                                  onChange={(e) => updateAccountRoute(currentEmail, 'host', e.target.value)}
                                  placeholder={form.host || 'mail.azexbuy.com'}
                                  className="w-full h-8 text-xs bg-slate-50 border border-slate-200 px-2.5 rounded text-slate-900 focus:outline-none focus:border-[#0f3156]"
                                />
                              </div>
                              <div>
                                <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1 font-mono">
                                  Port
                                </label>
                                <input
                                  type="text"
                                  value={customCfg.port || form.port || '587'}
                                  onChange={(e) => updateAccountRoute(currentEmail, 'port', e.target.value)}
                                  placeholder="587 və ya 465"
                                  className="w-full h-8 text-xs bg-slate-50 border border-slate-200 px-2.5 rounded text-slate-900 focus:outline-none focus:border-[#0f3156]"
                                />
                              </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
                              <div>
                                <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1 font-mono">
                                  İstifadəçi adı (Boş qalsa e-poçt istifadə olunur)
                                </label>
                                <input
                                  type="text"
                                  value={customCfg.user || ''}
                                  onChange={(e) => updateAccountRoute(currentEmail, 'user', e.target.value)}
                                  placeholder={currentEmail}
                                  className="w-full h-8 text-xs bg-slate-50 border border-slate-200 px-2.5 rounded text-slate-900 focus:outline-none focus:border-[#0f3156]"
                                />
                              </div>
                              <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-700 pt-4">
                                <input
                                  type="checkbox"
                                  checked={Boolean(customCfg.secure)}
                                  onChange={(e) => updateAccountRoute(currentEmail, 'secure', e.target.checked)}
                                  className="rounded text-[#0f3156]"
                                />
                                <span>SSL/TLS (Port 465)</span>
                              </label>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Real-time Email Logs Table */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4 shadow-xs">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-slate-600" />
              <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wide">
                Son E-poçt Göndəriş Logları (Audit)
              </h2>
            </div>
            <button
              type="button"
              onClick={fetchEmailLogs}
              disabled={loadingLogs}
              className="px-3 py-1 text-xs border border-slate-200 hover:bg-slate-50 text-slate-600 rounded-lg flex items-center gap-1.5 cursor-pointer font-medium"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingLogs ? 'animate-spin' : ''}`} />
              <span>Yenilə</span>
            </button>
          </div>

          {logs.length === 0 ? (
            <div className="text-center py-8 text-xs text-slate-400">
              Hələ heç bir e-poçt qeydə alınmayıb.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-400 font-mono text-[10px] uppercase">
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-3">Alıcı</th>
                    <th className="py-2.5 px-3">Mövzu</th>
                    <th className="py-2.5 px-3">Tarix</th>
                    <th className="py-2.5 px-3">Qeyd / Xəta</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {logs.slice(0, 15).map(l => (
                    <tr key={l.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-extrabold uppercase ${
                          l.status === 'sent'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : l.status === 'failed'
                            ? 'bg-rose-50 text-rose-700 border border-rose-200'
                            : 'bg-slate-100 text-slate-600 border border-slate-200'
                        }`}>
                          {l.status === 'sent' ? 'Göndərildi' : l.status === 'failed' ? 'Xəta' : 'Buraxıldı'}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 font-mono text-slate-800 font-medium whitespace-nowrap">
                        {l.recipient}
                      </td>
                      <td className="py-2.5 px-3 text-slate-700 max-w-xs truncate font-medium">
                        {l.subject}
                      </td>
                      <td className="py-2.5 px-3 text-slate-400 whitespace-nowrap font-mono text-[11px]">
                        {new Date(l.created_at).toLocaleString('az-AZ')}
                      </td>
                      <td className="py-2.5 px-3 text-slate-500 max-w-sm truncate text-[11px]">
                        {l.error_message || '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        </>
      )}
      </div>
    </div>
  );
};
