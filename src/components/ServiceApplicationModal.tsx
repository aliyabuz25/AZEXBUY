import React, { useState, useMemo } from 'react';
import { Locale, CmsService, ServiceApplication, getLocalizedText } from '../types';
import { CountrySelect } from './CountrySelect';
import { useLocalization } from '../context/LocalizationContext';

interface ServiceApplicationModalProps {
  locale: Locale;
  services: CmsService[];
  preselectedServiceId?: string;
  preselectedItems?: string[];
  onClose: () => void;
  onSubmit: (application: ServiceApplication) => void;
}

const LABEL: Record<string, Record<Locale, string>> = {
  title:           { AZ: 'Xidmət Müraciəti Formu',         EN: 'Service Application Form',     TR: 'Hizmet Başvuru Formu',      RU: 'Форма заявки на услугу',        AR: 'نموذج طلب الخدمة',        ES: 'Formulario de solicitud de servicios' },
  fullName:        { AZ: 'Ad Soyad',                       EN: 'Full Name',                    TR: 'Ad Soyad',                  RU: 'Имя и фамилия',                 AR: 'الاسم الكامل',            ES: 'Nombre completo' },
  company:         { AZ: 'Şirkət adı',                     EN: 'Company Name',                 TR: 'Şirket Adı',                RU: 'Название компании',             AR: 'اسم الشركة',              ES: 'Nombre de empresa' },
  country:         { AZ: 'Ölkə',                           EN: 'Country',                      TR: 'Ülke',                      RU: 'Страна',                        AR: 'الدولة',                  ES: 'País' },
  email:           { AZ: 'E-poçt',                         EN: 'Email',                        TR: 'E-posta',                   RU: 'Эл. почта',                     AR: 'البريد الإلكتروني',       ES: 'Correo electrónico' },
  phone:           { AZ: 'Telefon',                        EN: 'Phone',                        TR: 'Telefon',                   RU: 'Телефон',                       AR: 'الهاتف',                  ES: 'Teléfono' },
  details:         { AZ: 'Müraciətin təfərrüatları',       EN: 'Application Details',          TR: 'Başvurunun ayrıntıları',    RU: 'Детали заявки',                 AR: 'تفاصيل الطلب',            ES: 'Detalles de la solicitud' },
  services:        { AZ: 'Müraciət edilən xidmət',         EN: 'Requested Service',            TR: 'Başvurulan Hizmet',         RU: 'Выбранная услуга',              AR: 'الخدمة المطلوبة',         ES: 'Servicio solicitado' },
  selectCountry:   { AZ: 'Ölkə seçin...',                  EN: 'Select Country...',            TR: 'Ülke seçin...',             RU: 'Выберите страну...',            AR: 'اختر الدولة...',           ES: 'Seleccionar país...' },
  scopeItemsTitle: { AZ: 'Xidmət Bəndləri (çoxlu seçim)',  EN: 'Service Scope Items (multiple select)', TR: 'Hizmet Kapsamı (çoklu seçim)', RU: 'Пункты услуги (множественный выбор)', AR: 'بنود الخدمة (اختيار متعدد)', ES: 'Elementos del servicio (selección múltiple)' },
  selectedBadge:   { AZ: 'Seçildi',                        EN: 'Selected',                     TR: 'Seçildi',                   RU: 'Выбрано',                       AR: 'تم الاختيار',             ES: 'Seleccionado' },
  submit:          { AZ: 'Müraciəti göndər',               EN: 'Submit Application',           TR: 'Başvuruyu Gönder',          RU: 'Отправить заявку',              AR: 'إرسال الطلب',             ES: 'Enviar solicitud' },
  cancel:          { AZ: 'Ləğv et',                        EN: 'Cancel',                       TR: 'İptal',                     RU: 'Отмена',                        AR: 'إلغاء',                   ES: 'Cancelar' },
  required:        { AZ: 'Bu sahə məcburidir',             EN: 'This field is required',       TR: 'Bu alan zorunludur',        RU: 'Это поле обязательно',          AR: 'هذا الحقل مطلوب',         ES: 'Este campo es obligatorio' },
  success:         { AZ: 'Müraciətiniz uğurla göndərildi!', EN: 'Your application was submitted successfully!', TR: 'Başvurunuz başarıyla gönderildi!', RU: 'Ваша заявка успешно отправлена!', AR: 'تم إرسال طلبك بنجاح!', ES: '¡Su solicitud fue enviada con éxito!' },
  selectAtLeastOne:{ AZ: 'Ən azı bir xidmət seçin',       EN: 'Select at least one service',  TR: 'En az bir hizmet seçin',    RU: 'Выберите хотя бы одну услугу',  AR: 'اختر خدمة واحدة على الأقل', ES: 'Seleccione al menos un servicio' },
  primaryBadge:    { AZ: 'Əsas xidmət',                   EN: 'Primary service',              TR: 'Ana hizmet',                RU: 'Основная услуга',               AR: 'الخدمة الرئيسية',         ES: 'Servicio principal' },
  additionalBadge: { AZ: 'Əlavə xidmət',                  EN: 'Additional service',           TR: 'Ek hizmet',                 RU: 'Дополнительная услуга',         AR: 'خدمة إضافية',             ES: 'Servicio adicional' },
  serverErr:       { AZ: 'Server xətası. Yenidən cəhd edin.', EN: 'Server error. Please try again.', TR: 'Sunucu hatası. Lütfen tekrar deneyin.', RU: 'Ошибка сервера. Попробуйте снова.', AR: 'خطأ في الخادم. حاول مرة أخرى.', ES: 'Error del servidor. Inténtelo de nuevo.' },
  networkErr:      { AZ: 'Şəbəkə xətası. Yenidən cəhd edin.', EN: 'Network error. Please try again.', TR: 'Ağ hatası. Lütfen tekrar deneyin.', RU: 'Ошибка сети. Попробуйте снова.', AR: 'خطأ في الشبكة. حاول مرة أخرى.', ES: 'Error de red. Inténtelo de nuevo.' },
};

