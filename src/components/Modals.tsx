import React, { useState, useEffect } from 'react';
import {
  IncotermCode,
  Locale,
  ProducerApplication,
  ProductItem,
  RFQLineItem,
  RFQSubmission,
  ViewMode,
  getLocalizedText,
} from '../types';
import {
  CORRIDOR_ROUTES,
  INCOTERMS_GUIDE,
  PRODUCTS_CATALOG,
} from '../data/translations';
import { useLocalization } from '../context/LocalizationContext';
import { CountrySelect } from './CountrySelect';
import { SafeImage } from './SafeImage';

// ── Modal localization strings ─────────────────────────────────────────────
const ML: Record<string, Record<string, string>> = {
  // RFQ Modal
  rfqTitle: { AZ: 'Rəsmi İxrac Qiymət Sorğusu (RFQ)', RU: 'Запрос коммерческого предложения (RFQ)', TR: 'Resmi İhracat Fiyat Teklifi (RFQ)', AR: 'طلب عرض سعر التصدير الرسمي (RFQ)', ES: 'Solicitud de Cotización de Exportación (RFQ)', EN: 'Request an Official Export Quotation (RFQ)' },
  cancel:   { AZ: 'Ləğv et', RU: 'Отмена', TR: 'İptal', AR: 'إلغاء', ES: 'Cancelar', EN: 'Cancel' },
  submitRfq: { AZ: 'RFQ Göndər & Sənəd Yarat', RU: 'Отправить RFQ & Создать досье', TR: 'RFQ Gönder & Dosya Oluştur', AR: 'إرسال RFQ وإنشاء الملف', ES: 'Enviar RFQ y Generar Expediente', EN: 'Submit RFQ & Generate Official Dossier' },
  rfqErrRequired: { AZ: 'Zəhmət olmasa şirkətin adını, təyinat ölkəsini, əlaqə şəxsini və e-poçtu daxil edin.', RU: 'Пожалуйста, укажите название компании, страну назначения, контактное лицо и e-mail.', TR: 'Lütfen şirket adını, varış ülkesini, yetkili kişiyi ve e-postayı girin.', AR: 'يرجى إدخال اسم الشركة والبلد المقصد وجهة الاتصال والبريد الإلكتروني.', ES: 'Por favor ingrese el nombre de la empresa, país de destino, persona de contacto y correo electrónico.', EN: 'Please complete company name, destination country, contact person, and business email.' },
  rfqErrCommodity: { AZ: 'Zəhmət olmasa bütün sətirlər üçün məhsulu, hədəf miqdarını və vahidi qeyd edin.', RU: 'Пожалуйста, укажите наименование товара, объем и единицу измерения для всех позиций.', TR: 'Lütfen tüm kalemler için ürün, hedef miktar ve birimi belirtin.', AR: 'يرجى تحديد السلعة والكمية والوحدة لجميع البنود.', ES: 'Por favor especifique el producto, volumen y unidad para todas las líneas.', EN: 'Please specify the commodity name, target volume, and unit for all line items.' },
  rfqErrEmail: { AZ: 'Zəhmət olmasa düzgün e-poçt ünvanı daxil edin.', RU: 'Пожалуйста, введите корректный адрес электронной почты.', TR: 'Lütfen geçerli bir e-posta adresi girin.', AR: 'يرجى إدخال عنوان بريد إلكتروني صحيح.', ES: 'Por favor ingrese un correo electrónico válido.', EN: 'Please enter a valid email address.' },
  fullNameTitle: { AZ: 'Ad, Soyad & Vəzifə', RU: 'ФИО и должность', TR: 'Ad Soyad & Unvan', AR: 'الاسم الكامل والمسمى الوظيفي', ES: 'Nombre completo y cargo', EN: 'Full Name & Title' },
  fullNamePlaceholder: { AZ: 'Ad Soyad & Vəzifə', RU: 'Имя Фамилия & Должность', TR: 'Ad Soyad & Unvan', AR: 'الاسم الكامل والمسمى الوظيفي', ES: 'Nombre Apellido & Cargo', EN: 'Full Name & Title' },
  notesPlaceholder: { AZ: 'Kalibr, özəl etiket qablaşdırması, çatdırılma cədvəli və ya akkreditiv şərtlərini bildirin...', RU: 'Укажите калибр, упаковку под частной маркой, график поставки или условия аккредитива...', TR: 'Kalibraj, özel etiket ambalaj, teslimat takvimi veya akreditif şartlarını belirtin...', AR: 'حدد المعيار والتغليف والجدول الزمني للتسليم أو شروط الاعتماد المستندي...', ES: 'Especifique calibre, embalaje de marca privada, calendario de entrega o términos de carta de crédito...', EN: 'Specify caliber, private label packaging, delivery schedule, or documentary letter of credit terms...' },
  addCertPlaceholder: { AZ: 'Sertifikat əlavə et (məs. BRC Qida Təhlükəsizliyi)...', RU: 'Добавить сертификат (напр. BRC Food Safety)...', TR: 'Sertifika ekle (ör. BRC Gıda Güvenliği)...', AR: 'إضافة شهادة (مثل BRC لسلامة الغذاء)...', ES: 'Agregar certificado (ej. BRC Seguridad Alimentaria)...', EN: 'Add custom certificate (e.g. BRC Food Safety)...' },
  removeItem: { AZ: 'Elementi sil', RU: 'Удалить элемент', TR: 'Öğeyi kaldır', AR: 'إزالة العنصر', ES: 'Eliminar elemento', EN: 'Remove item' },
  transportModeTitle: { AZ: 'Daşıma Şəkli', RU: 'Способ доставки', TR: 'Taşıma Şekli', AR: 'طريقة النقل', ES: 'Modo de Transporte', EN: 'Transport Mode' },
  transportMode: { AZ: 'Daşıma Şəkli / Logistika', RU: 'Способ перевозки / Логистика', TR: 'Taşıma Şekli / Lojistik', AR: 'طريقة النقل / اللوجستيات', ES: 'Modo de Transporte / Logística', EN: 'Transport Mode / Logistics' },
  selectTransportMode: { AZ: 'Daşıma şəkli seçin...', RU: 'Выберите способ доставки...', TR: 'Taşıma şekli seçin...', AR: 'اختر طريقة النقل...', ES: 'Seleccionar modo...', EN: 'Select transport mode...' },
  // Producer Modal
  producerTitle: { AZ: 'İstehsalçı İxrac Qeydiyyatı & Alıcı Uyğunlaşdırması', RU: 'Регистрация производителя для экспорта', TR: 'Üretici İhracat Kaydı & Alıcı Eşleştirme', AR: 'تسجيل المصنّع للتصدير ومطابقة المشتري', ES: 'Registro de Productor para Exportación', EN: 'Producer Export Onboarding & Global Buyer Matchmaking' },
  submitProducer: { AZ: 'İstehsalçı Qeydiyyatı & Sənəd Yarat', RU: 'Зарегистрировать производителя & Создать досье', TR: 'Üreticiyi Kaydet & Dosya Oluştur', AR: 'تسجيل المنتج وإنشاء الملف', ES: 'Registrar Productor e Emitir Expediente', EN: 'Register Producer & Issue Dossier' },
  prodErrRequired: { AZ: 'Zəhmət olmasa müəssisə adını, VÖEN, əsas ixrac məhsulunu və e-poçtu daxil edin.', RU: 'Пожалуйста, укажите название предприятия, VOEN, основной экспортный продукт и e-mail.', TR: 'Lütfen işletme adını, VÖEN, ana ihracat ürünü ve e-postayı girin.', AR: 'يرجى إدخال اسم الشركة ورقم VOEN والمنتج الرئيسي وعنوان البريد الإلكتروني.', ES: 'Por favor ingrese el nombre de la empresa, VOEN, producto principal de exportación y correo electrónico.', EN: 'Please enter your enterprise name, VOEN tax number, main export product, and email.' },
  prodErrEmail: { AZ: 'Zəhmət olmasa düzgün e-poçt ünvanı daxil edin.', RU: 'Введите корректный адрес электронной почты.', TR: 'Geçerli bir e-posta adresi girin.', AR: 'أدخل بريدًا إلكترونيًا صحيحًا.', ES: 'Ingrese un correo electrónico válido.', EN: 'Please enter a valid email address.' },
  exportReadiness: { AZ: 'İxraca Hazırlıq İndeksi:', RU: 'Индекс готовности к экспорту:', TR: 'İhracata Hazırlık İndeksi:', AR: 'مؤشر الاستعداد للتصدير:', ES: 'Índice de Preparación para la Exportación:', EN: 'Export Readiness Index:' },
  mandateActive: { AZ: 'Mandate Aktiv', RU: 'Мандат активен', TR: 'Yetki Aktif', AR: 'التفويض نشط', ES: 'Mandato Activo', EN: 'Mandate Active' },
  selectMandate: { AZ: 'Mandate Seç', RU: 'Выбрать мандат', TR: 'Yetki Seç', AR: 'اختر التفويض', ES: 'Seleccionar Mandato', EN: 'Select Mandate' },
  // Search Modal
  searchPlaceholder: { AZ: 'Məhsul adı, HS kodu (məs. 080222) və ya bölgə ilə axtar...', RU: 'Поиск по наименованию товара, коду HS или региону...', TR: 'Ürün adı, HS kodu veya bölgeye göre ara...', AR: 'ابحث باسم السلعة أو رمز HS أو المنطقة...', ES: 'Buscar por nombre de producto, código HS o región...', EN: 'Search by commodity name, HS Code (e.g. 080222, 5701, 2515), or region...' },
  requestBtn: { AZ: 'Sorğu Göndər', RU: 'Запросить', TR: 'Talep Et', ES: 'Solicitar', AR: 'طلب', EN: 'Request' },
  // Remaining RFQ / Producer / Dossier UI strings (6 languages)
  addCommodityLine: { AZ: 'Məhsul Sətri Əlavə Et', EN: 'Add Commodity Line', TR: 'Ürün Satırı Ekle', RU: 'Добавить позицию', AR: 'إضافة بند سلعة', ES: 'Agregar línea de producto' },
  customProduct: { AZ: 'Xüsusi Məhsul', EN: 'Custom Product', TR: 'Özel Ürün', RU: 'Другой товар', AR: 'منتج مخصص', ES: 'Producto personalizado' },
  phCommodity: { AZ: 'məs. Orqanik Nar Şirəsi', EN: 'e.g. Organic Pomegranate Juice', TR: 'ör. Organik Nar Suyu', RU: 'напр. Органический гранатовый сок', AR: 'مثال: عصير رمان عضوي', ES: 'ej. Jugo de Granada Orgánico' },
  phQty: { AZ: 'məs. 20', EN: 'e.g. 20', TR: 'ör. 20', RU: 'напр. 20', AR: 'مثال: 20', ES: 'ej. 20' },
  selectUnit: { AZ: 'Vahid seçin...', EN: 'Select Unit...', TR: 'Birim seçin...', RU: 'Выберите единицу...', AR: 'اختر الوحدة...', ES: 'Seleccionar unidad...' },
  phPort: { AZ: 'məs. Konstansa, Poti, Mersin, Rotterdam...', EN: 'e.g. Constanța, Poti, Mersin, Rotterdam...', TR: 'ör. Köstence, Poti, Mersin, Rotterdam...', RU: 'напр. Констанца, Поти, Мерсин, Роттердам...', AR: 'مثال: كونستانتا، بوتي، مرسين، روتردام...', ES: 'ej. Constanza, Poti, Mersin, Róterdam...' },
  phBuyerCompany: { AZ: 'məs. EuroAgro Commodities GmbH', EN: 'e.g. EuroAgro Commodities GmbH', TR: 'ör. EuroAgro Commodities GmbH', RU: 'напр. EuroAgro Commodities GmbH', AR: 'مثال: EuroAgro Commodities GmbH', ES: 'ej. EuroAgro Commodities GmbH' },
  selectDestCountry: { AZ: 'Təyinat ölkəsini seçin...', EN: 'Select Destination Country...', TR: 'Varış ülkesini seçin...', RU: 'Выберите страну назначения...', AR: 'اختر بلد الوجهة...', ES: 'Seleccionar país de destino...' },
  phProducerCompany: { AZ: 'məs. Zaqatala Agro Processing MMC', EN: 'e.g. Zaqatala Agro Processing LLC', TR: 'ör. Zaqatala Agro Processing Ltd.', RU: 'напр. Zaqatala Agro Processing LLC', AR: 'مثال: Zaqatala Agro Processing LLC', ES: 'ej. Zaqatala Agro Processing LLC' },
  selectEconRegion: { AZ: 'İqtisadi regionu seçin...', EN: 'Select Economic Region...', TR: 'Ekonomik bölgeyi seçin...', RU: 'Выберите экономический регион...', AR: 'اختر المنطقة الاقتصادية...', ES: 'Seleccionar región económica...' },
  phProducerProduct: { AZ: 'məs. Qovrulmuş Fındıq Ləpəsi', EN: 'e.g. Roasted Hazelnut Kernels', TR: 'ör. Kavrulmuş Fındık İçi', RU: 'напр. Жареное ядро фундука', AR: 'مثال: لب البندق المحمص', ES: 'ej. Avellanas tostadas' },
  phHsCode: { AZ: 'məs. 080222', EN: 'e.g. 080222', TR: 'ör. 080222', RU: 'напр. 080222', AR: 'مثال: 080222', ES: 'ej. 080222' },
  phCapacity: { AZ: 'məs. 100 Ton / Ay', EN: 'e.g. 100 MT / Month', TR: 'ör. 100 Ton / Ay', RU: 'напр. 100 тонн / мес', AR: 'مثال: 100 طن / شهر', ES: 'ej. 100 TM / Mes' },
  phAddCertShort: { AZ: 'Sertifikat əlavə et (məs. HACCP)...', EN: 'Add a certification (e.g. HACCP)...', TR: 'Sertifika ekle (ör. HACCP)...', RU: 'Добавить сертификат (напр. HACCP)...', AR: 'أضف شهادة (مثل HACCP)...', ES: 'Agregar certificación (ej. HACCP)...' },
  phAddDest: { AZ: 'Hədəf ölkə əlavə et (məs. Yaponiya)...', EN: 'Add a destination (e.g. Japan)...', TR: 'Hedef ülke ekle (ör. Japonya)...', RU: 'Добавить направление (напр. Япония)...', AR: 'أضف وجهة (مثل اليابان)...', ES: 'Agregar destino (ej. Japón)...' },
  dossierSaved: { AZ: 'Yerli Reyestrə Saxlanıldı · Rəsmi Çap Sənədi', EN: 'Saved to Local Registry · Official Printable Dossier', TR: 'Yerel Kayda Alındı · Resmi Yazdırılabilir Dosya', RU: 'Сохранено в реестре · Официальное досье', AR: 'تم الحفظ في السجل · ملف رسمي قابل للطباعة', ES: 'Guardado en registro · Expediente oficial imprimible' },
  exportJson: { AZ: 'JSON Yüklə', EN: 'Export JSON', TR: 'JSON İndir', RU: 'Экспорт JSON', AR: 'تصدير JSON', ES: 'Exportar JSON' },
  commodityDesc: { AZ: 'Məhsul Təsviri', EN: 'Commodity Description', TR: 'Ürün Açıklaması', RU: 'Описание товара', AR: 'وصف السلعة', ES: 'Descripción del producto' },
  requestedVolume: { AZ: 'Tələb Olunan Həcm', EN: 'Requested Volume', TR: 'Talep Edilen Miktar', RU: 'Запрашиваемый объем', AR: 'الكمية المطلوبة', ES: 'Volumen solicitado' },
  // Full 6-language coverage for RFQ, Producer & Dossier labels
  sec1Commodities: { AZ: '1. Seçilmiş Azərbaycan Məhsulları və HS Kodları', EN: '1. Selected Azerbaijani Commodities & HS Codes', TR: '1. Seçilen Azerbaycan Ürünleri ve HS Kodları', RU: '1. Выбранные азербайджанские товары и коды ТН ВЭД', AR: '1. السلع الأذربيجانية المختارة ورموز النظام المنسق (HS)', ES: '1. Productos azerbaiyanos seleccionados y códigos HS' },
  catalogBtn: { AZ: 'Kataloq', EN: 'Catalog', TR: 'Katalog', RU: 'Каталог', AR: 'الكتالوج', ES: 'Catálogo' },
  commodityHsLabel: { AZ: 'Məhsul / HS Kodu *', EN: 'Commodity / HS Code *', TR: 'Ürün / HS Kodu *', RU: 'Товар / Код HS *', AR: 'السلعة / رمز HS *', ES: 'Producto / Código HS *' },
  selectCommodityOpt: { AZ: 'Azərbaycan Məhsulu / HS Kodu seçin...', EN: 'Select Azerbaijani Commodity / HS Code...', TR: 'Azerbaycan Ürünü / HS Kodu seçin...', RU: 'Выберите азербайджанский товар / код HS...', AR: 'اختر السلعة الأذربيجانية / رمز HS...', ES: 'Seleccione producto azerbaiyano / código HS...' },
  targetVolume: { AZ: 'Hədəf Həcm *', EN: 'Target Volume *', TR: 'Hedef Miktar *', RU: 'Целевой объем *', AR: 'الكمية المستهدفة *', ES: 'Volumen objetivo *' },
  unitLabel: { AZ: 'Vahid *', EN: 'Unit *', TR: 'Birim *', RU: 'Единица *', AR: 'الوحدة *', ES: 'Unidad *' },
  incotermsBasis: { AZ: 'Incoterms® 2020 Əsası', EN: 'Incoterms® 2020 Basis', TR: 'Incoterms® 2020 Teslim Şekli', RU: 'Базис Incoterms® 2020', AR: 'أساس شروط Incoterms® 2020', ES: 'Base Incoterms® 2020' },
  destPortTerminal: { AZ: 'Təyinat Limanı / Terminal', EN: 'Destination Port / Terminal', TR: 'Varış Limanı / Terminal', RU: 'Порт / терминал назначения', AR: 'ميناء / محطة الوجهة', ES: 'Puerto / Terminal de destino' },
  sec2Certs: { AZ: '2. Tələb Olunan İxrac və Keyfiyyət Sertifikatları', EN: '2. Required Export & Quality Dossier Certificates', TR: '2. Gerekli İhracat ve Kalite Sertifikaları', RU: '2. Требуемые экспортные и качественные сертификаты', AR: '2. شهادات التصدير والجودة المطلوبة', ES: '2. Certificados de exportación y calidad requeridos' },
  addBtnShort: { AZ: '+ Əlavə et', EN: '+ Add', TR: '+ Ekle', RU: '+ Добавить', AR: '+ إضافة', ES: '+ Añadir' },
  sec3Buyer: { AZ: '3. Beynəlxalq Alıcı / Tədarük Məsulunun Məlumatları', EN: '3. International Buyer / Procurement Officer Credentials', TR: '3. Uluslararası Alıcı / Satın Alma Yetkilisi Bilgileri', RU: '3. Данные международного покупателя / закупщика', AR: '3. بيانات المشتري الدولي / مسؤول المشتريات', ES: '3. Datos del comprador internacional / responsable de compras' },
  buyerCompanyLabel: { AZ: 'Alıcı Şirkət Adı *', EN: 'Buyer Company Name *', TR: 'Alıcı Şirket Adı *', RU: 'Название компании покупателя *', AR: 'اسم الشركة المشترية *', ES: 'Nombre de la empresa compradora *' },
  destCountryLabel: { AZ: 'Təyinat Ölkəsi *', EN: 'Destination Country *', TR: 'Varış Ülkesi *', RU: 'Страна назначения *', AR: 'بلد الوجهة *', ES: 'País de destino *' },
  corpEmailLabel: { AZ: 'Korporativ E-poçt *', EN: 'Corporate Email *', TR: 'Kurumsal E-posta *', RU: 'Корпоративный e-mail *', AR: 'البريد الإلكتروني الرسمي *', ES: 'Correo corporativo *' },
  phoneWhatsappLabel: { AZ: 'Telefon / WhatsApp', EN: 'Phone / WhatsApp', TR: 'Telefon / WhatsApp', RU: 'Телефон / WhatsApp', AR: 'الهاتف / واتساب', ES: 'Teléfono / WhatsApp' },
  techSpecsLabel: { AZ: 'Texniki Xüsusiyyətlər, Qablaşdırma və Ödəniş Şərtləri (L/C, TT, Escrow)', EN: 'Technical Specifications, Packaging & Payment Terms (L/C, TT, Escrow)', TR: 'Teknik Özellikler, Ambalaj ve Ödeme Koşulları (L/C, TT, Escrow)', RU: 'Технические требования, упаковка и условия оплаты (L/C, TT, Escrow)', AR: 'المواصفات الفنية والتغليف وشروط الدفع (L/C، TT، Escrow)', ES: 'Especificaciones técnicas, embalaje y condiciones de pago (L/C, TT, Escrow)' },
  // Producer modal labels
  enterpriseNameLabel: { AZ: 'Azərbaycan Müəssisəsi / Aqro-Klaster Adı *', EN: 'Azerbaijani Enterprise / Agro-Cluster Name *', TR: 'Azerbaycan İşletmesi / Agro-Küme Adı *', RU: 'Азербайджанское предприятие / Агрокластер *', AR: 'اسم المؤسسة الأذربيجانية / المجمع الزراعي *', ES: 'Nombre de empresa / agroclúster azerbaiyano *' },
  econRegionLabel: { AZ: 'İqtisadi Region (14 Klaster)', EN: 'Economic Region (14 Clusters)', TR: 'Ekonomik Bölge (14 Küme)', RU: 'Экономический регион (14 кластеров)', AR: 'المنطقة الاقتصادية (14 تجمعاً)', ES: 'Región económica (14 clústeres)' },
  primaryProductLabel: { AZ: 'Əsas İxrac Məhsulu *', EN: 'Primary Export Product *', TR: 'Ana İhracat Ürünü *', RU: 'Основной экспортный продукт *', AR: 'منتج التصدير الرئيسي *', ES: 'Producto principal de exportación *' },
  monthlyCapLabel: { AZ: 'Aylıq İstehsal Həcmi', EN: 'Monthly Capacity', TR: 'Aylık Kapasite', RU: 'Месячная мощность', AR: 'الطاقة الشهرية', ES: 'Capacidad mensual' },
  activeCertsLabel: { AZ: 'Mövcud Uyğunluq Sertifikatları', EN: 'Active Compliance Certifications', TR: 'Mevcut Uygunluk Sertifikaları', RU: 'Действующие сертификаты соответствия', AR: 'شهادات المطابقة النشطة', ES: 'Certificaciones de cumplimiento activas' },
  priorityMarketsLabel: { AZ: 'Prioritet İxrac Bazarları', EN: 'Priority Export Destinations', TR: 'Öncelikli İhracat Pazarları', RU: 'Приоритетные рынки экспорта', AR: 'وجهات التصدير ذات الأولوية', ES: 'Destinos de exportación prioritarios' },
  exportDirectorLabel: { AZ: 'İxrac Direktoru / Əlaqə Şəxsi', EN: 'Export Director / Contact', TR: 'İhracat Direktörü / İlgili Kişi', RU: 'Директор по экспорту / Контакт', AR: 'مدير التصدير / جهة الاتصال', ES: 'Director de exportación / Contacto' },
  officialEmailLabel: { AZ: 'Rəsmi E-poçt *', EN: 'Official Email *', TR: 'Resmi E-posta *', RU: 'Официальный e-mail *', AR: 'البريد الإلكتروني الرسمي *', ES: 'Correo oficial *' },
  printSavePdf: { AZ: 'Çap Et / PDF Saxla', EN: 'Print / Save PDF', TR: 'Yazdır / PDF Kaydet', RU: 'Печать / Сохранить PDF', AR: 'طباعة / حفظ PDF', ES: 'Imprimir / Guardar PDF' },
  productNameLabel: { AZ: 'Məhsul Adı *', EN: 'Product Name *', TR: 'Ürün Adı *', RU: 'Наименование товара *', AR: 'اسم المنتج *', ES: 'Nombre del producto *' },
  unitMT: { AZ: 'Ton (Metrik Ton)', EN: 'MT (Metric Tons)', TR: 'Ton (Metrik Ton)', RU: 'Тонны (МТ)', AR: 'طن متري (MT)', ES: 'Toneladas métricas (MT)' },
  unit20FCL: { AZ: '20ft Konteyner (FCL)', EN: '20ft FCL', TR: '20ft Konteyner (FCL)', RU: '20ft контейнер (FCL)', AR: 'حاوية 20 قدم (FCL)', ES: 'Contenedor 20ft (FCL)' },
  unit40FCL: { AZ: '40ft Konteyner (FCL)', EN: '40ft FCL', TR: '40ft Konteyner (FCL)', RU: '40ft контейнер (FCL)', AR: 'حاوية 40 قدم (FCL)', ES: 'Contenedor 40ft (FCL)' },
  unitM2: { AZ: 'm² (Plitə / Xalça)', EN: 'm² (Slabs/Rugs)', TR: 'm² (Plaka / Halı)', RU: 'м² (Плиты / Ковры)', AR: 'م² (ألواح / سجاد)', ES: 'm² (Placas / Alfombras)' },
  unitUnits: { AZ: 'Ədəd / Partiya', EN: 'Units / Lots', TR: 'Adet / Parti', RU: 'Штуки / Партии', AR: 'وحدات / شحنات', ES: 'Unidades / Lotes' },
  taxIdLabel: { AZ: 'VÖEN / Vergi Nömrəsi *', EN: 'Tax ID (VÖEN / TIN) *', TR: 'Vergi No (VÖEN / TIN) *', RU: 'ИНН / VÖEN *', AR: 'الرقم الضريبي (VÖEN / TIN) *', ES: 'NIF / VÖEN *' },
  taxIdPh: { AZ: '10 rəqəmli VÖEN', EN: '10-digit VÖEN', TR: '10 haneli VÖEN', RU: '10-значный VÖEN', AR: 'رقم VÖEN من 10 أرقام', ES: 'VÖEN de 10 dígitos' },
  hsCodeLabel: { AZ: 'HS Kodu', EN: 'HS Code', TR: 'HS Kodu', RU: 'Код ТН ВЭД (HS)', AR: 'رمز النظام المنسق (HS)', ES: 'Código HS' },
  phoneAzLabel: { AZ: 'Telefon (+994)', EN: 'Phone (+994)', TR: 'Telefon (+994)', RU: 'Телефон (+994)', AR: 'الهاتف (+994)', ES: 'Teléfono (+994)' },
  // Dossier modal labels
  sovereignAuth: { AZ: 'Rəsmi İxrac və Tədarük Portalı', EN: 'Sovereign Trade & Sourcing Authority', TR: 'Resmi İhracat ve Tedarik Portalı', RU: 'Официальный торговый и экспортный портал', AR: 'بوابة التجارة والتصدير الرسمية', ES: 'Autoridad Oficial de Comercio y Abastecimiento' },
  docRef: { AZ: 'SƏNƏD NÖMRƏSİ', EN: 'DOCUMENT REFERENCE', TR: 'BELGE REFERANSI', RU: 'НОМЕР ДОКУМЕНТА', AR: 'مرجع المستند', ES: 'REFERENCIA DEL DOCUMENTO' },
  issuedLabel: { AZ: 'Tarix:', EN: 'Issued:', TR: 'Tarih:', RU: 'Дата:', AR: 'تاريخ الإصدار:', ES: 'Emitido:' },
  buyerOrg: { AZ: 'Alıcı Təşkilat', EN: 'Buyer Organization', TR: 'Alıcı Kuruluş', RU: 'Организация покупателя', AR: 'المؤسسة المشترية', ES: 'Organización compradora' },
  procOfficer: { AZ: 'Tədarük Məsulu', EN: 'Procurement Officer', TR: 'Satın Alma Yetkilisi', RU: 'Ответственный за закупки', AR: 'مسؤول المشتريات', ES: 'Responsable de compras' },
  incotermPort: { AZ: 'Incoterms® 2020 və Liman', EN: 'Incoterms® 2020 & Port', TR: 'Incoterms® 2020 ve Liman', RU: 'Incoterms® 2020 и порт', AR: 'Incoterms® 2020 والميناء', ES: 'Incoterms® 2020 y Puerto' },
  dossierStatus: { AZ: 'Sənəd Statusu', EN: 'Dossier Status', TR: 'Dosya Durumu', RU: 'Статус досье', AR: 'حالة الملف', ES: 'Estado del expediente' },
  reqCommodities: { AZ: 'Tələb Olunan İxrac Məhsulları və HS Təsnifatı', EN: 'Requested Export Commodities & HS Classification', TR: 'Talep Edilen İhracat Ürünleri ve HS Sınıflandırması', RU: 'Запрошенные экспортные товары и коды HS', AR: 'السلع التصديرية المطلوبة وتصنيف HS', ES: 'Productos solicitados y clasificación HS' },
  reqExportCerts: { AZ: 'Tələb Olunan İxrac Sertifikatları', EN: 'Required Export Certificates', TR: 'Gerekli İhracat Sertifikaları', RU: 'Требуемые экспортные сертификаты', AR: 'شهادات التصدير المطلوبة', ES: 'Certificados de exportación requeridos' },
  buyerInstr: { AZ: 'Alıcı Qeydləri və Ödəniş Şərtləri', EN: 'Buyer Instructions & Payment Terms', TR: 'Alıcı Talimatları ve Ödeme Koşulları', RU: 'Примечания покупателя и условия оплаты', AR: 'تعليمات المشتري وشروط الدفع', ES: 'Instrucciones y condiciones de pago' },
  azProducer: { AZ: 'Azərbaycan İstehsalçısı', EN: 'Azerbaijani Producer', TR: 'Azerbaycan Üreticisi', RU: 'Азербайджанский производитель', AR: 'المنتج الأذربيجاني', ES: 'Productor azerbaiyano' },
  econRegionShort: { AZ: 'İqtisadi Region', EN: 'Economic Region', TR: 'Ekonomik Bölge', RU: 'Экономический регион', AR: 'المنطقة الاقتصادية', ES: 'Región económica' },
  readinessScoreLbl: { AZ: 'Hazırlıq Balı', EN: 'Readiness Score', TR: 'Hazırlık Puanı', RU: 'Индекс готовности', AR: 'درجة الجاهزية', ES: 'Índice de preparación' },
  assignedDesk: { AZ: 'Təyin Edilmiş Masa', EN: 'Assigned Desk', TR: 'Atanan Masa', RU: 'Назначенный отдел', AR: 'المكتب المعيّن', ES: 'Mesa asignada' },
  exportCommHs: { AZ: 'İxrac Məhsulu və HS Kodu', EN: 'Export Commodity & HS Code', TR: 'İhracat Ürünü ve HS Kodu', RU: 'Экспортный товар и код HS', AR: 'سلعة التصدير ورمز HS', ES: 'Producto de exportación y código HS' },
  declCapacity: { AZ: 'Bəyan Edilmiş Aylıq Həcm', EN: 'Declared Monthly Capacity', TR: 'Beyan Edilen Aylık Kapasite', RU: 'Заявленная месячная мощность', AR: 'الطاقة الشهرية المعلنة', ES: 'Capacidad mensual declarada' },
  outsourcedDesk: { AZ: 'İxrac İdarəetmə Masası', EN: 'Outsourced Export Desk', TR: 'Dış İhracat Masası', RU: 'Экспортный офис', AR: 'مكتب التصدير الخارجي', ES: 'Mesa de exportación externa' },
  fullTurnkey: { AZ: 'Tam İxrac Mandatı', EN: 'Full Turnkey Mandate', TR: 'Tam Anahtar Teslim Yetki', RU: 'Полный мандат под ключ', AR: 'تفويض تصدير شامل', ES: 'Mandato integral llave en mano' },
  standardListing: { AZ: 'Standart Qeydiyyat', EN: 'Standard Listing', TR: 'Standart Kayıt', RU: 'Стандартная регистрация', AR: 'تسجيل قياسي', ES: 'Registro estándar' },
  verifiedCerts: { AZ: 'Təsdiqlənmiş Sertifikatlar', EN: 'Verified Certifications', TR: 'Doğrulanmış Sertifikalar', RU: 'Подтвержденные сертификаты', AR: 'الشهادات المعتمدة', ES: 'Certificaciones verificadas' },
  targetMarketsLbl: { AZ: 'Hədəf İxrac Bazarları', EN: 'Target Export Markets', TR: 'Hedef İhracat Pazarları', RU: 'Целевые экспортные рынки', AR: 'أسواق التصدير المستهدفة', ES: 'Mercados objetivo de exportación' },
  dossierFootLeft: { AZ: 'AZEXBUY Rəsmi B2B Ticarət Portalı · Milli İxrac Şəbəkəsi', EN: 'AZEXBUY Official B2B Trade Portal · National Export Network', TR: 'AZEXBUY Resmi B2B Ticaret Portalı · Ulusal İhracat Ağı', RU: 'AZEXBUY Официальный B2B торговый портал · Национальная экспортная сеть', AR: 'بوابة AZEXBUY الرسمية للتجارة B2B · شبكة التصدير الوطنية', ES: 'Portal Comercial Oficial B2B AZEXBUY · Red Nacional de Exportación' },
  dossierFootRight: { AZ: 'Incoterms® 2020 ICC Rəsmi Qaydalarına Uyğundur', EN: 'Incoterms® 2020 ICC Official Rules Compliant', TR: 'Incoterms® 2020 ICC Resmi Kurallarına Uygundur', RU: 'Соответствует официальным правилам ICC Incoterms® 2020', AR: 'متوافق مع قواعد ICC Incoterms® 2020 الرسمية', ES: 'Conforme a las reglas oficiales ICC Incoterms® 2020' },
  trendLabel: { AZ: 'Populyar:', EN: 'Trending:', TR: 'Popüler:', RU: 'Популярное:', AR: 'الأكثر بحثاً:', ES: 'Tendencias:' },
  noMatchTitle: { AZ: 'Uyğun nəticə tapılmadı', EN: 'No matching results found', TR: 'Eşleşen sonuç bulunamadı', RU: 'Совпадений не найдено', AR: 'لم يتم العثور على نتائج مطابقة', ES: 'No se encontraron resultados' },
  noMatchDesc: { AZ: 'Fərqli açar sözlə axtarın və ya birbaşa RFQ göndərin.', EN: 'Try another keyword or submit a direct RFQ.', TR: 'Farklı bir anahtar kelime deneyin veya doğrudan RFQ gönderin.', RU: 'Попробуйте другой запрос или отправьте прямой RFQ.', AR: 'جرّب كلمة مفتاحية أخرى أو أرسل طلب RFQ مباشرة.', ES: 'Pruebe otra palabra clave o envíe una RFQ directa.' },
};

