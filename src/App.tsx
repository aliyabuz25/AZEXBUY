import React, { useState, useEffect, useRef, useCallback, useMemo, ReactNode } from 'react';

function PageTransition({ viewKey, children }: { viewKey: string; children: ReactNode }) {
  const [displayed, setDisplayed] = useState<ReactNode>(() => children);
  const [animating, setAnimating] = useState(false);
  const prevKey = useRef(viewKey);
  const timerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    if (viewKey !== prevKey.current) {
      setAnimating(true);
      timerRef.current = setTimeout(() => {
        setDisplayed(children);
        prevKey.current = viewKey;
        setAnimating(false);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }, 160);
    } else {
      setDisplayed(children);
    }
    return () => { if (timerRef.current) clearTimeout(timerRef.current); };
  }, [viewKey, children]);

  return (
    <div style={{
      opacity: animating ? 0 : 1,
      transform: animating ? 'translateY(10px)' : 'none',
      transition: 'opacity 0.16s ease, transform 0.16s ease',
    }}>
      {displayed}
    </div>
  );
}
import {
  CmsService,
  Locale,
  ProducerApplication,
  ProductItem,
  RFQSubmission,
  ServiceApplication,
  StepItem,
  ViewMode,
  getLocalizedText,
} from './types';
import { SERVICES_PILLARS } from './data/translations';
import {
  useLocalization,
  CANONICAL_CATEGORY_LABELS,
  DEFAULT_CATEGORY_IMAGES,
  DEFAULT_CATEGORY_COUNTS,
} from './context/LocalizationContext';
import { Navbar } from './components/Navbar';
import {
  GlobalSearchModal,
  PrintableDossierModal,
  ProducerOnboardingModal,
  RFQBuilderModal,
} from './components/Modals';
import { AIDeskModal } from './components/AIDeskModal';
import {
  CatalogView,
  DossiersView,
  ProductSpecModal,
  SubpagePortalView,
} from './components/PortalViews';
import { ArticlesView } from './components/ArticlesView';
import { AboutView } from './components/AboutView';
import { InsightsView } from './components/InsightsView';
import { FavoritesView } from './components/FavoritesView';
import { ServiceApplicationModal } from './components/ServiceApplicationModal';
import { optimizeImageUrl } from './components/SafeImage';

const SAMPLE_INITIAL_RFQ: RFQSubmission = {
  id: 'AZX-RFQ-2026-4819',
  createdAt: '2026-10-21T09:30:00.000Z',
  buyerCompany: 'Hanseatic Food & Commodities GmbH',
  country: 'Germany',
  contactName: 'Dr. Markus Weber',
  email: 'm.weber@hanseatic-commodities.de',
  phone: '+49 40 3198 4410',
  incoterm: 'CIF',
  destinationPort: 'Port of Constanta / Hamburg',
  corridorRoute: 'Middle Corridor (TITR) -> Black Sea -> Central Europe',
  requiredCertifications: [
    'AQTA Phytosanitary Certificate',
    'Certificate of Origin (CT-1 / EUR.1)',
    'ISO 22000 / Quality Assay',
  ],
  items: [
    {
      productId: 'hazelnut-080222',
      productName: 'Hazelnut',
      hsCode: '080222',
      quantity: '40',
      unit: 'MT',
    },
    {
      productId: 'pomegranate-081090',
      productName: 'Pomegranate',
      hsCode: '081090',
      quantity: '18',
      unit: 'MT',
    },
  ],
  notes: 'Caliber 11-13mm natural shelled kernels in 25kg vacuum foil bags. Documentary L/C at sight.',
  status: 'Verified & Routing to Suppliers',
};

const SAMPLE_INITIAL_PRODUCER: ProducerApplication = {
  id: 'AZX-EXP-2026-2094',
  createdAt: '2026-10-20T14:15:00.000Z',
  companyName: 'Zaqatala-Sheki Hazelnut Cooperative LLC',
  voenTin: '1402938471',
  economicRegion: 'Sheki – Zaqatala',
  contactPerson: 'Rashad Aliyev',
  email: 'export@zaqatalahazelnut.az',
  phone: '+994 50 214 88 90',
  productName: 'Shelled Ata-Baba Hazelnut Kernels',
  hsCode: '080222',
  categoryKey: 'Agriculture & Food',
  monthlyCapacity: '180 MT / Month',
  certifications: ['AQTA Registration', 'CT-1 / EUR.1 Eligible', 'ISO 9001 / 22000', 'Halal Certified'],
  targetMarkets: ['European Union', 'GCC / Middle East', 'CIS & Central Asia'],
  outsourcedDeskRequested: true,
  readinessScore: 94,
  status: 'Audit Scheduled — Export Desk Assigned',
};