const t = (key: string, locale: Locale): string =>
  LABEL[key]?.[locale] || LABEL[key]?.['EN'] || '';

const inputCls = 'w-full h-10 px-3 text-sm bg-white border border-slate-200 rounded-md text-slate-900 focus:outline-none focus:border-slate-400 transition-colors';
const labelCls = 'block text-xs font-medium text-slate-500 mb-1';

export const ServiceApplicationModal: React.FC<ServiceApplicationModalProps> = ({
  locale,
  services,
  preselectedServiceId,
  preselectedItems,
  onClose,
  onSubmit,
}) => {
  const { modalsConfig, services: pillarServices } = useLocalization();
  const srvCfg = modalsConfig?.serviceModal;
  const [fullName, setFullName] = useState('');
  const [company, setCompany] = useState('');
  const [country, setCountry] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [details, setDetails] = useState('');
  const [selectedItems, setSelectedItems] = useState<string[]>(() => preselectedItems || []);
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);

  const toggleModalItem = (itemLabel: string) => {
    setSelectedItems(prev =>
      prev.includes(itemLabel) ? prev.filter(x => x !== itemLabel) : [...prev, itemLabel]
    );
  };

  // Automatically resolve the active service based on the clicked card
  const activeService = useMemo(() => {
    if (preselectedServiceId) {
      const found = services.find(
        (s: any) =>
          s.id === preselectedServiceId ||
          s.rfqSlug === preselectedServiceId ||
          (s.title && Object.values(s.title).some((v: any) => v === preselectedServiceId))
      );
      if (found) return found;
    }
    return services[0] || null;
  }, [services, preselectedServiceId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!fullName.trim()) return setError(t('required', locale));
    if (!company.trim()) return setError(t('required', locale));
    if (!country.trim()) return setError(t('required', locale));
    if (!email.trim()) return setError(t('required', locale));

    const chosenServiceTitle = activeService
      ? (getLocalizedText(activeService.title, 'AZ') || getLocalizedText(activeService.title, locale) || activeService.id)
      : (preselectedServiceId || 'Ümumi İxrac Xidməti');

    const effectiveServices = [chosenServiceTitle, ...selectedItems];
    if (activeService?.id && activeService.id !== chosenServiceTitle) {
      effectiveServices.push(activeService.id);
    }

    setLoading(true);
    const application: ServiceApplication = {
      id: `svc-app-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      createdAt: new Date().toISOString(),
      fullName: fullName.trim(),
      company: company.trim(),
      country: country.trim(),
      email: email.trim(),
      phone: phone.trim(),
      details: details.trim(),
      selectedServices: effectiveServices,
      status: 'Pending',
    };

    try {
      const res = await fetch('/api/azexbuy/service-applications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(application),
      });
      if (res.ok) {
        onSubmit(application);
        setSubmitted(true);
      } else {
        setError(t('serverErr', locale));
      }
    } catch {
      setError(t('networkErr', locale));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 no-print"
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="bg-white border border-slate-200 rounded-t-2xl sm:rounded-xl w-full sm:max-w-2xl sm:mx-4 shadow-lg sm:my-8 flex flex-col max-h-[92dvh] sm:max-h-[88vh]">

        {/* Header */}
        <div className="bg-white border-b border-slate-200 px-5 py-4 flex items-center justify-between shrink-0">
          <div>
            <h3 className="text-base font-semibold text-slate-800">{srvCfg?.title?.[locale] || t('title', locale)}</h3>
            {(srvCfg?.subtitle?.[locale] || srvCfg?.subtitle?.AZ || srvCfg?.subtitle?.EN) && (
              <p className="text-xs text-slate-500 mt-0.5">{getLocalizedText(srvCfg.subtitle, locale)}</p>
            )}
          </div>
          <button type="button" onClick={onClose} className="text-slate-400 hover:text-slate-700 p-1.5 rounded transition-colors cursor-pointer">
            <i className="fa-solid fa-xmark text-base"></i>
          </button>
        </div>

        {submitted ? (
          <div className="flex-1 flex flex-col items-center justify-center gap-4 p-10 text-center">
            <div className="w-14 h-14 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center">
              <i className="fa-solid fa-check text-xl text-emerald-600"></i>
            </div>
            <p className="text-sm font-medium text-slate-700">{srvCfg?.successMessage?.[locale] || t('success', locale)}</p>
            <button
              type="button"
              onClick={onClose}
              className="mt-1 px-6 py-2 bg-slate-800 text-white text-sm font-medium rounded-lg cursor-pointer hover:bg-slate-700 transition-colors"
            >
              OK
            </button>
          </div>
        ) : (
          <>
            <form id="svc-form" onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 space-y-5">
              {error && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-md text-xs font-medium text-red-700">
                  {error}
                </div>
              )}

              {/* Contact fields */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={labelCls}>
                    {srvCfg?.fullNameLabel?.[locale] || t('fullName', locale)} <span className="text-red-500">*</span>
                  </label>
                  <input type="text" value={fullName} onChange={e => setFullName(e.target.value)} className={inputCls} required />
                </div>
                <div>
                  <label className={labelCls}>
                    {srvCfg?.companyLabel?.[locale] || t('company', locale)} <span className="text-red-500">*</span>
                  </label>
                  <input type="text" value={company} onChange={e => setCompany(e.target.value)} className={inputCls} required />
                </div>
                <div>
                  <label className={labelCls}>
                    {srvCfg?.countryLabel?.[locale] || t('country', locale)} <span className="text-red-500">*</span>
                  </label>
                  <CountrySelect
                    value={country}
                    onChange={setCountry}
                    required
                    placeholder={t('selectCountry', locale)}
                  />
                </div>
                <div>
                  <label className={labelCls}>
                    {srvCfg?.emailLabel?.[locale] || t('email', locale)} <span className="text-red-500">*</span>
                  </label>
                  <input type="email" value={email} onChange={e => setEmail(e.target.value)} className={inputCls} required />
                </div>
                <div className="sm:col-span-2">
                  <label className={labelCls}>
                    {srvCfg?.phoneLabel?.[locale] || t('phone', locale)}
                  </label>
                  <input type="tel" value={phone} onChange={e => setPhone(e.target.value)} className={inputCls} />
                </div>
              </div>

              {/* Selected Service Card (Locked based on clicked card) */}
              {activeService && (
                <div>
                  <label className={labelCls}>
                    {srvCfg?.servicesLabel?.[locale] || t('services', locale)}
                  </label>
                  <div className="flex items-center gap-3.5 p-3.5 rounded-xl border border-slate-200/90 bg-slate-50/80 shadow-2xs">
                    <div className={`w-10 h-10 rounded-xl ${activeService.colorClass || 'bg-brandNavy'} flex items-center justify-center shrink-0 text-white shadow-xs`}>
                      <i className={`${activeService.iconClass || 'fa-solid fa-briefcase'} text-sm`}></i>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-bold text-slate-900 leading-snug truncate">
                        {getLocalizedText(activeService.title || (activeService as any).name, locale)}
                      </div>
                      {(activeService.targetAudience || activeService.description || (activeService as any).subtitle) && (
                        <div className="text-xs text-slate-500 truncate mt-0.5">
                          {getLocalizedText(activeService.targetAudience || activeService.description || (activeService as any).subtitle, locale)}
                        </div>
                      )}
                    </div>
                    <div className="shrink-0 flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200/80 text-[11px] font-semibold text-emerald-700">
                      <i className="fa-solid fa-check text-[9px]"></i>
                      <span>{srvCfg?.selectedBadge?.[locale] || t('selectedBadge', locale)}</span>
                    </div>
                  </div>

                  {/* Multiple-select Service Scope Items */}
                  {(() => {
                    const matchedPillar = (pillarServices || []).find(
                      (p: any) => p.id === activeService.id || p.id === preselectedServiceId
                    );
                    const rawItems: any[] =
                      Array.isArray((activeService as any).items) && (activeService as any).items.length > 0
                        ? (activeService as any).items
                        : Array.isArray((matchedPillar as any)?.items) && (matchedPillar as any).items.length > 0
                        ? (matchedPillar as any).items
                        : Array.isArray((activeService as any).scope?.[locale]) && (activeService as any).scope[locale].length > 0
                        ? (activeService as any).scope[locale]
                        : Array.isArray((activeService as any).scope?.AZ) && (activeService as any).scope.AZ.length > 0
                        ? (activeService as any).scope.AZ
                        : Array.isArray((activeService as any).scope?.EN) && (activeService as any).scope.EN.length > 0
                        ? (activeService as any).scope.EN
                        : [];
                    const itemLabels: string[] = Array.from(
                      new Set([
                        ...rawItems
                          .map((it: any) =>
                            typeof it === 'string'
                              ? it
                              : it.title
                              ? getLocalizedText(it.title, locale)
                              : getLocalizedText(it, locale)
                          )
                          .filter(Boolean),
                        ...(preselectedItems || []),
                      ])
                    );
                    if (itemLabels.length === 0) return null;
                    return (
                      <div className="mt-3">
                        <div className="flex items-center justify-between mb-1.5">
                          <span className="text-[11px] font-semibold text-slate-600">
                            {t('scopeItemsTitle', locale)}
                          </span>
                          {selectedItems.length > 0 && (
                            <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                              {selectedItems.length} {t('selectedBadge', locale)}
                            </span>
                          )}
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                          {itemLabels.map((itemLabel, idx) => {
                            const isChecked = selectedItems.includes(itemLabel);
                            return (
                              <button
                                key={idx}
                                type="button"
                                role="checkbox"
                                aria-checked={isChecked}
                                onClick={() => toggleModalItem(itemLabel)}
                                className={`text-left px-2.5 py-2 rounded-lg border text-xs flex items-center gap-2 transition-all cursor-pointer ${
                                  isChecked
                                    ? 'bg-emerald-50/70 border-emerald-400 text-emerald-900 font-semibold shadow-2xs'
                                    : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                                }`}
                              >
                                <span
                                  className={`w-4 h-4 rounded flex items-center justify-center shrink-0 text-[9px] border transition-colors ${
                                    isChecked
                                      ? 'bg-emerald-600 border-emerald-600 text-white'
                                      : 'bg-white border-slate-300 text-transparent'
                                  }`}
                                >
                                  <i className="fa-solid fa-check"></i>
                                </span>
                                <span className="leading-snug">{itemLabel}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })()}
                </div>
              )}

              {/* Details */}
              <div>
                <label className={labelCls}>{srvCfg?.detailsLabel?.[locale] || t('details', locale)}</label>
                <textarea
                  value={details}
                  onChange={e => setDetails(e.target.value)}
                  placeholder={srvCfg?.detailsPlaceholder?.[locale] || ''}
                  rows={3}
                  className="w-full px-3 py-2.5 text-sm bg-white border border-slate-200 rounded-md text-slate-900 focus:outline-none focus:border-slate-400 resize-none transition-colors"
                />
              </div>
            </form>

            {/* Sticky footer */}
            <div className="shrink-0 px-5 py-3.5 border-t border-slate-200 bg-white flex items-center gap-3 justify-end">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-sm font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer transition-colors"
              >
                {srvCfg?.cancelButton?.[locale] || t('cancel', locale)}
              </button>
              <button
                type="submit"
                form="svc-form"
                disabled={loading}
                className="flex-1 sm:flex-none px-6 py-2 bg-slate-800 hover:bg-slate-700 text-white text-sm font-medium rounded-lg cursor-pointer transition-colors disabled:opacity-60 flex items-center justify-center gap-2"
              >
                {loading ? (
                  <>
                    <i className="fa-solid fa-spinner fa-spin text-xs"></i>
                    <span>...</span>
                  </>
                ) : (
                  srvCfg?.submitButton?.[locale] || t('submit', locale)
                )}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