const INCOTERM_LABELS: Record<string, Record<string, string>> = {
  EXW: { AZ: 'Zavoddan Təhvil', EN: 'Ex Works', TR: 'İşyerinde Teslim', RU: 'Франко-завод', AR: 'التسليم في المصنع', ES: 'En fábrica' },
  FCA: { AZ: 'Daşıyıcıya Təhvil', EN: 'Free Carrier', TR: 'Taşıyıcıya Masrafsız', RU: 'Франко-перевозчик', AR: 'التسليم للناقل', ES: 'Franco porteador' },
  FOB: { AZ: 'Gəmidə Təhvil', EN: 'Free On Board', TR: 'Gemi Bordasında Teslim', RU: 'Франко-борт', AR: 'التسليم على ظهر السفينة', ES: 'Franco a bordo' },
  CIF: { AZ: 'Xərc, Sığorta və Fraxt', EN: 'Cost, Insurance & Freight', TR: 'Mal Bedeli, Sigorta ve Navlun', RU: 'Стоимость, страхование и фрахт', AR: 'التكلفة والتأمين والشحن', ES: 'Costo, seguro y flete' },
  CFR: { AZ: 'Xərc və Fraxt', EN: 'Cost & Freight', TR: 'Mal Bedeli ve Navlun', RU: 'Стоимость и фрахт', AR: 'التكلفة والشحن', ES: 'Costo y flete' },
  CPT: { AZ: 'Daşınma Ödənilmiş', EN: 'Carriage Paid To', TR: 'Taşıma Ödenmiş Olarak', RU: 'Фрахт/перевозка оплачены до', AR: 'النقل مدفوع حتى', ES: 'Transporte pagado hasta' },
  CIP: { AZ: 'Daşınma və Sığorta Ödənilmiş', EN: 'Carriage & Insurance Paid', TR: 'Taşıma ve Sigorta Ödenmiş', RU: 'Перевозка и страхование оплачены', AR: 'النقل والتأمين مدفوعان حتى', ES: 'Transporte y seguro pagados' },
  DAP: { AZ: 'Ünvanda Təhvil', EN: 'Delivered at Place', TR: 'Belirlenen Yerde Teslim', RU: 'Поставка в месте назначения', AR: 'التسليم في المكان المحدد', ES: 'Entregada en lugar' },
  DPU: { AZ: 'Boşaldılmış Təhvil', EN: 'Delivered at Place Unloaded', TR: 'Boşaltılmış Olarak Teslim', RU: 'Поставка на место выгрузки', AR: 'التسليم مع التفريغ', ES: 'Entregada en lugar descargada' },
  DDP: { AZ: 'Gömrük Ödənilmiş Təhvil', EN: 'Delivered Duty Paid', TR: 'Gümrük Vergileri Ödenmiş Teslim', RU: 'Поставка с оплатой пошлин', AR: 'التسليم خالص الرسوم الجمركية', ES: 'Entregada derechos pagados' },
};