export default function App() {
  const [locale, setLocale] = useState<Locale>(() => {
    const saved = localStorage.getItem('azexbuy_locale') as Locale | null;
    const valid: Locale[] = ['EN', 'AZ', 'TR', 'RU', 'AR', 'ES'];
    return saved && valid.includes(saved) ? saved : 'AZ';
  });

  const VALID_VIEWS: ViewMode[] = ['home','buyers','producers','services','products','favorites','how-it-works','about','insights','contact','ai-desk','articles','dossiers'];

  const getViewFromHash = (): ViewMode => {
    const hash = window.location.hash.replace('#/', '').replace('#', '') as ViewMode;
    return VALID_VIEWS.includes(hash) ? hash : 'home';
  };

  const [activeView, setActiveViewState] = useState<ViewMode>(getViewFromHash);
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string>('all');

  const setActiveView = (view: ViewMode) => {
    setActiveViewState(view);
    window.location.hash = view === 'home' ? '' : `/${view}`;
  };

  useEffect(() => {
    const onHashChange = () => setActiveViewState(getViewFromHash());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const [rfqSubmissions, setRfqSubmissions] = useState<RFQSubmission[]>(() => {
    try {
      const saved = localStorage.getItem('azexbuy_rfqs');
      return saved ? JSON.parse(saved) : [SAMPLE_INITIAL_RFQ];
    } catch {
      return [SAMPLE_INITIAL_RFQ];
    }
  });

  const [producerApps, setProducerApps] = useState<ProducerApplication[]>(() => {
    try {
      const saved = localStorage.getItem('azexbuy_producers');
      return saved ? JSON.parse(saved) : [SAMPLE_INITIAL_PRODUCER];
    } catch {
      return [SAMPLE_INITIAL_PRODUCER];
    }
  });

  const [shortlistedIds, setShortlistedIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('azexbuy_shortlist');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Modals & Drawers
  const [rfqModalOpen, setRfqModalOpen] = useState(false);
  const [rfqInitialProduct, setRfqInitialProduct] = useState<ProductItem | null>(null);
  const [producerModalOpen, setProducerModalOpen] = useState(false);
  const [searchModalOpen, setSearchModalOpen] = useState(false);
  const [inspectedProduct, setInspectedProduct] = useState<ProductItem | null>(null);
  const [activePrintRFQ, setActivePrintRFQ] = useState<RFQSubmission | null>(null);
  const [activePrintProducer, setActivePrintProducer] = useState<ProducerApplication | null>(null);
  const [aiDeskOpen, setAiDeskOpen] = useState(false);
  const [serviceAppModalOpen, setServiceAppModalOpen] = useState(false);
  const [serviceAppPreselected, setServiceAppPreselected] = useState<string | undefined>(undefined);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const showToast = useCallback((msg: string) => {
    clearTimeout(toastTimerRef.current);
    setToastMessage(msg);
    toastTimerRef.current = setTimeout(() => setToastMessage(null), 3500);
  }, []);

  useEffect(() => () => clearTimeout(toastTimerRef.current), []);

  // Interactive inline step selection on Home view
  const [selectedStepInfo, setSelectedStepInfo] = useState<{
    track: 'buyer' | 'producer';
    step: StepItem;
  } | null>(null);

  // Selected Why Azerbaijan highlight on Home view
  const [activeAzFeatureIdx, setActiveAzFeatureIdx] = useState<number | null>(null);

  useEffect(() => {
    localStorage.setItem('azexbuy_locale', locale);
    document.documentElement.dir = locale === 'AR' ? 'rtl' : 'ltr';
    document.documentElement.lang = locale.toLowerCase();
  }, [locale]);

  // Dynamic SEO Synchronization from Admin Panel
  useEffect(() => {
    fetch('/api/seo')
      .then((r) => r.json())
      .then((res) => {
        if (res.success && res.data) {
          const s = res.data;
          const pageOverride = s.pageOverrides?.[activeView];
          const newTitle =
            pageOverride?.title ||
            (activeView === 'home'
              ? s.title
              : `${activeView.charAt(0).toUpperCase() + activeView.slice(1)} | ${s.title || 'AZEXBUY'}`);
          const newDesc = pageOverride?.description || s.description;

          if (newTitle) {
            document.title = newTitle;
            const ogTitle = document.querySelector('meta[property="og:title"]');
            if (ogTitle) ogTitle.setAttribute('content', newTitle);
          }
          if (newDesc) {
            const metaDesc = document.querySelector('meta[name="description"]');
            if (metaDesc) metaDesc.setAttribute('content', newDesc);
            const ogDesc = document.querySelector('meta[property="og:description"]');
            if (ogDesc) ogDesc.setAttribute('content', newDesc);
          }
          if (s.keywords) {
            let metaKw = document.querySelector('meta[name="keywords"]');
            if (!metaKw) {
              metaKw = document.createElement('meta');
              metaKw.setAttribute('name', 'keywords');
              document.head.appendChild(metaKw);
            }
            metaKw.setAttribute('content', s.keywords);
          }
          if (s.ogImage) {
            const ogImg = document.querySelector('meta[property="og:image"]');
            if (ogImg) ogImg.setAttribute('content', s.ogImage);
          }
          if (s.canonical) {
            let canon = document.querySelector('link[rel="canonical"]');
            if (!canon) {
              canon = document.createElement('link');
              canon.setAttribute('rel', 'canonical');
              document.head.appendChild(canon);
            }
            const hashPart = activeView === 'home' ? '' : `#/${activeView}`;
            canon.setAttribute('href', `${s.canonical.replace(/\/$/, '')}${hashPart}`);
          }
        }
      })
      .catch(() => {});
  }, [activeView, locale]);

  useEffect(() => {
    localStorage.setItem('azexbuy_rfqs', JSON.stringify(rfqSubmissions));
  }, [rfqSubmissions]);

  useEffect(() => {
    localStorage.setItem('azexbuy_producers', JSON.stringify(producerApps));
  }, [producerApps]);

  useEffect(() => {
    localStorage.setItem('azexbuy_shortlist', JSON.stringify(shortlistedIds));
  }, [shortlistedIds]);

  const handleOpenProductRFQ = (product: ProductItem) => {
    setRfqInitialProduct(product);
    setRfqModalOpen(true);
  };

  const handleOpenGeneralRFQ = () => {
    setRfqInitialProduct(null);
    setRfqModalOpen(true);
  };

  const OCTO_API = '';

  const handleSubmitRFQ = (newRfq: RFQSubmission) => {
    setRfqSubmissions((prev) => [newRfq, ...prev]);
    setRfqModalOpen(false);
    setActivePrintProducer(null);
    setActivePrintRFQ(newRfq);
    // Sync to backend first, then show toast
    fetch(`${OCTO_API}/api/azexbuy/rfqs`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newRfq),
    }).then(r => {
      if (r.ok) {
        showToast('Official RFQ dossier registered and stored in trade registry.');
      } else {
        showToast('RFQ submitted locally. Server sync failed — our team will follow up.');
        console.warn('[AZEXBUY] RFQ server sync failed:', r.status);
      }
    }).catch(() => {
      showToast('RFQ submitted locally. Server sync failed — our team will follow up.');
      console.warn('[AZEXBUY] RFQ server sync error');
    });
  };

  const handleSubmitProducer = (newApp: ProducerApplication) => {
    setProducerApps((prev) => [newApp, ...prev]);
    setProducerModalOpen(false);
    setActivePrintRFQ(null);
    setActivePrintProducer(newApp);
    // Sync to backend first, then show toast
    fetch(`${OCTO_API}/api/azexbuy/producers`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newApp),
    }).then(r => {
      if (r.ok) {
        showToast('Producer export registration submitted for technical audit.');
      } else {
        showToast('Registration submitted locally. Server sync failed — our team will follow up.');
        console.warn('[AZEXBUY] Producer server sync failed:', r.status);
      }
    }).catch(() => {
      showToast('Registration submitted locally. Server sync failed — our team will follow up.');
      console.warn('[AZEXBUY] Producer server sync error');
    });
  };

  const handleToggleShortlist = (id: string) => {
    setShortlistedIds((prev) => {
      const exists = prev.includes(id);
      showToast(exists ? 'Commodity removed from shortlist' : 'Commodity saved to RFQ shortlist');
      return exists ? prev.filter((item) => item !== id) : [...prev, id];
    });
  };

  const handleUpdateRFQStatus = (id: string, status: string, assignedTo?: string, note?: string) => {
    setRfqSubmissions((prev) =>
      prev.map((r) => {
        if (r.id !== id) return r;
        const internalNotes = note
          ? [...(r.internalNotes || []), `${new Date().toLocaleDateString()}: ${note}`]
          : r.internalNotes;
        return { ...r, status, assignedTo: assignedTo ?? r.assignedTo, internalNotes };
      })
    );
    showToast('RFQ dossier status updated.');
  };

  const handleUpdateProducerStatus = (id: string, status: string, assignedTo?: string, note?: string) => {
    setProducerApps((prev) =>
      prev.map((p) => {
        if (p.id !== id) return p;
        const internalNotes = note
          ? [...(p.internalNotes || []), `${new Date().toLocaleDateString()}: ${note}`]
          : p.internalNotes;
        return { ...p, status, assignedTo: assignedTo ?? p.assignedTo, internalNotes };
      })
    );
    showToast('Producer record status updated.');
  };

  const handleDeleteRFQ = (id: string) => {
    setRfqSubmissions((prev) => prev.filter((r) => r.id !== id));
    showToast('RFQ dossier removed from registry.');
  };

  const handleDeleteProducer = (id: string) => {
    setProducerApps((prev) => prev.filter((p) => p.id !== id));
    showToast('Producer record removed from registry.');
  };

  const {
    strings,
    heroImage,
    buyerCardImage,
    producerCardImage,
    whyAzImage,
    products: cmsProducts,
    services: cmsServicesPillars,
    buyerSteps: cmsBuyerSteps,
    producerSteps: cmsProducerSteps,
    cmsServices,
    contact,
    social,
    whyAzexbuyCustom,
    whyAzerbaijanCustom,
    footerLinksCustom,
    categoryImages,
    categoryCounts,
  } = useLocalization();
  const t = strings[locale] || strings.AZ || strings.EN;
  const featuredProducts = cmsProducts.filter((p: any) => p.featured);

  const allServicesForModal: CmsService[] = useMemo(() => {
    // If cmsServices is configured in CMS / Admin panel, use it directly!
    // This allows complete adding/removing/reordering of services from admin without duplicate injection.
    if (Array.isArray(cmsServices) && cmsServices.length > 0) {
      return [...cmsServices]
        .filter((s: CmsService) => s.isActive !== false)
        .sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));
    }

    const pillars = cmsServicesPillars && cmsServicesPillars.length > 0 ? cmsServicesPillars : SERVICES_PILLARS;
    const convertedPillars: CmsService[] = pillars.map((p: any, idx: number) => ({
      id: p.id,
      createdAt: '2026-01-01',
      title: p.title,
      description: p.subtitle,
      scope: {
        AZ: (p.items || []).map((it: any) => (typeof it === 'object' ? it.AZ || it.EN || '' : it)),
        EN: (p.items || []).map((it: any) => (typeof it === 'object' ? it.EN || it.AZ || '' : it)),
        TR: (p.items || []).map((it: any) => (typeof it === 'object' ? it.TR || it.EN || it.AZ || '' : it)),
        RU: (p.items || []).map((it: any) => (typeof it === 'object' ? it.RU || it.EN || it.AZ || '' : it)),
        AR: (p.items || []).map((it: any) => (typeof it === 'object' ? it.AR || it.EN || it.AZ || '' : it)),
        ES: (p.items || []).map((it: any) => (typeof it === 'object' ? it.ES || it.EN || it.AZ || '' : it)),
      },
      targetAudience: p.subtitle || {
        AZ: 'Azərbaycan ixracatçıları və beynəlxalq alıcılar',
        EN: 'Azerbaijani exporters and global buyers',
        TR: 'Azerbaycan ihracatçıları ve küresel alıcılar',
        RU: 'Азербайджанские экспортеры и мировые покупатели',
        AR: 'المصدرون والمنتجون والشركات التجارية',
        ES: 'Exportadores, productores y empresas comerciales',
      },
      iconClass: p.iconClass,
      colorClass: p.colorClass,
      serviceType: 'primary',
      sortOrder: idx + 1,
      isActive: true,
    }));

    return convertedPillars;
  }, [cmsServicesPillars, cmsServices]);

  // Dynamic WhyAZEXBUY items (from CMS content or localized translations)
  const effectiveWhyAzexbuyItems = useMemo(() => {
    if (Array.isArray(whyAzexbuyCustom?.items) && whyAzexbuyCustom.items.length > 0) {
      return whyAzexbuyCustom.items.map((it: any) => ({
        icon: it.icon || 'fa-solid fa-circle-check',
        title: getLocalizedText(it.title, locale) || it.title?.AZ || it.title?.EN || '',
        desc: getLocalizedText(it.desc, locale) || it.desc?.AZ || it.desc?.EN || '',
        metric: typeof it.metric === 'string'
          ? it.metric
          : (getLocalizedText(it.metric, locale) || it.metric?.AZ || it.metric?.EN || ''),
      }));
    }
    const fallbackIcons = [
      'fa-regular fa-circle-check',
      'fa-solid fa-globe',
      'fa-solid fa-chart-line',
      'fa-regular fa-clipboard',
      'fa-solid fa-truck',
    ];
    return (t.whyAzexbuy.items || []).map((it, idx) => ({
      icon: fallbackIcons[idx] || 'fa-solid fa-circle-check',
      title: it.title,
      desc: it.desc,
      metric: it.metric,
    }));
  }, [whyAzexbuyCustom, t.whyAzexbuy, locale]);

  // Dynamic WhyAzerbaijan features (from CMS content or localized translations)
  const effectiveWhyAzFeatures = useMemo(() => {
    if (Array.isArray(whyAzerbaijanCustom?.features) && whyAzerbaijanCustom.features.length > 0) {
      return whyAzerbaijanCustom.features.map((ft: any) => ({
        icon: ft.icon || 'fa-solid fa-circle-check',
        line1: getLocalizedText(ft.line1, locale) || ft.line1?.AZ || ft.line1?.EN || '',
        line2: getLocalizedText(ft.line2, locale) || ft.line2?.AZ || ft.line2?.EN || '',
        detail: getLocalizedText(ft.detail, locale) || ft.detail?.AZ || ft.detail?.EN || '',
      }));
    }
    const fallbackAzIcons = [
      'fa-solid fa-location-dot',
      'fa-solid fa-cubes-stacked',
      'fa-regular fa-circle-check',
      'fa-solid fa-seedling',
    ];
    return (t.whyAzerbaijan.features || []).map((ft, idx) => ({
      icon: fallbackAzIcons[idx] || 'fa-solid fa-circle-check',
      line1: ft.line1,
      line2: ft.line2,
      detail: ft.detail,
    }));
  }, [whyAzerbaijanCustom, t.whyAzerbaijan, locale]);

  // Social media list for footer - strictly: X, Facebook, Instagram, LinkedIn, WhatsApp
  const socialList = useMemo(() => {
    if (!social) return [];

    const isXActive = social.x_active !== false && social.twitter_active !== false;
    const isFbActive = social.facebook_active !== false;
    const isInstaActive = social.instagram_active !== false;
    const isLiActive = social.linkedin_active !== false;
    const isWaActive = social.whatsapp_active !== false;

    const items = [
      {
        key: 'x',
        label: 'X',
        url: social.x || social.twitter || '',
        active: isXActive,
        icon: (
          <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
          </svg>
        ),
        hoverBg: 'hover:bg-black',
      },
      {
        key: 'facebook',
        label: 'Facebook',
        url: social.facebook || '',
        active: isFbActive,
        icon: <i className="fa-brands fa-facebook-f text-xs"></i>,
        hoverBg: 'hover:bg-[#1877F2]',
      },
      {
        key: 'instagram',
        label: 'Instagram',
        url: social.instagram || '',
        active: isInstaActive,
        icon: <i className="fa-brands fa-instagram text-xs"></i>,
        hoverBg: 'hover:bg-[#E1306C]',
      },
      {
        key: 'linkedin',
        label: 'LinkedIn',
        url: social.linkedin || '',
        active: isLiActive,
        icon: <i className="fa-brands fa-linkedin-in text-xs"></i>,
        hoverBg: 'hover:bg-[#0A66C2]',
      },
      {
        key: 'whatsapp',
        label: 'WhatsApp',
        url: social.whatsapp || '',
        active: isWaActive,
        icon: <i className="fa-brands fa-whatsapp text-xs"></i>,
        hoverBg: 'hover:bg-[#25D366]',
      },
    ];

    // Only render items that are actively enabled in admin AND have a valid URL
    return items.filter(it => it.active && it.url && String(it.url).trim().length > 0);
  }, [social]);

  // ── Category tiles (home "Selected Products" section) ────────────────────
  const CAT_ICONS: Record<string, string> = {
    industrial: 'fa-solid fa-industry',
    agro: 'fa-solid fa-seedling',
    construction: 'fa-solid fa-trowel-bricks',
    packaging: 'fa-solid fa-box-open',
    chemicals: 'fa-solid fa-flask',
    food: 'fa-solid fa-bowl-food',
    metals: 'fa-solid fa-cubes-stacked',
    textile: 'fa-solid fa-scroll',
  };
  const CAT_DEFAULT_LABELS = CANONICAL_CATEGORY_LABELS;

  const categoryTiles = useMemo(() => {
    const counts: Record<string, number> = {};
    const labels: Record<string, any> = {};
    cmsProducts.forEach((p: any) => {
      const key = p.categoryKey || 'agro';
      counts[key] = (counts[key] || 0) + 1;
      if (!labels[key] && p.categoryLabel) labels[key] = p.categoryLabel;
    });

    // All standard categories that should appear in "Seçilmiş Məhsullar" section
    const primaryKeys = ['industrial', 'agro', 'construction', 'packaging', 'chemicals', 'food'];

    // Also include any other category key present in cmsProducts
    const extraKeys = Object.keys(counts).filter((k) => !primaryKeys.includes(k) && counts[k] > 0);
    const allKeys = [...primaryKeys, ...extraKeys];

    const getFinalCount = (k: string) => {
      if (categoryCounts && typeof categoryCounts[k] === 'number') {
        return categoryCounts[k];
      }
      if (counts[k] && counts[k] > 0) {
        return counts[k];
      }
      return DEFAULT_CATEGORY_COUNTS[k] || 0;
    };

    // Sort by product count descending so the categories with the most items are first, matching requested order
    allKeys.sort((a, b) => getFinalCount(b) - getFinalCount(a));

    return allKeys.map((key) => ({
      key,
      icon: CAT_ICONS[key] || 'fa-solid fa-cube',
      label: CANONICAL_CATEGORY_LABELS[key] || labels[key] || { EN: key, AZ: key },
      image: categoryImages?.[key] || DEFAULT_CATEGORY_IMAGES[key] || '',
      count: getFinalCount(key),
    }));
  }, [cmsProducts, categoryImages, categoryCounts]);

  return (
    <div className="min-h-screen flex flex-col bg-white text-brandText">
      {/* Main Sticky Header */}
      <Navbar
        locale={locale}
        setLocale={setLocale}
        activeView={activeView}
        setActiveView={setActiveView}
        onOpenSearch={() => setSearchModalOpen(true)}
        onOpenRFQ={handleOpenGeneralRFQ}
        onOpenAIDesk={() => setAiDeskOpen(true)}
        dossiersCount={rfqSubmissions.length + producerApps.length}
        shortlistCount={shortlistedIds.length}
      />

      {/* Breadcrumb bar when inside a dedicated portal view */}
      {activeView !== 'home' && (
        <div className="bg-slate-100 border-b border-slate-200 py-2 no-print">
          <div className="custom-container flex items-center justify-between text-xs">
            <div className="flex items-center gap-2 text-slate-600">
              <button
                type="button"
                onClick={() => setActiveView('home')}
                className="font-bold text-brandNavy hover:underline cursor-pointer flex items-center gap-1"
              >
                <i className="fa-solid fa-arrow-left text-[10px]"></i>
                <span>{t.nav.home}</span>
              </button>
              <span>/</span>
              <span className="font-semibold text-slate-800 capitalize">{activeView}</span>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Switcher */}
      <main className="flex-1">
        <PageTransition viewKey={activeView}>
        {activeView === 'home' && (
          <>
            {/* BEGIN: HeroSection */}
            <section
              className="relative min-h-[500px] lg:min-h-[560px] flex items-center bg-gray-900 border-b border-gray-100 overflow-hidden"
              data-purpose="hero-banner"
            >
              {/* Full-width authentic Baku panorama & traditional Azerbaijani bountiful table background image */}
              <div className="absolute inset-0 z-0">
                <img
                  alt="Azerbaijani products, pomegranates, hazelnuts, traditional armudu tea glasses, samovar and Baku Flame Towers landscape"
                  className="w-full h-full object-cover object-center"
                  referrerPolicy="no-referrer"
                  src={optimizeImageUrl(heroImage, 1400)}
                  fetchPriority="high"
                  decoding="async"
                />
                {/* Soft readable gradient overlay to ensure high contrast for typography and buttons */}
                <div className="absolute inset-0 bg-gradient-to-r from-white/95 via-white/80 to-white/20"></div>
              </div>

              <div className="custom-container relative z-10 w-full py-10">
                <div className="max-w-2xl">
                  <span className="block tracking-wider uppercase text-lg sm:text-xl font-extrabold text-brandNavy mb-2">
                    {t.hero.kicker}
                  </span>
                  <h1 className="text-3xl sm:text-4xl lg:text-[44px] font-black tracking-tight text-brandNavy leading-[1.18] mb-4">
                    {t.hero.title}
                  </h1>
                  <p className="text-base text-gray-700 mb-8 max-w-xl leading-relaxed font-normal">
                    {t.hero.subtitle}
                  </p>

                  {/* Hero Dual CTA Cards */}
                  <div className="flex flex-col sm:flex-row items-stretch gap-4 max-w-xl">
                    {/* CTA 1: Buyers */}
                    <button
                      type="button"
                      onClick={handleOpenGeneralRFQ}
                      className="flex-1 bg-brandNavy hover:bg-brandNavyDark text-white p-4 rounded-md shadow-sm transition-all flex items-center justify-between group cursor-pointer text-left"
                    >
                      <div className="flex items-center gap-3.5">
                        <div className="w-10 h-10 rounded bg-white/10 flex items-center justify-center text-lg shrink-0">
                          <i className="fa-solid fa-cart-shopping"></i>
                        </div>
                        <div className="text-left">
                          <span className="block text-xs uppercase font-extrabold tracking-wider text-blue-200 leading-none mb-1">
                            {t.hero.buyLabel}
                          </span>
                          <span className="block text-sm font-semibold text-white">
                            {t.hero.buyAction}
                          </span>
                        </div>
                      </div>
                      <i className="fa-solid fa-arrow-right text-sm text-gray-300 group-hover:translate-x-1 transition-transform"></i>
                    </button>

                    {/* CTA 2: Producers */}
                    <button
                      type="button"
                      onClick={() => setProducerModalOpen(true)}
                      className="flex-1 bg-brandGreen hover:bg-brandGreenDark text-white p-4 rounded-md shadow-sm transition-all flex items-center justify-between group cursor-pointer text-left"
                    >
                      <div className="flex items-center gap-3.5">
                        <div className="w-10 h-10 rounded bg-white/10 flex items-center justify-center text-lg shrink-0">
                          <i className="fa-solid fa-seedling"></i>
                        </div>
                        <div className="text-left">
                          <span className="block text-xs uppercase font-extrabold tracking-wider text-green-100 leading-none mb-1">
                            {t.hero.exportLabel}
                          </span>
                          <span className="block text-sm font-semibold text-white">
                            {t.hero.exportAction}
                          </span>
                        </div>
                      </div>
                      <i className="fa-solid fa-arrow-right text-sm text-gray-200 group-hover:translate-x-1 transition-transform"></i>
                    </button>
                  </div>
                </div>
              </div>
            </section>
            {/* END: HeroSection */}

            {/* BEGIN: WhyAZEXBUY */}
            <section
              className="bg-white border-b border-gray-100 py-6"
              data-purpose="value-propositions"
            >
              <div className="custom-container">
                <h2 className="text-xl font-extrabold text-brandNavy mb-4">
                  {t.whyAzexbuy.heading}
                </h2>
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-6">
                  {effectiveWhyAzexbuyItems.map((item, idx) => (
                    <div key={idx} className="flex flex-col items-start pr-2">
                      <div className="w-11 h-11 rounded-lg bg-blue-50 text-brandNavy flex items-center justify-center text-xl mb-3 shadow-xs">
                        <i className={item.icon || 'fa-solid fa-circle-check'}></i>
                      </div>
                      <h3 className="text-sm font-bold text-gray-900 mb-1">{item.title}</h3>
                      <p className="text-xs text-gray-500 leading-relaxed">{item.desc}</p>
                      {item.metric && (
                        <span className="text-[10px] font-bold text-brandGreen font-mono mt-1.5 block">
                          {item.metric}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </section>
            {/* END: WhyAZEXBUY */}

            {/* BEGIN: DualAudienceCards */}
            <section className="bg-white py-6" data-purpose="audience-split">
              <div className="custom-container">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Left: For Buyers */}
                  <div className="relative bg-gradient-to-r from-[#ebf5fe] via-[#edf6fe] to-[#D4E9F4] rounded-xl border border-blue-100/80 overflow-hidden flex flex-col sm:flex-row items-stretch justify-between shadow-sm min-h-[220px]">
                    {/* Content Side */}
                    <div className="p-6 sm:p-7 flex flex-col justify-between max-w-sm sm:max-w-md z-10 relative">
                      <div>
                        <span className="text-[11px] font-extrabold tracking-wider uppercase text-brandBlue block mb-1.5">
                          {t.bilateral.buyersTag}
                        </span>
                        <h3 className="text-2xl font-black text-brandNavy mb-2.5 leading-tight tracking-tight">
                          {t.bilateral.buyersTitle}
                        </h3>
                        <p className="text-xs sm:text-sm text-gray-600 leading-relaxed mb-6 font-normal max-w-xs">
                          {t.bilateral.buyersDesc}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={handleOpenGeneralRFQ}
                        className="inline-flex items-center gap-2 bg-brandNavy hover:bg-brandNavyDark text-white text-xs font-bold px-5 py-2.5 rounded-full transition-all w-fit shadow-sm cursor-pointer"
                      >
                        <span>{t.bilateral.buyersBtn}</span>
                        <i className="fa-solid fa-arrow-right text-[11px]"></i>
                      </button>
                    </div>
                    {/* Image Graphic with Smooth Seamless Gradient Fade */}
                    <div className="absolute inset-0 w-full h-full overflow-hidden pointer-events-none z-0">
                      <img
                        alt="Cargo container ship with global network"
                        className="w-full h-full object-cover object-right"
                        referrerPolicy="no-referrer"
                        src={optimizeImageUrl(buyerCardImage, 800)}
                        loading="lazy"
                        decoding="async"
                      />
                      <div className="absolute inset-0 bg-gradient-to-r from-[#edf6fe] via-[#edf6fe]/90 via-45% to-transparent"></div>
                    </div>
                  </div>

                  {/* Right: For Producers */}
                  <div className="relative bg-gradient-to-r from-[#eef9f5] via-[#f0fbf7] to-[#d8f3e9] rounded-xl border border-emerald-100/80 overflow-hidden flex flex-col sm:flex-row items-stretch justify-between shadow-sm min-h-[220px]">
                    {/* Content Side */}
                    <div className="p-6 sm:p-7 flex flex-col justify-between max-w-sm sm:max-w-md z-10 relative">
                      <div>
                        <span className="text-[11px] font-extrabold tracking-wider uppercase text-brandGreen block mb-1.5">
                          {t.bilateral.producersTag}
                        </span>
                        <h3 className="text-2xl font-black text-brandNavy mb-2.5 leading-tight tracking-tight">
                          {t.bilateral.producersTitle}
                        </h3>
                        <p className="text-xs sm:text-sm text-gray-600 leading-relaxed mb-6 font-normal max-w-xs">
                          {t.bilateral.producersDesc}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setProducerModalOpen(true)}
                        className="inline-flex items-center gap-2 bg-brandGreen hover:bg-brandGreenDark text-white text-xs font-bold px-5 py-2.5 rounded-full transition-all w-fit shadow-sm cursor-pointer"
                      >
                        <span>{t.bilateral.producersBtn}</span>
                        <i className="fa-solid fa-arrow-right text-[11px]"></i>
                      </button>
                    </div>
                    {/* Image Graphic with Smooth Seamless Gradient Fade */}
                    <div className="absolute inset-0 w-full h-full overflow-hidden pointer-events-none z-0">
                      <img
                        alt="Modern industrial manufacturing factory"
                        className="w-full h-full object-cover object-right"
                        referrerPolicy="no-referrer"
                        src={optimizeImageUrl(producerCardImage, 800)}
                        loading="lazy"
                        decoding="async"
                      />
                      <div className="absolute inset-0 bg-gradient-to-r from-[#f0fbf7] via-[#f0fbf7]/90 via-45% to-transparent"></div>
                    </div>
                  </div>
                </div>
              </div>
            </section>
            {/* END: DualAudienceCards */}

            {/* BEGIN: OurServices */}
            <section
              className="bg-white border-t border-gray-100 py-6"
              data-purpose="services-overview"
            >
              <div className="custom-container">
                <div className="mb-4 flex flex-col sm:flex-row sm:items-end justify-between gap-2">
                  <div>
                    <h2 className="text-2xl font-extrabold text-brandNavy">
                      {t.services.heading}
                    </h2>
                    <p className="text-xs sm:text-sm text-gray-500 mt-1">
                      {t.services.subheading}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveView('services')}
                    className="text-xs font-bold text-brandNavy hover:text-brandGreen flex items-center gap-1.5 cursor-pointer"
                  >
                    <span>Explore Outsourced Export Desk</span>
                    <i className="fa-solid fa-arrow-right text-[10px]"></i>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                  {cmsServicesPillars.map((srv) => (
                    <div
                      key={srv.id}
                      className="border border-gray-200/90 rounded-lg p-5 flex flex-col justify-between hover:shadow-md transition-shadow"
                    >
                      <div>
                        <div
                          className={`w-12 h-12 rounded-full ${srv.colorClass} text-white flex items-center justify-center text-xl mb-4 shadow-sm`}
                        >
                          <i className={srv.iconClass}></i>
                        </div>
                        <h3 className="text-base font-bold text-gray-900 mb-3">
                          {getLocalizedText(srv.title, locale)}
                        </h3>
                        <p className="text-xs text-gray-600 leading-relaxed mb-4">
                          {getLocalizedText(srv.subtitle, locale)}
                        </p>
                        <ul className="space-y-1.5 text-xs text-gray-600 mb-6 font-medium">
                          {srv.items.map((it, idx) => (
                            <li key={idx} className="flex items-center gap-2">
                              <span className="w-1 h-1 rounded-full bg-gray-400"></span>
                              {getLocalizedText(it, locale)}
                            </li>
                          ))}
                        </ul>
                      </div>
                      <div className="flex items-center justify-between gap-2 pt-3 border-t border-gray-100">
                        <button
                          type="button"
                          onClick={() => { setServiceAppPreselected(srv.id); setServiceAppModalOpen(true); }}
                          className="inline-flex items-center gap-1.5 text-xs font-bold text-brandNavy hover:text-brandGreen cursor-pointer"
                        >
                          <span>{locale === 'AZ' ? 'Müraciət et' : locale === 'TR' ? 'Başvur' : locale === 'RU' ? 'Подать заявку' : 'Apply'}</span>
                          <i className="fa-solid fa-arrow-right text-[10px]"></i>
                        </button>
                        <button
                          type="button"
                          onClick={() => setActiveView('services')}
                          className={`inline-flex items-center gap-1 text-[11px] font-medium ${srv.linkColorClass} hover:underline cursor-pointer`}
                        >
                          <span>{t.services.learnMore}</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>
            {/* END: OurServices */}

            {/* BEGIN: HowItWorks */}
            <section
              className="bg-slate-50/70 border-t border-b border-gray-200/80 py-6 overflow-hidden"
              data-purpose="process-pipeline"
            >
              <div className="custom-container">
                <div className="flex flex-col lg:flex-row gap-8 items-start lg:items-center">
                  {/* Left Side Intro */}
                  <div className="lg:w-1/4 shrink-0">
                    <h2 className="text-2xl font-extrabold text-brandNavy mb-2">
                      {t.howItWorks.heading}
                    </h2>
                    <p className="text-xs text-gray-600 mb-6 leading-relaxed">
                      {t.howItWorks.subheading}
                    </p>
                    <button
                      type="button"
                      onClick={() => setActiveView('how-it-works')}
                      className="inline-flex items-center gap-2 bg-brandNavy hover:bg-brandNavyDark text-white text-xs font-bold px-4 py-2.5 rounded transition-all cursor-pointer"
                    >
                      <span>{t.howItWorks.seeFullProcess}</span>
                      <i className="fa-solid fa-arrow-right text-[11px]"></i>
                    </button>
                  </div>

                  {/* Right Side Process Timelines */}
                  <div className="lg:w-3/4 w-full flex flex-col gap-6 overflow-x-auto pb-2">
                    {/* Buyers Pipeline (7 steps) */}
                    <div className="min-w-[760px] bg-white border border-slate-200/90 rounded-xl p-4 shadow-2xs">
                      <div className="flex items-center justify-between mb-3.5 pb-2 border-b border-slate-100">
                        <span className="text-xs font-extrabold tracking-wide uppercase text-blue-700 flex items-center gap-2">
                          <i className="fa-solid fa-basket-shopping text-blue-600"></i>
                          {t.howItWorks.forBuyersLabel}
                        </span>
                        <span className="text-[11px] text-slate-400 font-medium">
                          {cmsBuyerSteps.length} {locale === 'AZ' ? 'mərhələ' : locale === 'TR' ? 'aşama' : locale === 'RU' ? 'этапов' : locale === 'AR' ? 'مراحل' : locale === 'ES' ? 'pasos' : 'steps'}
                        </span>
                      </div>
                      <div className="flex items-center gap-3">
                        <div
                          className="flex-1 grid gap-2 relative"
                          style={{ gridTemplateColumns: `repeat(${Math.max(cmsBuyerSteps.length, 1)}, minmax(0, 1fr))` }}
                        >
                          {cmsBuyerSteps.map((step, idx) => {
                            const isLast = idx === cmsBuyerSteps.length - 1;
                            const isSelected =
                              selectedStepInfo?.track === 'buyer' &&
                              selectedStepInfo.step.number === step.number;
                            return (
                              <button
                                key={`${step.number}-${idx}`}
                                type="button"
                                onClick={() =>
                                  setSelectedStepInfo(
                                    isSelected ? null : { track: 'buyer', step }
                                  )
                                }
                                className={`flex flex-col items-center text-center relative cursor-pointer group ${
                                  !isLast ? 'step-line' : ''
                                }`}
                              >
                                <span
                                  className={`w-7 h-7 rounded-full text-white font-bold text-xs flex items-center justify-center relative z-10 shadow-sm mb-1.5 transition-transform group-hover:scale-110 tabular-nums ${
                                    isSelected ? 'bg-brandNavy ring-2 ring-blue-300' : 'bg-blue-600'
                                  }`}
                                >
                                  {idx + 1}
                                </span>
                                <span className="text-[10.5px] leading-tight text-gray-700 font-medium group-hover:text-brandNavy">
                                  {getLocalizedText(step.title, locale)}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                        {/* Right-end CTA for Buyers */}
                        <div className="shrink-0 pl-3 border-l border-slate-200 flex items-center">
                          <button
                            type="button"
                            onClick={handleOpenGeneralRFQ}
                            className="inline-flex items-center gap-2 bg-brandNavy hover:bg-brandNavyDark text-white text-xs font-bold px-3.5 py-2.5 rounded-lg shadow-sm hover:shadow transition-all cursor-pointer group whitespace-nowrap"
                          >
                            <i className="fa-solid fa-file-circle-plus text-blue-300 group-hover:scale-110 transition-transform"></i>
                            <span>Start Buyer RFQ</span>
                            <i className="fa-solid fa-arrow-right text-[10px] text-blue-300 group-hover:translate-x-0.5 transition-transform"></i>
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Producers Pipeline (10 steps) */}
                    <div className="min-w-[820px] bg-white border border-slate-200/90 rounded-xl p-4 shadow-2xs">
                      <div className="flex items-center justify-between mb-3.5 pb-2 border-b border-slate-100">
                        <span className="text-xs font-extrabold tracking-wide uppercase text-brandGreen flex items-center gap-2">
                          <i className="fa-solid fa-industry text-brandGreen"></i>
                          {t.howItWorks.forProducersLabel}
                        </span>
                        <span className="text-[11px] text-slate-400 font-medium">
                          {cmsProducerSteps.length} {locale === 'AZ' ? 'mərhələ' : locale === 'TR' ? 'aşama' : locale === 'RU' ? 'этапов' : locale === 'AR' ? 'مراحل' : locale === 'ES' ? 'pasos' : 'steps'}
                        </span>
                      </div>
                      <div className="flex items-center gap-3">
                        <div
                          className="flex-1 grid gap-1.5 relative"
                          style={{ gridTemplateColumns: `repeat(${Math.max(cmsProducerSteps.length, 1)}, minmax(0, 1fr))` }}
                        >
                          {cmsProducerSteps.map((step, idx) => {
                            const isLast = idx === cmsProducerSteps.length - 1;
                            const isSelected =
                              selectedStepInfo?.track === 'producer' &&
                              selectedStepInfo.step.number === step.number;
                            return (
                              <button
                                key={`${step.number}-${idx}`}
                                type="button"
                                onClick={() =>
                                  setSelectedStepInfo(
                                    isSelected ? null : { track: 'producer', step }
                                  )
                                }
                                className={`flex flex-col items-center text-center relative cursor-pointer group ${
                                  !isLast ? 'step-line' : ''
                                }`}
                              >
                                <span
                                  className={`w-6 h-6 rounded-full text-white font-bold text-[11px] flex items-center justify-center relative z-10 shadow-sm mb-1.5 transition-transform group-hover:scale-110 tabular-nums ${
                                    isSelected
                                      ? 'bg-brandNavy ring-2 ring-emerald-300'
                                      : 'bg-brandGreen'
                                  }`}
                                >
                                  {idx + 1}
                                </span>
                                <span className="text-[9.5px] leading-tight text-gray-700 group-hover:text-brandGreen">
                                  {getLocalizedText(step.title, locale)}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                        {/* Right-end CTA for Producers */}
                        <div className="shrink-0 pl-3 border-l border-slate-200 flex items-center">
                          <button
                            type="button"
                            onClick={() => setProducerModalOpen(true)}
                            className="inline-flex items-center gap-2 bg-brandGreen hover:bg-emerald-700 text-white text-xs font-bold px-3.5 py-2.5 rounded-lg shadow-sm hover:shadow transition-all cursor-pointer group whitespace-nowrap"
                          >
                            <i className="fa-solid fa-id-card-clip text-emerald-200 group-hover:scale-110 transition-transform"></i>
                            <span>Register Producer</span>
                            <i className="fa-solid fa-arrow-right text-[10px] text-emerald-200 group-hover:translate-x-0.5 transition-transform"></i>
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Interactive Step Drawer when user clicks any step circle */}
                    {selectedStepInfo && (
                      <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 animate-fadeIn">
                        <div>
                          <div className="flex items-center gap-2 text-[11px] font-bold uppercase text-brandNavy mb-0.5">
                            <span className="bg-slate-100 text-slate-700 px-2 py-0.5 rounded font-mono text-[10px]">
                              #{selectedStepInfo.step.number}
                            </span>
                            <span>{selectedStepInfo.step.authority}</span>
                            {selectedStepInfo.step.sla && (
                              <span className="text-brandGreen tabular-nums font-semibold">
                                {selectedStepInfo.step.sla}
                              </span>
                            )}
                          </div>
                          <h4 className="text-sm font-extrabold text-slate-900 mt-1">
                            {getLocalizedText(selectedStepInfo.step.detailTitle, locale)}
                          </h4>
                          <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                            {getLocalizedText(selectedStepInfo.step.description, locale)}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => setSelectedStepInfo(null)}
                            className="text-slate-400 hover:text-slate-700 p-1.5 cursor-pointer rounded-full hover:bg-slate-100 transition-colors"
                            title="Bağla"
                          >
                            <i className="fa-solid fa-xmark text-sm"></i>
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </section>
            {/* END: HowItWorks */}

            {/* BEGIN: FeaturedProducts */}
            <section className="bg-white py-6" data-purpose="featured-products">
              <div className="custom-container">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h2 className="text-2xl font-extrabold text-brandNavy">
                      {t.featuredProducts.heading}
                    </h2>
                    <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
                      {t.featuredProducts.subheading}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCategoryFilter('all');
                      setActiveView('products');
                    }}
                    className="text-xs font-bold text-brandNavy hover:text-brandGreen flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <span>{t.featuredProducts.viewAll}</span>
                    <i className="fa-solid fa-arrow-right text-[11px]"></i>
                  </button>
                </div>

                {/* Category tiles — with high quality category images, counts and graceful fallback */}
                {categoryTiles.length > 0 ? (
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
                    {categoryTiles.map((cat) => (
                      <button
                        key={cat.key}
                        type="button"
                        onClick={() => {
                          setSelectedCategoryFilter(cat.key);
                          setActiveView('products');
                        }}
                        className="group relative border border-gray-200/90 hover:border-brandGreen/60 rounded-xl bg-white hover:shadow-lg transition-all duration-200 text-left flex flex-col p-2.5 sm:p-3 hover:-translate-y-0.5 cursor-pointer"
                      >
                        {/* Category Image thumbnail */}
                        <div className="w-full aspect-[4/3] rounded-lg overflow-hidden bg-slate-100 relative mb-2.5 flex items-center justify-center">
                          {cat.image ? (
                            <img
                              src={optimizeImageUrl(cat.image, 320)}
                              alt={getLocalizedText(cat.label, locale)}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                              loading="lazy"
                              decoding="async"
                              onError={(e) => {
                                const target = e.currentTarget;
                                target.style.display = 'none';
                                const parent = target.parentElement;
                                if (parent && !parent.querySelector('.no-img-fallback')) {
                                  const fallback = document.createElement('div');
                                  fallback.className = 'no-img-fallback flex flex-col items-center justify-center gap-1 text-slate-400 p-2 text-center';
                                  fallback.innerHTML = '<i class="fa-regular fa-image text-2xl text-slate-300"></i><span class="text-[9px] uppercase tracking-wider font-semibold text-slate-400">Şəkil yoxdur</span>';
                                  parent.appendChild(fallback);
                                }
                              }}
                            />
                          ) : (
                            <div className="flex flex-col items-center justify-center gap-1 text-slate-400 p-2 text-center">
                              <i className="fa-regular fa-image text-2xl text-slate-300"></i>
                              <span className="text-[9px] uppercase tracking-wider font-semibold text-slate-400">Şəkil yoxdur</span>
                            </div>
                          )}
                        </div>

                        {/* Category Info */}
                        <div className="flex-1 flex flex-col justify-between w-full">
                          <span className="block text-xs font-bold text-gray-900 group-hover:text-brandGreen transition-colors leading-tight line-clamp-2 min-h-[2rem]">
                            {getLocalizedText(cat.label, locale)}
                          </span>
                          <div className="mt-2 pt-2 border-t border-gray-100 flex items-center justify-between">
                            <span className="inline-block text-[10px] font-semibold text-brandNavy bg-brandNavy/5 border border-brandNavy/10 px-2 py-0.5 rounded-full tabular-nums">
                              {cat.count} {cat.count === 1 ? (locale === 'AZ' ? 'məhsul' : locale === 'TR' ? 'ürün' : locale === 'RU' ? 'товар' : 'item') : (locale === 'AZ' ? 'məhsul' : locale === 'TR' ? 'ürün' : locale === 'RU' ? 'товара' : 'items')}
                            </span>
                            <i className="fa-solid fa-arrow-right text-[10px] text-gray-300 group-hover:text-brandGreen group-hover:translate-x-0.5 transition-all"></i>
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="border border-gray-200 rounded-lg p-6 flex items-center justify-center gap-3 text-sm text-gray-500">
                    <i className="fa-solid fa-box-open text-2xl text-gray-300"></i>
                    <span>{locale === 'AZ' ? 'Kateqoriya üzrə məhsullar hazır deyil' : locale === 'TR' ? 'Kategoriye ürünü hazır değil' : locale === 'RU' ? 'Нет товаров по категориям' : 'No products by category yet'}</span>
                  </div>
                )}
              </div>
            </section>
            {/* END: FeaturedProducts */}

            {/* BEGIN: WhyAzerbaijan */}
            <section
              className="relative w-full bg-[#00243E] text-white overflow-hidden min-h-[160px] sm:min-h-[180px] lg:min-h-[190px] flex items-center border-t border-gray-100"
              data-purpose="azerbaijan-advantages"
            >
              {/* Full-width Panoramic Baku Boulevard Sunset Background Image */}
              <div className="absolute inset-0 z-0">
                <img
                  alt="Baku Boulevard, Caspian Sea, Flame Towers, and Baku TV Tower panorama at dusk"
                  className="w-full h-full object-cover object-right"
                  referrerPolicy="no-referrer"
                  src={optimizeImageUrl(whyAzImage, 1200)}
                  loading="lazy"
                  decoding="async"
                />
                {/* Smooth deep navy gradient overlay transitioning to transparent on the right */}
                <div className="absolute inset-0 bg-gradient-to-r from-[#00243E] via-[#00243E]/90 via-45% to-transparent"></div>
              </div>

              <div className="custom-container relative z-10 w-full py-7 sm:py-8">
                <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 lg:gap-10">
                  {/* Left: Heading, Subtitle & Button */}
                  <div className="max-w-md text-left z-10">
                    <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white mb-2">
                      {t.whyAzerbaijan.heading}
                    </h2>
                    <p className="text-xs text-gray-200/90 leading-relaxed font-normal mb-4 max-w-sm">
                      {t.whyAzerbaijan.desc}
                    </p>
                    <button
                      type="button"
                      onClick={() => setActiveView('insights')}
                      className="inline-flex items-center gap-2 border border-white/30 hover:border-white text-white text-xs font-semibold px-4 py-1.5 rounded transition-colors bg-[#001728]/50 hover:bg-[#001728]/80 cursor-pointer"
                    >
                      <span>{t.whyAzerbaijan.learnMore}</span>
                      <i className="fa-solid fa-arrow-right text-[10px]"></i>
                    </button>
                  </div>

                  {/* Middle: Crisp White Icons with Labels */}
                  <div className="flex flex-wrap items-center gap-6 sm:gap-9 text-center z-10">
                    {effectiveWhyAzFeatures.map((feat, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() =>
                          setActiveAzFeatureIdx(activeAzFeatureIdx === idx ? null : idx)
                        }
                        className="flex flex-col items-center group cursor-pointer"
                      >
                        <div className="w-8 h-8 flex items-center justify-center text-white/90 group-hover:text-amber-300 text-lg mb-1 transition-colors">
                          <i className={feat.icon || 'fa-solid fa-circle-check'}></i>
                        </div>
                        <span className="text-[11px] leading-tight font-medium text-white/90 max-w-[85px]">
                          {feat.line1}
                          <br />
                          {feat.line2}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                {activeAzFeatureIdx !== null && effectiveWhyAzFeatures[activeAzFeatureIdx] && (
                  <div className="mt-4 p-3.5 bg-[#001728]/90 border border-white/20 rounded text-xs text-slate-100 flex items-center justify-between gap-4 max-w-2xl">
                    <span>{effectiveWhyAzFeatures[activeAzFeatureIdx].detail}</span>
                    <button
                      type="button"
                      onClick={() => setActiveAzFeatureIdx(null)}
                      className="text-white/70 hover:text-white cursor-pointer"
                    >
                      <i className="fa-solid fa-xmark"></i>
                    </button>
                  </div>
                )}
              </div>
            </section>
            {/* END: WhyAzerbaijan */}
          </>
        )}

        {activeView === 'products' && (
          <CatalogView
            locale={locale}
            initialCategory={selectedCategoryFilter}
            shortlistedIds={shortlistedIds}
            onToggleShortlist={handleToggleShortlist}
            onRequestProduct={handleOpenProductRFQ}
            onInspectProduct={(p) => setInspectedProduct(p)}
            onOpenMultiRFQ={handleOpenGeneralRFQ}
          />
        )}

        {activeView === 'favorites' && (
          <FavoritesView
            locale={locale}
            shortlistedIds={shortlistedIds}
            onToggleShortlist={handleToggleShortlist}
            onRequestProduct={handleOpenProductRFQ}
            onInspectProduct={(p) => setInspectedProduct(p)}
            onOpenMultiRFQ={handleOpenGeneralRFQ}
            onNavigate={(v) => setActiveView(v)}
            onClearAll={() => {
              setShortlistedIds([]);
              localStorage.removeItem('azexbuy_shortlist');
            }}
          />
        )}

        {activeView === 'articles' && (
<InsightsView locale={locale} onNavigateHome={() => setActiveView('home')} />
          
        )}

        {activeView === 'dossiers' && (
          <DossiersView
            rfqList={rfqSubmissions}
            producerList={producerApps}
            shortlistedIds={shortlistedIds}
            locale={locale}
            onInspectRFQ={(rfq) => {
              setActivePrintProducer(null);
              setActivePrintRFQ(rfq);
            }}
            onInspectProducer={(app) => {
              setActivePrintRFQ(null);
              setActivePrintProducer(app);
            }}
            onOpenRFQ={handleOpenGeneralRFQ}
            onOpenProducerModal={() => setProducerModalOpen(true)}
            onRemoveShortlist={handleToggleShortlist}
            onUpdateRFQStatus={handleUpdateRFQStatus}
            onUpdateProducerStatus={handleUpdateProducerStatus}
            onDeleteRFQ={handleDeleteRFQ}
            onDeleteProducer={handleDeleteProducer}
          />
        )}

        {activeView === 'about' && (
          <AboutView
            locale={locale}
            onOpenRFQ={handleOpenGeneralRFQ}
            onOpenProducer={() => setProducerModalOpen(true)}
            onNavigate={(v) => setActiveView(v)}
          />
        )}

        {activeView === 'insights' && (
<InsightsView locale={locale} onNavigateHome={() => setActiveView('home')} />
          
        )}

        {['buyers', 'producers', 'services', 'how-it-works', 'contact'].includes(
          activeView
        ) && (
          <SubpagePortalView
            activeView={activeView}
            locale={locale}
            onOpenRFQ={handleOpenGeneralRFQ}
            onOpenProducer={() => setProducerModalOpen(true)}
            onOpenServiceApp={(serviceId) => { setServiceAppPreselected(serviceId); setServiceAppModalOpen(true); }}
            onNavigate={(v) => setActiveView(v)}
          />
        )}
        </PageTransition>
      </main>

      {/* Institutional Footer */}
      <footer className="bg-[#00243E] text-slate-300 border-t border-slate-800 py-10 no-print">
        <div className="custom-container">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 pb-8 border-b border-slate-800/80 text-xs">
            {/* Brand & Mandate */}
            <div className="space-y-3">
              <div className="flex items-center">
                <picture>
                  <source type="image/webp" srcSet="/logo-white.webp" />
                  <img
                    src="/logo-white-navbar.png"
                    alt="AZEXBUY"
                    width={124}
                    height={32}
                    loading="lazy"
                    decoding="async"
                    className="h-8 w-auto object-contain"
                  />
                </picture>
              </div>
              <p className="text-slate-400 leading-relaxed">{t.footer.description}</p>
              <div className="text-[11px] text-slate-400 pt-1">
                <span>{(t.footer as any).consortiumBadge || 'Sovereign Trade & Sourcing Infrastructure Consortium'}</span>
              </div>
            </div>

            {/* Platform Navigation */}
            <div>
              <h4 className="text-white font-bold uppercase tracking-wider text-[11px] mb-3">
                {t.footer.quickLinks}
              </h4>
              <ul className="space-y-2 text-slate-400">
                {(footerLinksCustom && footerLinksCustom.length > 0
                  ? footerLinksCustom
                  : [
                      { label: `${t.nav.forBuyers} — RFQ Sourcing Desk`, target: 'buyers' },
                      { label: `${t.nav.forProducers} — Export Onboarding`, target: 'producers' },
                      { label: `${t.nav.products} — National HS-6 Catalog`, target: 'products' },
                      { label: `${t.nav.services} — Outsourced Export Dept.`, target: 'services' },
                      { label: 'Articles — Trade Intelligence & Reports', target: 'insights' },
                    ]
                ).map((link, idx) => {
                  const text = typeof link.label === 'string'
                    ? link.label
                    : (getLocalizedText(link.label, locale) || link.label?.AZ || link.label?.EN || '');
                  const target = (link.target || '').trim();
                  const isExternal = /^https?:\/\//i.test(target) || target.startsWith('mailto:') || target.startsWith('tel:');
                  const internalViews: ViewMode[] = ['home', 'buyers', 'producers', 'products', 'services', 'how-it-works', 'insights', 'about', 'contact'];
                  const isInternalView = internalViews.includes(target as ViewMode);
                  return (
                    <li key={idx}>
                      {isExternal ? (
                        <a
                          href={target}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="hover:text-white transition-colors"
                        >
                          {text}
                        </a>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            if (isInternalView) {
                              setActiveView(target as ViewMode);
                            } else if (target.startsWith('/')) {
                              window.location.href = target;
                            }
                          }}
                          className="hover:text-white cursor-pointer text-left"
                        >
                          {text}
                        </button>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>

            {/* Headquarters & Contacts */}
            <div className="space-y-2.5">
              <h4 className="text-white font-bold uppercase tracking-wider text-[11px] mb-3">
                {t.footer.hqTitle}
              </h4>
              <p className="text-slate-400 leading-relaxed mb-2">{t.footer.hqAddress}</p>
              <div className="space-y-1.5 pt-1 text-slate-300">
                <p className="font-semibold tabular-nums flex items-center gap-2">
                  <span className="text-slate-400 font-normal">Tel:</span>
                  <a
                    href={`tel:${(contact.phone || '+994 10 509 19 59').replace(/\s+/g, '')}`}
                    className="hover:text-white hover:underline transition-colors"
                  >
                    {contact.phone || '+994 10 509 19 59'}
                  </a>
                </p>
                <p className="font-semibold flex items-center gap-2">
                  <span className="text-slate-400 font-normal">Email:</span>
                  <a
                    href={`mailto:${contact.email || 'info@azexbuy.com'}`}
                    className="hover:text-white hover:underline transition-colors"
                  >
                    {contact.email || 'info@azexbuy.com'}
                  </a>
                </p>
                {(contact.emailAlt || 'support@azexbuy.com') && (
                  <p className="font-semibold flex items-center gap-2">
                    <span className="text-slate-400 font-normal">Dəstək:</span>
                    <a
                      href={`mailto:${contact.emailAlt || 'support@azexbuy.com'}`}
                      className="hover:text-white hover:underline transition-colors"
                    >
                      {contact.emailAlt || 'support@azexbuy.com'}
                    </a>
                  </p>
                )}
              </div>
            </div>
          </div>

          <div className="pt-6 flex flex-col md:flex-row items-center justify-between gap-4 text-[11px] text-slate-500">
            <span>{t.footer.rights}</span>

            <div className="flex flex-col sm:flex-row items-center gap-4 sm:gap-6">
              <div className="flex items-center gap-4">
                <button
                  type="button"
                  onClick={() => setActiveView('insights')}
                  className="hover:text-slate-300 cursor-pointer transition-colors"
                >
                  {(t.footer as any).corridorLink || 'Middle Corridor Transit Data'}
                </button>
                <span>·</span>
                <button
                  type="button"
                  onClick={() => setActiveView('contact')}
                  className="hover:text-slate-300 cursor-pointer transition-colors"
                >
                  {t.footer.contactUs}
                </button>
              </div>

              {/* Social Media Icons (Bottom-Right) */}
              {socialList.length > 0 && (
                <div className="flex items-center gap-2 sm:pl-4 sm:border-l sm:border-slate-800">
                  {socialList.map((item) => (
                    <a
                      key={item.key}
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={item.label}
                      title={item.label}
                      className={`w-7 h-7 rounded-full bg-slate-800/90 text-slate-300 hover:text-white flex items-center justify-center transition-all duration-200 border border-slate-700/60 hover:border-transparent hover:scale-110 shadow-xs cursor-pointer ${item.hoverBg}`}
                    >
                      {item.icon}
                    </a>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </footer>

      {/* Interactive Modals */}
      <RFQBuilderModal
        isOpen={rfqModalOpen}
        onClose={() => setRfqModalOpen(false)}
        locale={locale}
        initialProduct={rfqInitialProduct}
        shortlistedIds={shortlistedIds}
        sourceView={activeView}
        onSubmitRFQ={handleSubmitRFQ}
      />

      <ProducerOnboardingModal
        isOpen={producerModalOpen}
        onClose={() => setProducerModalOpen(false)}
        locale={locale}
        onSubmitProducer={handleSubmitProducer}
      />

      <ProductSpecModal
        product={inspectedProduct}
        locale={locale}
        onClose={() => setInspectedProduct(null)}
        onRequestProduct={handleOpenProductRFQ}
      />

      <GlobalSearchModal
        isOpen={searchModalOpen}
        onClose={() => setSearchModalOpen(false)}
        locale={locale}
        onSelectProduct={(p) => setInspectedProduct(p)}
        onRequestProduct={handleOpenProductRFQ}
      />

      <PrintableDossierModal
        rfq={activePrintRFQ}
        producerApp={activePrintProducer}
        locale={locale}
        onClose={() => {
          setActivePrintRFQ(null);
          setActivePrintProducer(null);
        }}
      />

      {/* Service Application Modal */}
      {serviceAppModalOpen && (
        <ServiceApplicationModal
          locale={locale}
          services={allServicesForModal}
          preselectedServiceId={serviceAppPreselected}
          onClose={() => { setServiceAppModalOpen(false); setServiceAppPreselected(undefined); }}
          onSubmit={() => { setServiceAppModalOpen(false); setServiceAppPreselected(undefined); showToast(locale === 'AZ' ? 'Müraciətiniz göndərildi!' : locale === 'TR' ? 'Başvurunuz gönderildi!' : locale === 'RU' ? 'Заявка отправлена!' : 'Application submitted!'); }}
        />
      )}

      {/* AI Sovereign Trade & Sourcing Consultant Modal */}
      <AIDeskModal
        isOpen={aiDeskOpen}
        onClose={() => setAiDeskOpen(false)}
        locale={locale}
        onOpenRFQ={handleOpenGeneralRFQ}
        onOpenProducer={() => setProducerModalOpen(true)}
      />

      {/* Floating Trade Desk Trigger Button */}
      {!aiDeskOpen && (
        <button
          type="button"
          onClick={() => setAiDeskOpen(true)}
          className="fixed bottom-12 sm:bottom-14 right-5 sm:right-7 z-40 bg-white hover:bg-slate-50 text-slate-800 px-4 py-2.5 rounded-full shadow-2xl flex items-center gap-2.5 text-xs font-bold border border-slate-200 cursor-pointer transition-all hover:scale-105 active:scale-95 no-print"
          title="AZEXBUY Trade Desk Chat"
        >
          <div className="relative flex items-center justify-center">
            <img
              src="https://fonts.gstatic.com/s/e/notoemoji/latest/1f916/512.webp"
              alt="AI Assistant"
              width={28}
              height={28}
              loading="lazy"
              decoding="async"
              className="w-7 h-7 object-contain drop-shadow-sm"
            />
            <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-500 border-2 border-white animate-pulse"></span>
          </div>
          <span className="text-brandNavy font-extrabold text-[12px] tracking-tight">Trade Desk</span>
        </button>
      )}

      {/* Instant Action Feedback Toast */}
      {toastMessage && (
        <div className="fixed bottom-26 sm:bottom-28 right-5 sm:right-7 z-50 bg-slate-900/95 text-white text-xs font-semibold px-4 py-3 rounded-lg shadow-xl border border-slate-700 flex items-center gap-2.5 animate-in fade-in slide-in-from-bottom-3 duration-200 no-print">
          <i className="fa-solid fa-circle-check text-emerald-400"></i>
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
}