const CERT_TRANSLATIONS: Record<string, Record<string, string>> = {
  'aqta fitosanitar sertifikatı': { AZ: 'AQTA Fitosanitar Sertifikatı', EN: 'AQTA Phytosanitary Certificate', TR: 'AQTA Bitki Sağlık Sertifikası', RU: 'Фитосанитарный сертификат AQTA', AR: 'شهادة الصحة النباتية (AQTA)', ES: 'Certificado Fitosanitario AQTA' },
  'eur.1 mənşə sertifikatı (ct-1)': { AZ: 'EUR.1 Mənşə Sertifikatı (CT-1)', EN: 'EUR.1 / CT-1 Certificate of Origin', TR: 'EUR.1 / CT-1 Menşe Şahadetnamesi', RU: 'Сертификат происхождения EUR.1 (CT-1)', AR: 'شهادة المنشأ EUR.1 (CT-1)', ES: 'Certificado de Origen EUR.1 (CT-1)' },
  'iso 22000 (qida təhlükəsizliyi)': { AZ: 'ISO 22000 (Qida Təhlükəsizliyi)', EN: 'ISO 22000 (Food Safety)', TR: 'ISO 22000 (Gıda Güvenliği)', RU: 'ISO 22000 (Пищевая безопасность)', AR: 'ISO 22000 (سلامة الغذاء)', ES: 'ISO 22000 (Seguridad Alimentaria)' },
  'halal sertifikatı': { AZ: 'Halal Sertifikatı', EN: 'Halal Certificate', TR: 'Helal Sertifikası', RU: 'Сертификат Халяль', AR: 'شهادة الحلال', ES: 'Certificado Halal' },
  'global g.a.p': { AZ: 'Global G.A.P', EN: 'GlobalG.A.P.', TR: 'GlobalG.A.P.', RU: 'GlobalG.A.P.', AR: 'شهادة GlobalG.A.P', ES: 'GlobalG.A.P.' },
  'brcgs food safety': { AZ: 'BRCGS Qida Təhlükəsizliyi', EN: 'BRCGS Food Safety', TR: 'BRCGS Gıda Güvenliği', RU: 'BRCGS Пищевая безопасность', AR: 'BRCGS لسلامة الغذاء', ES: 'BRCGS Seguridad Alimentaria' },
  'kosher sertifikatı': { AZ: 'Kosher Sertifikatı', EN: 'Kosher Certificate', TR: 'Koşer Sertifikası', RU: 'Сертификат Кошер', AR: 'شهادة الكوشر', ES: 'Certificado Kosher' },
  'haccp standartı': { AZ: 'HACCP Standartı', EN: 'HACCP Standard', TR: 'HACCP Standardı', RU: 'Стандарт HACCP', AR: 'معيار HACCP', ES: 'Estándar HACCP' },
  'organik / eko sertifikat': { AZ: 'Orqanik / Eko Sertifikat', EN: 'Organic / Eco Certificate', TR: 'Organik / Eko Sertifika', RU: 'Органический / Эко сертификат', AR: 'شهادة عضوية / بيئية', ES: 'Certificado Orgánico / Eco' },
  'aqta qida təhlükəsizliyi qeydiyyatı': { AZ: 'AQTA Qida Təhlükəsizliyi Qeydiyyatı', EN: 'AQTA Food Safety Registration', TR: 'AQTA Gıda Güvenliği Kaydı', RU: 'Регистрация пищевой безопасности AQTA', AR: 'تسجيل سلامة الغذاء AQTA', ES: 'Registro de Seguridad Alimentaria AQTA' },
  'iso 9001:2015 (keyfiyyət sistemi)': { AZ: 'ISO 9001:2015 (Keyfiyyət Sistemi)', EN: 'ISO 9001:2015 (Quality System)', TR: 'ISO 9001:2015 (Kalite Sistemi)', RU: 'ISO 9001:2015 (Система качества)', AR: 'ISO 9001:2015 (نظام الجودة)', ES: 'ISO 9001:2015 (Sistema de Calidad)' },
  'iso 22000 / fssc 22000 (qida təhlükəsizliyi)': { AZ: 'ISO 22000 / FSSC 22000 (Qida Təhlükəsizliyi)', EN: 'ISO 22000 / FSSC 22000 (Food Safety)', TR: 'ISO 22000 / FSSC 22000 (Gıda Güvenliği)', RU: 'ISO 22000 / FSSC 22000 (Пищевая безопасность)', AR: 'ISO 22000 / FSSC 22000 (سلامة الغذاء)', ES: 'ISO 22000 / FSSC 22000 (Seguridad Alimentaria)' },
  'haccp sertifikatı': { AZ: 'HACCP Sertifikatı', EN: 'HACCP Certificate', TR: 'HACCP Sertifikası', RU: 'Сертификат HACCP', AR: 'شهادة HACCP', ES: 'Certificado HACCP' },
  'global g.a.p sertifikatı': { AZ: 'Global G.A.P Sertifikatı', EN: 'GlobalG.A.P. Certificate', TR: 'GlobalG.A.P. Sertifikası', RU: 'Сертификат GlobalG.A.P.', AR: 'شهادة GlobalG.A.P', ES: 'Certificado GlobalG.A.P.' },
  'halal standart sertifikatı': { AZ: 'Halal Standart Sertifikatı', EN: 'Halal Standard Certificate', TR: 'Helal Standart Sertifikası', RU: 'Сертификат стандарта Халяль', AR: 'شهادة معيار الحلال', ES: 'Certificado Estándar Halal' },
  'eko / organic bioloji sertifikat': { AZ: 'Eko / Orqanik Bioloji Sertifikat', EN: 'Eco / Organic Bio Certificate', TR: 'Eko / Organik Biyolojik Sertifika', RU: 'Эко / Органический био-сертификат', AR: 'شهادة عضوية بيولوجية', ES: 'Certificado Biológico Orgánico' },
  'aqta registration': { AZ: 'AQTA Qeydiyyatı', EN: 'AQTA Registration', TR: 'AQTA Kaydı', RU: 'Регистрация AQTA', AR: 'تسجيل AQTA', ES: 'Registro AQTA' },
  'ct-1 / eur.1 eligible': { AZ: 'CT-1 / EUR.1 Uyğun', EN: 'CT-1 / EUR.1 Eligible', TR: 'CT-1 / EUR.1 Uygun', RU: 'Право на CT-1 / EUR.1', AR: 'مؤهل لشهادة CT-1 / EUR.1', ES: 'Elegible para CT-1 / EUR.1' },
  'halal certified': { AZ: 'Halal Sertifikatlı', EN: 'Halal Certified', TR: 'Helal Sertifikalı', RU: 'Сертифицировано Халяль', AR: 'معتمد حلال', ES: 'Certificado Halal' },
};

const MARKET_TRANSLATIONS: Record<string, Record<string, string>> = {
  'avropa ittifaqı (ai̇ / eu)': { AZ: 'Avropa İttifaqı (Aİ / EU)', EN: 'European Union (EU)', TR: 'Avrupa Birliği (AB / EU)', RU: 'Европейский Союз (ЕС)', AR: 'الاتحاد الأوروبي (EU)', ES: 'Unión Europea (UE)' },
  'avropa ittifaqı (ai / eu)': { AZ: 'Avropa İttifaqı (Aİ / EU)', EN: 'European Union (EU)', TR: 'Avrupa Birliği (AB / EU)', RU: 'Европейский Союз (ЕС)', AR: 'الاتحاد الأوروبي (EU)', ES: 'Unión Europea (UE)' },
  'rusiya federasiyası və mdb ölkələri': { AZ: 'Rusiya Federasiyası və MDB Ölkələri', EN: 'Russia & CIS Countries', TR: 'Rusya ve BDT Ülkeleri', RU: 'Россия и страны СНГ', AR: 'روسيا ودول رابطة الدول المستقلة', ES: 'Rusia y países de la CEI' },
  'körfəz ölkələri (bəə, səudiyyə ərəbistanı, qətər)': { AZ: 'Körfəz Ölkələri (BƏƏ, Səudiyyə Ərəbistanı, Qətər)', EN: 'GCC / Gulf Countries (UAE, Saudi Arabia, Qatar)', TR: 'Körfez Ülkeleri (BAE, Suudi Arabistan, Katar)', RU: 'Страны Залива (ОАЭ, Саудовская Аравия, Катар)', AR: 'دول الخليج (الإمارات، السعودية، قطر)', ES: 'Países del Golfo (EAU, Arabia Saudí, Catar)' },
  'türkiyə respublikası və balkanlar': { AZ: 'Türkiyə və Balkanlar', EN: 'Turkey & Balkans', TR: 'Türkiye ve Balkanlar', RU: 'Турция и Балканы', AR: 'تركيا والبلقان', ES: 'Turquía y Balcanes' },
  'çin xalq respublikası və şərqi asiya': { AZ: 'Çin və Şərqi Asiya', EN: 'China & East Asia', TR: 'Çin ve Doğu Asya', RU: 'Китай и Восточная Азия', AR: 'الصين وشرق آسيا', ES: 'China y Asia Oriental' },
  'şimali amerika (abş və kanada)': { AZ: 'Şimali Amerika (ABŞ və Kanada)', EN: 'North America (USA & Canada)', TR: 'Kuzey Amerika (ABD ve Kanada)', RU: 'Северная Америка (США и Канада)', AR: 'أمريكا الشمالية (الولايات المتحدة وكندا)', ES: 'Norteamérica (EE. UU. y Canadá)' },
  'mərkəzi asiya (qazaxıstan, özbəkistan)': { AZ: 'Mərkəzi Asiya (Qazaxıstan, Özbəkistan)', EN: 'Central Asia (Kazakhstan, Uzbekistan)', TR: 'Orta Asya (Kazakistan, Özbekistan)', RU: 'Центральная Азия (Казахстан, Узбекистан)', AR: 'آسيا الوسطى (كازاخستان، أوزبكستان)', ES: 'Asia Central (Kazajistán, Uzbekistán)' },
  'european union': { AZ: 'Avropa İttifaqı (Aİ)', EN: 'European Union', TR: 'Avrupa Birliği', RU: 'Европейский Союз', AR: 'الاتحاد الأوروبي', ES: 'Unión Europea' },
  'gcc / middle east': { AZ: 'Körfəz / Yaxın Şərq', EN: 'GCC / Middle East', TR: 'Körfez / Orta Doğu', RU: 'Страны Залива / Ближний Восток', AR: 'دول الخليج / الشرق الأوسط', ES: 'CCG / Oriente Medio' },
  'cis & central asia': { AZ: 'MDB və Mərkəzi Asiya', EN: 'CIS & Central Asia', TR: 'BDT ve Orta Asya', RU: 'СНГ и Центральная Азия', AR: 'رابطة الدول المستقلة وآسيا الوسطى', ES: 'CEI y Asia Central' },
  'turkey & mediterranean': { AZ: 'Türkiyə və Aralıq dənizi', EN: 'Turkey & Mediterranean', TR: 'Türkiye ve Akdeniz', RU: 'Турция и Средиземноморье', AR: 'تركيا والبحر المتوسط', ES: 'Turquía y Mediterráneo' },
  'east & south asia': { AZ: 'Şərqi və Cənubi Asiya', EN: 'East & South Asia', TR: 'Doğu ve Güney Asya', RU: 'Восточная и Южная Азия', AR: 'شرق وجنوب آسيا', ES: 'Asia Oriental y Meridional' },
  'north america': { AZ: 'Şimali Amerika', EN: 'North America', TR: 'Kuzey Amerika', RU: 'Северная Америка', AR: 'أمريكا الشمالية', ES: 'Norteamérica' },
};

const localizeCert = (cert: string, locale: string): string => {
  const k = cert.trim().toLowerCase().replace(/\u0307/g, '');
  return CERT_TRANSLATIONS[k]?.[locale] || cert;
};

const localizeMarket = (market: string, locale: string): string => {
  const k = market.trim().toLowerCase().replace(/\u0307/g, '');
  return MARKET_TRANSLATIONS[k]?.[locale] || market;
};

const ml = (key: string, locale: string): string =>
  ML[key]?.[locale] || ML[key]?.['EN'] || key;

interface RFQModalProps {
  isOpen: boolean;
  onClose: () => void;
  locale: Locale;
  initialProduct?: ProductItem | null;
  shortlistedIds: string[];
  sourceView?: ViewMode;
  onSubmitRFQ: (rfq: RFQSubmission) => void;
}

export const RFQBuilderModal: React.FC<RFQModalProps> = ({
  isOpen,
  onClose,
  locale,
  initialProduct,
  shortlistedIds,
  sourceView,
  onSubmitRFQ,
}) => {
  const { products: ctxProducts, modalsConfig } = useLocalization();
  const rfqCfg = modalsConfig?.rfqModal;
  const allProducts: ProductItem[] = ctxProducts && ctxProducts.length > 0 ? (ctxProducts as ProductItem[]) : PRODUCTS_CATALOG;

  // Determine if we are in product context:
  // When entered from "/" (Home) or general view without an initial product:
  // ONLY custom product should be used, with NO catalog option and NO toggle choice presented.
  // When in products view or opened from a product: both options are available.
  const isProductContext = Boolean(initialProduct || sourceView === 'products');

  const [buyerCompany, setBuyerCompany] = useState('');
  const [country, setCountry] = useState('');
  const [contactName, setContactName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [incoterm, setIncoterm] = useState<IncotermCode>('CIF');
  const [destinationPort, setDestinationPort] = useState('');
  const [corridorRoute, setCorridorRoute] = useState('');
  const [requiredCerts, setRequiredCerts] = useState<string[]>([]);
  const [items, setItems] = useState<RFQLineItem[]>([]);
  const [itemModes, setItemModes] = useState<('catalog' | 'custom')[]>([]);
  const [notes, setNotes] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [customCertInput, setCustomCertInput] = useState('');

  useEffect(() => {
    if (!isOpen) {
      setBuyerCompany('');
      setCountry('');
      setContactName('');
      setEmail('');
      setPhone('');
      setNotes('');
      setItems([]);
      setItemModes([]);
      setErrorMsg('');
      setDestinationPort('');
      setCorridorRoute('');
      setRequiredCerts([]);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg('');

    // Rule: "hiç bir modalda bunlar açılışta otomatik seçilmesin"
    // Product should not be pre-selected unless user explicitly clicked "Request RFQ" on that specific product card.
    // Target Volume must NEVER be pre-filled with 20 (empty string).
    // Unit must NEVER be pre-selected to MT (empty string).
    if (initialProduct) {
      setItems([
        {
          productId: initialProduct.id,
          productName: getLocalizedText(initialProduct.name, locale),
          hsCode: initialProduct.hsCode,
          quantity: '',
          unit: '' as any,
        },
      ]);
      setItemModes(['catalog']);
    } else if (isProductContext && shortlistedIds.length > 0) {
      const prefilled: RFQLineItem[] = shortlistedIds
        .map((id) => allProducts.find((p) => p.id === id))
        .filter((p): p is ProductItem => Boolean(p))
        .map((p) => ({
          productId: p.id,
          productName: getLocalizedText(p.name, locale),
          hsCode: p.hsCode,
          quantity: '',
          unit: '' as any,
        }));
      setItems(
        prefilled.length > 0
          ? prefilled
          : [
              {
                productId: '',
                productName: '',
                hsCode: '',
                quantity: '',
                unit: '' as any,
              },
            ]
      );
      setItemModes(
        prefilled.length > 0 ? prefilled.map(() => 'catalog') : ['catalog']
      );
    } else if (isProductContext) {
      // In products page - both catalog and custom available, but no pre-selected product
      setItems([
        {
          productId: '',
          productName: '',
          hsCode: '',
          quantity: '',
          unit: '' as any,
        },
      ]);
      setItemModes(['catalog']);
    } else {
      // Opened from "/" (Home) or general view:
      // "Catalog olmasın sadece custom product olsun ve seçim sunulmasın"
      // "hiç bir modalda bunlar açılışta otomatik seçilmesin"
      setItems([
        {
          productId: '',
          productName: '',
          hsCode: '',
          quantity: '',
          unit: '' as any,
        },
      ]);
      setItemModes(['custom']);
    }
  }, [isOpen, initialProduct, isProductContext, locale]);

  if (!isOpen) return null;

  const availableCerts = (rfqCfg?.certificates && rfqCfg.certificates.length > 0)
    ? rfqCfg.certificates
    : [
        'AQTA Phytosanitary Certificate',
        'Certificate of Origin (CT-1 / EUR.1)',
        'ISO 22000 / Quality Assay',
        'GLOBALG.A.P. Certified',
        'Halal Certification',
        'SGS Pre-Shipment Inspection',
      ];

  const handleToggleCert = (cert: string) => {
    setRequiredCerts((prev) =>
      prev.includes(cert) ? prev.filter((c) => c !== cert) : [...prev, cert]
    );
  };

  const handleAddCustomCert = () => {
    const val = customCertInput.trim();
    if (!val || requiredCerts.includes(val)) return;
    setRequiredCerts((prev) => [...prev, val]);
    setCustomCertInput('');
  };

  const handleAddLineItem = () => {
    if (!isProductContext) {
      // Opened from "/" - custom product only, no preselection
      setItems((prev) => [
        ...prev,
        {
          productId: '',
          productName: '',
          hsCode: '',
          quantity: '',
          unit: '' as any,
        },
      ]);
      setItemModes((prev) => [...prev, 'custom']);
    } else {
      // In product context - both available, but unselected by default
      setItems((prev) => [
        ...prev,
        {
          productId: '',
          productName: '',
          hsCode: '',
          quantity: '',
          unit: '' as any,
        },
      ]);
      setItemModes((prev) => [...prev, 'catalog']);
    }
  };

  const handleProductChange = (idx: number, productId: string) => {
    const prod = allProducts.find((p) => p.id === productId);
    if (!prod) {
      setItems((prev) =>
        prev.map((item, i) =>
          i === idx
            ? { ...item, productId: '', productName: '', hsCode: '' }
            : item
        )
      );
      return;
    }
    setItems((prev) =>
      prev.map((item, i) =>
        i === idx
          ? {
              ...item,
              productId: prod.id,
              productName: getLocalizedText(prod.name, locale),
              hsCode: prod.hsCode,
            }
          : item
      )
    );
  };

  const handleRemoveItem = (idx: number) => {
    if (items.length <= 1) return;
    setItems((prev) => prev.filter((_, i) => i !== idx));
    setItemModes((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!buyerCompany.trim() || !country.trim() || !contactName.trim() || !email.trim()) {
      setErrorMsg(ml('rfqErrRequired', locale));
      return;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) { setErrorMsg(ml('rfqErrEmail', locale)); return; }

    // Validate commodities
    const hasInvalidItem = items.some((it, idx) => {
      const mode = itemModes[idx] || (isProductContext ? 'catalog' : 'custom');
      if (mode === 'catalog' && !it.productId) return true;
      if (mode === 'custom' && !it.productName.trim()) return true;
      if (!it.quantity.trim() || !it.unit) return true;
      return false;
    });

    if (hasInvalidItem) {
      setErrorMsg(ml('rfqErrCommodity', locale));
      return;
    }

    // Transport mode label mapping
    const transportModes = [
      { id: 'road', name: { TR: 'Karayolu', AZ: 'Quru yolu', EN: 'Road Freight', RU: 'Автомобильный транспорт', AR: 'النقل البري', ES: 'Transporte Terrestre' } },
      { id: 'sea', name: { TR: 'Deniz Yolu', AZ: 'Dəniz yolu', EN: 'Sea / Ocean Freight', RU: 'Морской транспорт', AR: 'الشحن البحري', ES: 'Transporte Marítimo' } },
      { id: 'air', name: { TR: 'Havayolu', AZ: 'Hava yolu', EN: 'Air Cargo', RU: 'Авиаперевозки', AR: 'الشحن الجوي', ES: 'Carga Aérea' } },
      { id: 'rail', name: { TR: 'Demiryolu', AZ: 'Dəmir yolu', EN: 'Rail Freight', RU: 'Железнодорожный транспорт', AR: 'الشحن بالسكك الحديدية', ES: 'Transporte Ferroviario' } },
      { id: 'multimodal', name: { TR: 'Multimodal (Kombine)', AZ: 'Multimodal (Kombinə)', EN: 'Multimodal Freight', RU: 'Мультимодальные перевозки', AR: 'نقل متعدد الوسائط', ES: 'Multimodal' } },
    ];
    const selectedMode = transportModes.find((m) => m.id === corridorRoute);
    const transportModeLabel = selectedMode ? getLocalizedText(selectedMode.name, locale) : (corridorRoute || 'Road / Sea Freight');

    const newRFQ: RFQSubmission = {
      id: `AZX-RFQ-${Date.now()}-${Math.random().toString(36).slice(2,7).toUpperCase()}`,
      createdAt: new Date().toISOString(),
      buyerCompany: buyerCompany.trim(),
      country: country.trim(),
      contactName: contactName.trim(),
      email: email.trim(),
      phone: phone.trim() || '+994 12 404 85 00',
      incoterm,
      destinationPort: destinationPort.trim() || `${country.trim()} Main Terminal`,
      corridorRoute: transportModeLabel,
      requiredCertifications: requiredCerts,
      items: items.map((it, idx) => {
        const mode = itemModes[idx] || (isProductContext ? 'catalog' : 'custom');
        return {
          productId: it.productId || `custom-${idx + 1}`,
          productName: it.productName.trim(),
          hsCode: it.hsCode || (mode === 'custom' ? 'Custom / To be classified' : ''),
          quantity: it.quantity.trim(),
          unit: it.unit,
        };
      }),
      notes: notes.trim(),
      status: 'Pending',
    };
    onSubmitRFQ(newRFQ);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 no-print"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="bg-white border border-slate-200 rounded-t-2xl sm:rounded-xl w-full sm:max-w-3xl sm:mx-4 shadow-lg sm:my-8 flex flex-col max-h-[92dvh] sm:max-h-[88vh]">
        {/* Header */}
        <div className="bg-white border-b border-slate-200 px-4 sm:px-6 py-4 flex items-center justify-between shrink-0">
          <div>
            <h3 className="text-base sm:text-lg font-semibold text-slate-800">
              {rfqCfg?.title?.[locale] || ml('rfqTitle', locale)}
            </h3>
            {rfqCfg?.subtitle?.[locale] && (
              <p className="text-xs text-slate-500 mt-0.5">{rfqCfg.subtitle[locale]}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-500 hover:text-slate-800 p-1.5 rounded cursor-pointer"
          >
            <i className="fa-solid fa-xmark text-lg"></i>
          </button>
        </div>

        <form id="rfq-form" onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
          {errorMsg && (
            <div className="p-3 bg-red-50 border border-red-200 rounded text-xs font-semibold text-red-800">
              {errorMsg}
            </div>
          )}

          {/* Commodity Line Items */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-medium text-slate-600">
                {ml('sec1Commodities', locale)}
              </label>
              <button
                type="button"
                onClick={handleAddLineItem}
                className="text-xs font-bold text-brandGreen hover:underline flex items-center gap-1 cursor-pointer"
              >
                <i className="fa-solid fa-plus text-[10px]"></i>
                <span>{ml('addCommodityLine', locale)}</span>
              </button>
            </div>
            <div className="space-y-2.5">
              {items.map((item, idx) => {
                const mode = itemModes[idx] || (isProductContext ? 'catalog' : 'custom');
                return (
                <div
                  key={idx}
                  className="bg-slate-50 p-3 rounded border border-slate-200 space-y-2"
                >
                  {/* Mode toggle: ONLY shown in product context ("fakat ürünlerde ikiside olsun", "/ dan girilince ... seçim sunulmasın") */}
                  {isProductContext && (
                    <div className="flex items-center gap-2 mb-1">
                      <button
                        type="button"
                        onClick={() => setItemModes(prev => { const n = [...prev]; n[idx] = 'catalog'; return n; })}
                        className={`text-[10px] font-bold px-2.5 py-1 rounded cursor-pointer transition-colors ${mode === 'catalog' ? 'bg-slate-800 text-white' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'}`}
                      >{ml('catalogBtn', locale)}</button>
                      <button
                        type="button"
                        onClick={() => setItemModes(prev => { const n = [...prev]; n[idx] = 'custom'; return n; })}
                        className={`text-[10px] font-bold px-2.5 py-1 rounded cursor-pointer transition-colors ${mode === 'custom' ? 'bg-slate-800 text-white' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'}`}
                      >{ml('customProduct', locale)}</button>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
                  <div className={items.length > 1 ? "sm:col-span-5" : "sm:col-span-6"}>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
                      {mode === 'catalog' ? ml('commodityHsLabel', locale) : ml('productNameLabel', locale)}
                    </label>
                    {mode === 'catalog' ? (
                    <select
                      value={item.productId || ''}
                      onChange={(e) => handleProductChange(idx, e.target.value)}
                      className="w-full h-9 px-2.5 text-xs font-semibold bg-white border border-slate-300 rounded text-slate-900 focus:outline-none focus:border-slate-400"
                    >
                      <option value="" disabled>
                        {ml('selectCommodityOpt', locale)}
                      </option>
                      {allProducts.map((p) => (
                        <option key={p.id} value={p.id}>
                          {getLocalizedText(p.name, locale)} — HS: {p.hsCode} ({getLocalizedText(p.originRegion, locale)})
                        </option>
                      ))}
                    </select>
                    ) : (
                    <input
                      type="text"
                      value={item.productName || ''}
                      onChange={(e) => setItems(prev => prev.map((it, i) => i === idx ? { ...it, productName: e.target.value } : it))}
                      placeholder={ml('phCommodity', locale)}
                      className="w-full h-9 px-2.5 text-xs bg-white border border-slate-300 rounded text-slate-900 focus:outline-none focus:border-slate-400"
                    />
                    )}
                  </div>
                  <div className={items.length > 1 ? "sm:col-span-3" : "sm:col-span-3"}>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
                      {ml('targetVolume', locale)}
                    </label>
                    <input
                      type="text"
                      value={item.quantity || ''}
                      onChange={(e) =>
                        setItems((prev) =>
                          prev.map((it, i) =>
                            i === idx ? { ...it, quantity: e.target.value } : it
                          )
                        )
                      }
                      className="w-full h-9 px-2.5 text-xs font-semibold bg-white border border-slate-300 rounded text-slate-900 tabular-nums focus:outline-none focus:border-slate-400"
                      placeholder={ml('phQty', locale)}
                    />
                  </div>
                  <div className={items.length > 1 ? "sm:col-span-3" : "sm:col-span-3"}>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
                      {ml('unitLabel', locale)}
                    </label>
                    <select
                      value={item.unit || ''}
                      onChange={(e) =>
                        setItems((prev) =>
                          prev.map((it, i) =>
                            i === idx
                              ? { ...it, unit: e.target.value as RFQLineItem['unit'] }
                              : it
                          )
                        )
                      }
                      className="w-full h-9 px-3 text-xs font-semibold bg-white border border-slate-300 rounded text-slate-900 focus:outline-none focus:border-slate-400"
                    >
                      <option value="" disabled>{ml('selectUnit', locale)}</option>
                      <option value="MT">{ml('unitMT', locale)}</option>
                      <option value="20ft FCL">{ml('unit20FCL', locale)}</option>
                      <option value="40ft FCL">{ml('unit40FCL', locale)}</option>
                      <option value="m²">{ml('unitM2', locale)}</option>
                      <option value="Units">{ml('unitUnits', locale)}</option>
                    </select>
                  </div>
                  {items.length > 1 && (
                    <div className="sm:col-span-1 flex justify-end pb-1">
                      <button
                        type="button"
                        onClick={() => handleRemoveItem(idx)}
                        className="text-slate-400 hover:text-red-600 p-1.5 rounded hover:bg-red-50 cursor-pointer transition-colors"
                        title={ml('removeItem', locale)}
                      >
                        <i className="fa-solid fa-trash-can text-xs"></i>
                      </button>
                    </div>
                  )}
                  </div>
                </div>
              );})}
            </div>
          </div>

          {/* Logistics & Incoterms */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {ml('incotermsBasis', locale)}
              </label>
              <select
                value={incoterm}
                onChange={(e) => setIncoterm(e.target.value as IncotermCode)}
                className="w-full h-10 px-3 text-xs font-semibold bg-white border border-slate-300 rounded text-slate-900"
              >
                {(rfqCfg?.incoterms && rfqCfg.incoterms.length > 0 ? rfqCfg.incoterms : INCOTERMS_GUIDE.map((ic) => ic.code)).map((code) => {
                  const guide = INCOTERMS_GUIDE.find(g => g.code === code);
                  const locName = INCOTERM_LABELS[code]?.[locale] || (guide ? guide.name.split('(')[0].trim() : '');
                  return (
                    <option key={code} value={code}>
                      {code}{locName ? ` — ${locName}` : ''}
                    </option>
                  );
                })}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {ml('destPortTerminal', locale)}
              </label>
              <input
                type="text"
                list="rfq-destination-ports"
                value={destinationPort}
                onChange={(e) => setDestinationPort(e.target.value)}
                placeholder={ml('phPort', locale)}
                className="w-full h-10 px-3 text-xs bg-white border border-slate-300 rounded text-slate-900"
              />
              {rfqCfg?.destinationPorts && rfqCfg.destinationPorts.length > 0 && (
                <datalist id="rfq-destination-ports">
                  {rfqCfg.destinationPorts.map((p, i) => (
                    <option key={i} value={p} />
                  ))}
                </datalist>
              )}
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {ml('transportModeTitle', locale)}
              </label>
              <select
                value={corridorRoute}
                onChange={(e) => setCorridorRoute(e.target.value)}
                className="w-full h-10 px-3 text-xs font-semibold bg-white border border-slate-300 rounded text-slate-900 focus:outline-none focus:border-slate-400"
              >
                <option value="" disabled>
                  {ml('selectTransportMode', locale)}
                </option>
                <option value="road">
                  {locale === 'TR' ? 'Karayolu' : locale === 'AZ' ? 'Quru yolu' : locale === 'RU' ? 'Автомобильный транспорт' : locale === 'AR' ? 'النقل البري' : locale === 'ES' ? 'Transporte Terrestre' : 'Road Freight'}
                </option>
                <option value="sea">
                  {locale === 'TR' ? 'Deniz Yolu' : locale === 'AZ' ? 'Dəniz yolu' : locale === 'RU' ? 'Морской транспорт' : locale === 'AR' ? 'الشحن البحري' : locale === 'ES' ? 'Transporte Marítimo' : 'Sea / Ocean Freight'}
                </option>
                <option value="air">
                  {locale === 'TR' ? 'Havayolu' : locale === 'AZ' ? 'Hava yolu' : locale === 'RU' ? 'Авиаперевозки' : locale === 'AR' ? 'الشحن الجوي' : locale === 'ES' ? 'Carga Aérea' : 'Air Cargo'}
                </option>
                <option value="rail">
                  {locale === 'TR' ? 'Demiryolu' : locale === 'AZ' ? 'Dəmir yolu' : locale === 'RU' ? 'Железнодорожный транспорт' : locale === 'AR' ? 'الشحن بالسكك الحديدية' : locale === 'ES' ? 'Transporte Ferroviario' : 'Rail Freight'}
                </option>
                <option value="multimodal">
                  {locale === 'TR' ? 'Multimodal (Kombine)' : locale === 'AZ' ? 'Multimodal (Kombinə)' : locale === 'RU' ? 'Мультимодальные перевозки' : locale === 'AR' ? 'نقل متعدد الوسائط' : locale === 'ES' ? 'Multimodal' : 'Multimodal Freight'}
                </option>
              </select>
            </div>
          </div>

          {/* Required Certifications */}
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-2">
              {ml('sec2Certs', locale)}
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
              {availableCerts.map((cert) => {
                const checked = requiredCerts.includes(cert);
                return (
                  <button
                    key={cert}
                    type="button"
                    onClick={() => handleToggleCert(cert)}
                    className={`flex items-center gap-2 p-2 rounded border text-left text-xs font-medium transition-colors cursor-pointer ${
                      checked
                        ? 'bg-blue-50/80 border-brandNavy text-brandNavy font-semibold'
                        : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <i
                      className={`fa-solid ${
                        checked ? 'fa-square-check text-brandNavy' : 'fa-regular fa-square text-slate-400'
                      }`}
                    ></i>
                    <span className="truncate">{localizeCert(cert, locale)}</span>
                  </button>
                );
              })}
              {/* Custom certs added by user */}
              {requiredCerts.filter(c => !availableCerts.includes(c)).map(cert => (
                <button
                  key={cert}
                  type="button"
                  onClick={() => handleToggleCert(cert)}
                  className="flex items-center gap-2 p-2 rounded border text-left text-xs font-medium transition-colors cursor-pointer bg-blue-50/80 border-brandNavy text-brandNavy font-semibold"
                >
                  <i className="fa-solid fa-square-check text-brandNavy"></i>
                  <span className="truncate">{localizeCert(cert, locale)}</span>
                </button>
              ))}
            </div>
            {/* Add custom certificate */}
            <div className="flex items-center gap-2 mt-2">
              <input
                type="text"
                value={customCertInput}
                onChange={(e) => setCustomCertInput(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleAddCustomCert(); }}}
                placeholder={ml('addCertPlaceholder', locale)}
                className="flex-1 h-8 px-3 text-xs bg-white border border-slate-300 rounded text-slate-900"
              />
              <button
                type="button"
                onClick={handleAddCustomCert}
                className="h-8 px-3 text-xs font-bold bg-brandNavy text-white rounded cursor-pointer hover:bg-brandNavyDark"
              >
                {ml('addBtnShort', locale)}
              </button>
            </div>
          </div>

          {/* Buyer Organization Details */}
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-2">
              {ml('sec3Buyer', locale)}
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {ml('buyerCompanyLabel', locale)}
                </label>
                <input
                  type="text"
                  required
                  value={buyerCompany}
                  onChange={(e) => setBuyerCompany(e.target.value)}
                  placeholder={ml('phBuyerCompany', locale)}
                  className="w-full h-10 px-3 text-xs bg-white border border-slate-300 rounded text-slate-900"
                />
              </div>
              <div className="relative z-30">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {ml('destCountryLabel', locale)}
                </label>
                <CountrySelect
                  value={country}
                  onChange={(val) => setCountry(val)}
                  required
                  placeholder={ml('selectDestCountry', locale)}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
{ml('fullNameTitle', locale)} *
                 </label>
                 <input
                   type="text"
                   required
                   value={contactName}
                   onChange={(e) => setContactName(e.target.value)}
                   placeholder={ml('fullNamePlaceholder', locale)}
                   className="w-full h-10 px-3 text-xs bg-white border border-slate-300 rounded text-slate-900"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {ml('corpEmailLabel', locale)}
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="procurement@company.com"
                    className="w-full h-10 px-3 text-xs bg-white border border-slate-300 rounded text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {ml('phoneWhatsappLabel', locale)}
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+49 / +971 ..."
                    className="w-full h-10 px-3 text-xs bg-white border border-slate-300 rounded text-slate-900"
                  />
                </div>
              </div>
            </div>
            <div className="mt-3">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {ml('techSpecsLabel', locale)}
              </label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={ml('notesPlaceholder', locale)}
                className="w-full p-3 text-xs bg-white border border-slate-300 rounded text-slate-900"
              />
            </div>
          </div>

</form>
        {/* Sticky footer */}
        <div className="shrink-0 px-4 sm:px-6 py-3 border-t border-slate-200 bg-white flex items-center justify-end gap-3">
          <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
            <button
              type="button"
              form="rfq-form"
              onClick={onClose}
              className="px-4 py-2.5 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded cursor-pointer"
            >
              {ml('cancel', locale)}
            </button>
            <button
              type="submit"
              form="rfq-form"
              className="flex-1 sm:flex-none px-6 py-2.5 text-xs font-bold text-white bg-brandNavy hover:bg-brandNavyDark rounded cursor-pointer flex items-center justify-center gap-2"
            >
              <span>{rfqCfg?.submitButton?.[locale] || ml('submitRfq', locale)}</span>
              <i className="fa-solid fa-arrow-right text-[10px]"></i>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

interface ProducerModalProps {
  isOpen: boolean;
  onClose: () => void;
  locale: Locale;
  onSubmitProducer: (app: ProducerApplication) => void;
}

export const ProducerOnboardingModal: React.FC<ProducerModalProps> = ({
  isOpen,
  onClose,
  locale,
  onSubmitProducer,
}) => {
  const { modalsConfig } = useLocalization();
  const producerCfg = modalsConfig?.producerModal;
  const [companyName, setCompanyName] = useState('');
  const [voenTin, setVoenTin] = useState('');
  const [economicRegion, setEconomicRegion] = useState('');
  const [customRegion, setCustomRegion] = useState('');
  const [contactPerson, setContactPerson] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [productName, setProductName] = useState('');
  const [hsCode, setHsCode] = useState('');
  const [categoryKey, setCategoryKey] = useState('');
  const [monthlyCapacity, setMonthlyCapacity] = useState('');
  const [certs, setCerts] = useState<string[]>([]);
  const [targetMarkets, setTargetMarkets] = useState<string[]>([]);
  const [customCert, setCustomCert] = useState('');
  const [customMarket, setCustomMarket] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!isOpen) {
      setCompanyName('');
      setVoenTin('');
      setEconomicRegion('');
      setCustomRegion('');
      setContactPerson('');
      setEmail('');
      setPhone('');
      setProductName('');
      setHsCode('');
      setCategoryKey('');
      setMonthlyCapacity('');
      setCerts([]);
      setTargetMarkets([]);
      setTargetMarkets([]);
      setCustomCert('');
      setCustomMarket('');
      setErrorMsg('');
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const regions = [
    // Bakı və Abşeron
    'Bakı',
    'Abşeron',
    // Aran / Mərkəzi
    'Ağdam',
    'Ağsu',
    'Astara',
    'Bərdə',
    'Beyləqan',
    'Biləsuvar',
    'Daşkəsən',
    'Dəvəçi',
    'Füzuli',
    'Gədəbəy',
    'Gəncə',
    'Göyçay',
    'Göygöl',
    'Hacıqabul',
    'Xaçmaz',
    'İmişli',
    'Kürdəmir',
    'Kəlbəcər',
    'Laçın',
    'Lənkəran',
    'Masallı',
    'Mingəçevir',
    'Naxçıvan',
    'Ordubad',
    'Oğuz',
    'Qazax',
    'Qəbələ',
    'Quba',
    'Qusar',
    'Saatlı',
    'Sabirabad',
    'Salyan',
    'Şabran',
    'Şahbuz',
    'Şəmkir',
    'Şərur',
    'Şamaxı',
    'Şəki',
    'Tərtər',
    'Tovuz',
    'Uğuz',
    'Zaqatala',
    'Zəngilan',
    'Zərdəb',
    'Zərdən',
    'Cəlilabad',
    'Cəbrayıl',
    'Culfa',
    'Lerik',
    'Zəlzal',
    'Cavanshir',
    'Şirvan',
    'Sumqayıt',
    'Qobustan',
    'Xırdalan',
  ];

  const certOptions = (producerCfg?.certificatesHeld && producerCfg.certificatesHeld.length > 0)
    ? producerCfg.certificatesHeld
    : [
        'AQTA Registration',
        'CT-1 / EUR.1 Eligible',
        'ISO 9001 / 22000',
        'GLOBALG.A.P.',
        'Halal Certified',
        'OEKO-TEX / CE Mark',
      ];

  const marketOptions = (producerCfg?.targetMarkets && producerCfg.targetMarkets.length > 0)
    ? producerCfg.targetMarkets
    : [
        'European Union',
        'GCC / Middle East',
        'CIS & Central Asia',
        'Turkey & Mediterranean',
        'East & South Asia',
        'North America',
      ];

  const addCustomCert = () => {
    const v = customCert.trim();
    if (!v) return;
    if (!certs.includes(v)) setCerts((prev) => [...prev, v]);
    setCustomCert('');
  };
  const addCustomMarket = () => {
    const v = customMarket.trim();
    if (!v) return;
    if (!targetMarkets.includes(v)) setTargetMarkets((prev) => [...prev, v]);
    setCustomMarket('');
  };

  const readinessScore = Math.min(
    98,
    55 + certs.length * 6 + (voenTin.length >= 8 ? 5 : 0)
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!companyName.trim() || !voenTin.trim() || !productName.trim() || !email.trim()) {
      setErrorMsg(ml('prodErrRequired', locale));
      return;
    }
    const app: ProducerApplication = {
      id: `AZX-EXP-2026-${Math.floor(1000 + Math.random() * 9000)}`,
      createdAt: new Date().toISOString(),
      companyName: companyName.trim(),
      voenTin: voenTin.trim(),
      economicRegion: economicRegion || 'Baku Economic Region',
      contactPerson: contactPerson.trim() || 'Export Director',
      email: email.trim(),
      phone: phone.trim() || '+994 50 200 00 00',
      productName: productName.trim(),
      hsCode: hsCode.trim() || '080222',
      categoryKey: categoryKey || 'Agriculture & Food',
      monthlyCapacity: monthlyCapacity || '100 MT / Month',
      certifications: certs,
      targetMarkets,
      outsourcedDeskRequested: false,
      readinessScore,
      status: 'Pending',
    };
    onSubmitProducer(app);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 no-print"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="bg-white border border-slate-200 rounded-t-2xl sm:rounded-xl w-full sm:max-w-3xl sm:mx-4 shadow-lg sm:my-8 flex flex-col max-h-[92dvh] sm:max-h-[88vh]">
        <div className="bg-white border-b border-slate-200 px-4 sm:px-6 py-4 flex items-center justify-between shrink-0">
          <div>
            <h3 className="text-base sm:text-lg font-semibold text-slate-800">
              {producerCfg?.title?.[locale] || ml('producerTitle', locale)}
            </h3>
            {producerCfg?.subtitle?.[locale] && (
              <p className="text-xs text-slate-500 mt-0.5">{producerCfg.subtitle[locale]}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-500 hover:text-slate-800 p-1.5 rounded cursor-pointer"
          >
            <i className="fa-solid fa-xmark text-lg"></i>
          </button>
        </div>

        <form id="producer-form" onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
          {errorMsg && (
            <div className="p-3 bg-red-50 border border-red-200 rounded text-xs font-semibold text-red-800">
              {errorMsg}
            </div>
          )}

          {/* Enterprise & VOEN */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {ml('enterpriseNameLabel', locale)}
              </label>
              <input
                type="text"
                required
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder={ml('phProducerCompany', locale)}
                className="w-full h-10 px-3 text-xs bg-white border border-slate-300 rounded text-slate-900"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {ml('taxIdLabel', locale)}
              </label>
              <input
                type="text"
                required
                value={voenTin}
                onChange={(e) => setVoenTin(e.target.value)}
                placeholder={ml('taxIdPh', locale)}
                className="w-full h-10 px-3 text-xs bg-white border border-slate-300 rounded text-slate-900 tabular-nums"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {ml('econRegionLabel', locale)}
              </label>
              <select
                value={economicRegion}
                onChange={(e) => setEconomicRegion(e.target.value)}
                className="w-full h-10 px-3 text-xs font-semibold bg-white border border-slate-300 rounded text-slate-900"
              >
                <option value="" disabled>{ml('selectEconRegion', locale)}</option>
                {regions.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {ml('primaryProductLabel', locale)}
              </label>
              <input
                type="text"
                required
                value={productName}
                onChange={(e) => setProductName(e.target.value)}
                placeholder={ml('phProducerProduct', locale)}
                className="w-full h-10 px-3 text-xs bg-white border border-slate-300 rounded text-slate-900"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {ml('hsCodeLabel', locale)}
                </label>
                <input
                  type="text"
                  value={hsCode}
                  placeholder={ml('phHsCode', locale)}
                  onChange={(e) => setHsCode(e.target.value)}
                  className="w-full h-10 px-3 text-xs bg-white border border-slate-300 rounded text-slate-900 tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {ml('monthlyCapLabel', locale)}
                </label>
                <input
                  type="text"
                  value={monthlyCapacity}
                  placeholder={ml('phCapacity', locale)}
                  onChange={(e) => setMonthlyCapacity(e.target.value)}
                  className="w-full h-10 px-2.5 text-xs bg-white border border-slate-300 rounded text-slate-900"
                />
              </div>
            </div>
          </div>

          {/* Certifications & Target Markets */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-2">
                {ml('activeCertsLabel', locale)}
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                {certOptions.map((c) => {
                  const active = certs.includes(c);
                  return (
                    <button
                      key={c}
                      type="button"
                      onClick={() =>
                        setCerts((prev) =>
                          prev.includes(c) ? prev.filter((x) => x !== c) : [...prev, c]
                        )
                      }
                      className={`p-2 rounded border text-left text-[11px] font-medium cursor-pointer flex items-center gap-1.5 ${
                        active
                          ? 'bg-emerald-50 border-brandGreen text-brandNavy font-semibold'
                          : 'bg-white border-slate-200 text-slate-600'
                      }`}
                    >
                      <i
                        className={`fa-solid ${
                          active ? 'fa-circle-check text-brandGreen' : 'fa-regular fa-circle text-slate-400'
                        }`}
                      ></i>
                      <span className="truncate">{localizeCert(c, locale)}</span>
                    </button>
                  );
                })}
                {/* Manually-added certifications (not in the preset list) */}
                {certs.filter((c) => !certOptions.includes(c)).map((c) => {
                  const active = certs.includes(c);
                  return (
                    <button
                      key={c}
                      type="button"
                      onClick={() =>
                        setCerts((prev) =>
                          prev.includes(c) ? prev.filter((x) => x !== c) : [...prev, c]
                        )
                      }
                      className={`p-2 rounded border text-left text-[11px] font-medium cursor-pointer flex items-center gap-1.5 ${
                        active
                          ? 'bg-emerald-50 border-brandGreen text-brandNavy font-semibold'
                          : 'bg-white border-slate-200 text-slate-600'
                      }`}
                    >
                      <i
                        className={`fa-solid ${
                          active ? 'fa-circle-check text-brandGreen' : 'fa-regular fa-circle text-slate-400'
                        }`}
                      ></i>
                      <span className="truncate">{localizeCert(c, locale)}</span>
                    </button>
                  );
                })}
              </div>
              <div className="flex items-center gap-1.5 mt-1.5">
                <input
                  type="text"
                  value={customCert}
                  onChange={(e) => setCustomCert(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addCustomCert(); } }}
                  placeholder={ml('phAddCertShort', locale)}
                  className="flex-1 h-8 px-2.5 text-xs bg-white border border-slate-300 rounded text-slate-900"
                />
                <button
                  type="button"
                  onClick={addCustomCert}
                  className="px-2.5 h-8 text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 rounded cursor-pointer"
                >
                  {ml('addBtnShort', locale)}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-2">
                {ml('priorityMarketsLabel', locale)}
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                {marketOptions.map((m) => {
                  const active = targetMarkets.includes(m);
                  return (
                    <button
                      key={m}
                      type="button"
                      onClick={() =>
                        setTargetMarkets((prev) =>
                          prev.includes(m) ? prev.filter((x) => x !== m) : [...prev, m]
                        )
                      }
                      className={`p-2 rounded border text-left text-[11px] font-medium cursor-pointer flex items-center gap-1.5 ${
                        active
                          ? 'bg-blue-50 border-brandNavy text-brandNavy font-semibold'
                          : 'bg-white border-slate-200 text-slate-600'
                      }`}
                    >
                      <i
                        className={`fa-solid ${
                          active ? 'fa-circle-check text-brandNavy' : 'fa-regular fa-circle text-slate-400'
                        }`}
                      ></i>
                      <span className="truncate">{localizeMarket(m, locale)}</span>
                    </button>
                  );
                })}
                {/* Manually-added destinations (not in the preset list) */}
                {targetMarkets.filter((m) => !marketOptions.includes(m)).map((m) => {
                  const active = targetMarkets.includes(m);
                  return (
                    <button
                      key={m}
                      type="button"
                      onClick={() =>
                        setTargetMarkets((prev) =>
                          prev.includes(m) ? prev.filter((x) => x !== m) : [...prev, m]
                        )
                      }
                      className={`p-2 rounded border text-left text-[11px] font-medium cursor-pointer flex items-center gap-1.5 ${
                        active
                          ? 'bg-blue-50 border-brandNavy text-brandNavy font-semibold'
                          : 'bg-white border-slate-200 text-slate-600'
                      }`}
                    >
                      <i
                        className={`fa-solid ${
                          active ? 'fa-circle-check text-brandNavy' : 'fa-regular fa-circle text-slate-400'
                        }`}
                      ></i>
                      <span className="truncate">{localizeMarket(m, locale)}</span>
                    </button>
                  );
                })}
              </div>
              <div className="flex items-center gap-1.5 mt-1.5">
                <input
                  type="text"
                  value={customMarket}
                  onChange={(e) => setCustomMarket(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addCustomMarket(); } }}
                  placeholder={ml('phAddDest', locale)}
                  className="flex-1 h-8 px-2.5 text-xs bg-white border border-slate-300 rounded text-slate-900"
                />
                <button
                  type="button"
                  onClick={addCustomMarket}
                  className="px-2.5 h-8 text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 rounded cursor-pointer"
                >
                  {ml('addBtnShort', locale)}
                </button>
              </div>
            </div>
          </div>

          {/* Contact row */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {ml('exportDirectorLabel', locale)}
              </label>
              <input
                type="text"
                value={contactPerson}
                onChange={(e) => setContactPerson(e.target.value)}
                placeholder={ml('fullNamePlaceholder', locale)}
                className="w-full h-9 px-3 text-xs bg-white border border-slate-300 rounded"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {ml('officialEmailLabel', locale)}
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="export@producer.az"
                className="w-full h-9 px-3 text-xs bg-white border border-slate-300 rounded"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {ml('phoneAzLabel', locale)}
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+994 50 ..."
                className="w-full h-9 px-3 text-xs bg-white border border-slate-300 rounded"
              />
            </div>
          </div>

</form>
        {/* Sticky footer */}
        <div className="shrink-0 px-4 sm:px-6 py-3 border-t border-slate-200 bg-white flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded cursor-pointer"
            >
              {ml('cancel', locale)}
            </button>
            <button
              type="submit"
              form="producer-form"
              className="flex-1 sm:flex-none px-5 py-2 text-xs font-bold text-white bg-brandGreen hover:bg-brandGreenDark rounded cursor-pointer flex items-center justify-center gap-2"
            >
              <span>{producerCfg?.submitButton?.[locale] || ml('submitProducer', locale)}</span>
              <i className="fa-solid fa-arrow-right text-[10px]"></i>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

interface DossierPrintModalProps {
  rfq: RFQSubmission | null;
  producerApp: ProducerApplication | null;
  locale?: string;
  onClose: () => void;
}

export const PrintableDossierModal: React.FC<DossierPrintModalProps> = ({
  rfq,
  producerApp,
  locale = 'EN',
  onClose,
}) => {
  const { modalsConfig } = useLocalization();
  const dossierCfg = modalsConfig?.dossierModal;
  if (!rfq && !producerApp) return null;

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadJSON = () => {
    const payload = rfq || producerApp;
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(rfq?.id || producerApp?.id || 'AZEXBUY-DOSSIER')}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div
        id="printable-dossier"
        className="bg-white border border-slate-200 rounded-t-2xl sm:rounded-xl w-full sm:max-w-3xl sm:mx-4 shadow-lg sm:my-8 flex flex-col max-h-[92dvh] sm:max-h-[88vh]"
      >
        {/* Top Action Bar (Hidden in Print) */}
        <div className="bg-white border-b border-slate-200 px-4 sm:px-6 py-3 flex items-center justify-between no-print shrink-0">
          <div className="flex items-center gap-2 text-xs font-bold text-brandNavy">
            <i className="fa-solid fa-circle-check text-brandGreen"></i>
            <span>{ml('dossierSaved', locale)}</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadJSON}
              className="px-3 py-1.5 text-xs font-bold text-brandNavy bg-white border border-slate-300 hover:bg-slate-50 rounded cursor-pointer flex items-center gap-1.5"
            >
              <i className="fa-solid fa-download text-[11px]"></i>
              <span>{ml('exportJson', locale)}</span>
            </button>
            <button
              type="button"
              onClick={handlePrint}
              className="px-3.5 py-1.5 text-xs font-bold text-white bg-brandNavy hover:bg-brandNavyDark rounded cursor-pointer flex items-center gap-1.5"
            >
              <i className="fa-solid fa-print text-[11px]"></i>
              <span>{ml('printSavePdf', locale)}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="text-slate-500 hover:text-slate-800 p-1.5 cursor-pointer"
            >
              <i className="fa-solid fa-xmark text-base"></i>
            </button>
          </div>
        </div>

        {/* Official Document Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-8 space-y-5">
          <div className="flex items-start justify-between border-b border-slate-200 pb-5">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="text-lg font-semibold text-slate-800">
                  AZEXBUY
                </span>
                <span className="text-xs text-slate-400">·</span>
                <span className="text-[11px] font-bold uppercase tracking-widest text-slate-600">
                  {ml('sovereignAuth', locale)}
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Baku Alliance Business Center, Heydar Aliyev Ave 95, Baku AZ1033, Azerbaijan
              </p>
            </div>
            <div className="text-right">
              <span className="block text-[10px] font-bold uppercase tracking-widest text-slate-400">
                {ml('docRef', locale)}
              </span>
              <span className="text-sm font-semibold text-slate-800 tabular-nums">
                {rfq ? rfq.id : producerApp?.id}
              </span>
              <span className="block text-[11px] text-slate-500 tabular-nums mt-0.5">
                {ml('issuedLabel', locale)} {new Date(rfq?.createdAt || producerApp?.createdAt || '').toLocaleDateString()}
              </span>
            </div>
          </div>

          {rfq && (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 bg-slate-50 p-4 rounded border border-slate-200 text-xs">
                <div>
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">
                    {ml('buyerOrg', locale)}
                  </span>
                  <span className="font-bold text-slate-900">{rfq.buyerCompany}</span>
                  <span className="block text-slate-500">{rfq.country}</span>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">
                    {ml('procOfficer', locale)}
                  </span>
                  <span className="font-bold text-slate-900">{rfq.contactName}</span>
                  <span className="block text-slate-500">{rfq.email}</span>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">
                    {ml('incotermPort', locale)}
                  </span>
                  <span className="font-bold text-brandNavy">
                    {rfq.incoterm} — {rfq.destinationPort}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">
                    {ml('dossierStatus', locale)}
                  </span>
                  <span className="font-bold text-brandGreen">{rfq.status}</span>
                </div>
              </div>

              <div>
                <h4 className="text-xs font-medium text-slate-600 mb-2">
                  {ml('reqCommodities', locale)}
                </h4>
                <table className="w-full text-left border-collapse border border-slate-200 text-xs">
                  <thead>
                    <tr className="bg-slate-100 text-slate-600 uppercase text-[10px] font-bold">
                      <th className="p-2.5 border-b border-slate-200">#</th>
                      <th className="p-2.5 border-b border-slate-200">{ml('commodityDesc', locale)}</th>
                      <th className="p-2.5 border-b border-slate-200">{ml('hsCodeLabel', locale)}</th>
                      <th className="p-2.5 border-b border-slate-200 text-right">{ml('requestedVolume', locale)}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rfq.items.map((item, i) => (
                      <tr key={i} className="border-b border-slate-200">
                        <td className="p-2.5 tabular-nums text-slate-500">{i + 1}</td>
                        <td className="p-2.5 font-bold text-slate-900">{item.productName}</td>
                        <td className="p-2.5 font-medium tabular-nums text-slate-700">{item.hsCode}</td>
                        <td className="p-2.5 text-right font-bold tabular-nums text-brandNavy">
                          {item.quantity} {item.unit}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="p-3.5 border border-slate-200 rounded">
                  <span className="text-[10px] font-bold uppercase text-slate-400 block mb-1">
                    {ml('transportMode', locale)}
                  </span>
                  <span className="font-semibold text-slate-800">{rfq.corridorRoute}</span>
                </div>
                <div className="p-3.5 border border-slate-200 rounded">
                  <span className="text-[10px] font-bold uppercase text-slate-400 block mb-1">
                    {ml('reqExportCerts', locale)}
                  </span>
                  <span className="font-semibold text-slate-800">
                    {rfq.requiredCertifications.map(c => localizeCert(c, locale)).join(' · ')}
                  </span>
                </div>
              </div>

              {rfq.notes && (
                <div className="p-3.5 bg-slate-50 border border-slate-200 rounded text-xs">
                  <span className="text-[10px] font-bold uppercase text-slate-400 block mb-1">
                    {ml('buyerInstr', locale)}
                  </span>
                  <p className="text-slate-700">{rfq.notes}</p>
                </div>
              )}
            </>
          )}

          {producerApp && (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 bg-emerald-50/60 p-4 rounded border border-emerald-200 text-xs">
                <div>
                  <span className="text-[10px] font-bold uppercase text-slate-500 block">
                    {ml('azProducer', locale)}
                  </span>
                  <span className="font-bold text-slate-900">{producerApp.companyName}</span>
                  <span className="block text-slate-600 tabular-nums">VÖEN: {producerApp.voenTin}</span>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase text-slate-500 block">
                    {ml('econRegionShort', locale)}
                  </span>
                  <span className="font-bold text-slate-900">{producerApp.economicRegion}</span>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase text-slate-500 block">
                    {ml('readinessScoreLbl', locale)}
                  </span>
                  <span className="font-semibold text-emerald-700 tabular-nums">
                    {producerApp.readinessScore} / 100
                  </span>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase text-slate-500 block">
                    {ml('assignedDesk', locale)}
                  </span>
                  <span className="font-bold text-brandNavy">{producerApp.status}</span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                <div className="p-3.5 border border-slate-200 rounded">
                  <span className="text-[10px] font-bold uppercase text-slate-400 block mb-1">
                    {ml('exportCommHs', locale)}
                  </span>
                  <span className="font-bold text-slate-900">
                    {producerApp.productName} (HS: {producerApp.hsCode})
                  </span>
                </div>
                <div className="p-3.5 border border-slate-200 rounded">
                  <span className="text-[10px] font-bold uppercase text-slate-400 block mb-1">
                    {ml('declCapacity', locale)}
                  </span>
                  <span className="font-bold text-slate-900 tabular-nums">
                    {producerApp.monthlyCapacity}
                  </span>
                </div>
                <div className="p-3.5 border border-slate-200 rounded">
                  <span className="text-[10px] font-bold uppercase text-slate-400 block mb-1">
                    {ml('outsourcedDesk', locale)}
                  </span>
                  <span className="font-bold text-brandGreen">
                    {producerApp.outsourcedDeskRequested ? ml('fullTurnkey', locale) : ml('standardListing', locale)}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="p-3.5 border border-slate-200 rounded">
                  <span className="text-[10px] font-bold uppercase text-slate-400 block mb-1">
                    {ml('verifiedCerts', locale)}
                  </span>
                  <span className="font-medium text-slate-800">
                    {producerApp.certifications.map(c => localizeCert(c, locale)).join(' · ')}
                  </span>
                </div>
                <div className="p-3.5 border border-slate-200 rounded">
                  <span className="text-[10px] font-bold uppercase text-slate-400 block mb-1">
                    {ml('targetMarketsLbl', locale)}
                  </span>
                  <span className="font-medium text-slate-800">
                    {producerApp.targetMarkets.map(m => localizeMarket(m, locale)).join(' · ')}
                  </span>
                </div>
              </div>
            </>
          )}

          <div className="pt-4 border-t border-slate-200 flex items-center justify-between text-[11px] text-slate-500">
            <span>{ml('dossierFootLeft', locale)}</span>
            <span>{ml('dossierFootRight', locale)}</span>
          </div>
        </div>
      </div>
    </div>
  );
};

interface SearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  locale: Locale;
  onSelectProduct: (p: ProductItem) => void;
  onRequestProduct: (p: ProductItem) => void;
}

export const GlobalSearchModal: React.FC<SearchModalProps> = ({
  isOpen,
  onClose,
  locale,
  onSelectProduct,
  onRequestProduct,
}) => {
  const { products: ctxProducts, modalsConfig } = useLocalization();
  const searchCfg = modalsConfig?.searchModal;
  const allProducts: ProductItem[] = ctxProducts && ctxProducts.length > 0 ? (ctxProducts as ProductItem[]) : PRODUCTS_CATALOG;
  const [query, setQuery] = useState('');

  if (!isOpen) return null;

  const q = query.trim().toLowerCase();
  const filteredProducts = allProducts.filter(
    (p) =>
      !q ||
      getLocalizedText(p.name, locale).toLowerCase().includes(q) ||
      getLocalizedText(p.name, 'EN').toLowerCase().includes(q) ||
      getLocalizedText(p.name, 'AZ').toLowerCase().includes(q) ||
      String(p.hsCode || '').toLowerCase().includes(q) ||
      getLocalizedText(p.originRegion, locale).toLowerCase().includes(q) ||
      getLocalizedText(p.categoryLabel, locale).toLowerCase().includes(q)
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-start justify-center bg-black/40 p-0 sm:p-4 sm:pt-16 no-print"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="bg-white border border-slate-200 rounded-t-2xl sm:rounded-xl w-full max-w-2xl mx-auto overflow-hidden shadow-md max-h-[85dvh] flex flex-col">
        <div className="p-4 border-b border-slate-200 flex items-center gap-3">
          <i className="fa-solid fa-magnifying-glass text-brandNavy"></i>
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={searchCfg?.placeholder?.[locale] || ml('searchPlaceholder', locale)}
            className="w-full text-sm text-slate-900 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="text-xs font-bold text-slate-500 hover:text-slate-800 px-2 py-1 rounded bg-slate-100 cursor-pointer"
          >
            ESC
          </button>
        </div>

        {/* Dynamic Trending Tags from Modals Config */}
        {searchCfg?.trendingTags && searchCfg.trendingTags.length > 0 && !query && (
          <div className="px-4 py-2 bg-slate-50 border-b border-slate-100 flex items-center gap-1.5 overflow-x-auto text-[11px]">
            <span className="text-slate-400 font-semibold shrink-0">{ml('trendLabel', locale)}</span>
            {searchCfg.trendingTags.map((t, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setQuery(t.query || t.tag)}
                className="px-2.5 py-0.5 rounded-full bg-white border border-slate-200 text-slate-700 hover:border-brandNavy hover:text-brandNavy transition-colors cursor-pointer shrink-0"
              >
                {t.tag}
              </button>
            ))}
          </div>
        )}

        <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
          {filteredProducts.length === 0 && (
            <div className="p-8 text-center text-slate-500">
              <p className="text-sm font-bold text-slate-800">
                {searchCfg?.emptyStateTitle?.[locale] || ml('noMatchTitle', locale)}
              </p>
              <p className="text-xs text-slate-400 mt-1">
                {searchCfg?.emptyStateDesc?.[locale] || ml('noMatchDesc', locale)}
              </p>
            </div>
          )}
          {filteredProducts.map((p) => (
            <div
              key={p.id}
              className="p-3.5 hover:bg-slate-50 flex items-center justify-between gap-4 transition-colors"
            >
              <div
                onClick={() => {
                  onSelectProduct(p);
                  onClose();
                }}
                className="flex items-center gap-3.5 cursor-pointer flex-1"
              >
                <div className="w-12 h-12 rounded overflow-hidden bg-slate-100 shrink-0">
                  <SafeImage
                    src={p.image}
                    alt={getLocalizedText(p.name, locale)}
                    className="w-full h-full object-cover"
                    fallbackIcon="fa-regular fa-image"
                    fallbackText=""
                  />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-slate-900">{getLocalizedText(p.name, locale)}</span>
                    <span className="text-[11px] font-medium text-slate-500 tabular-nums">
                      HS {p.hsCode}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 line-clamp-1">{getLocalizedText(p.shortDesc, locale)}</p>
                  <span className="text-[10px] text-slate-400">
                    {getLocalizedText(p.originRegion, locale)} · MOQ: {p.minOrderQty}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onRequestProduct(p);
                }}
                className="bg-brandGreen hover:bg-brandGreenDark text-white text-[11px] font-bold px-3 py-1.5 rounded shrink-0 cursor-pointer"
              >
                {ml('requestBtn', locale)}
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
