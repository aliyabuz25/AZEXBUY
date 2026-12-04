import React, { createContext, useContext, useState, useEffect } from 'react';
import {
  UI_STRINGS as UI_STRINGS_DEFAULT,
  PRODUCTS_CATALOG as PRODUCTS_DEFAULT,
  SERVICES_PILLARS as SERVICES_DEFAULT,
  BUYER_STEPS as BUYER_STEPS_DEFAULT,
  PRODUCER_STEPS as PRODUCER_STEPS_DEFAULT,
  HERO_IMAGE as HERO_IMAGE_DEFAULT,
  BUYER_CARD_IMAGE as BUYER_CARD_DEFAULT,
  PRODUCER_CARD_IMAGE as PRODUCER_CARD_DEFAULT,
  BUYER_HERO_IMAGE as BUYER_HERO_DEFAULT,
  PRODUCER_HERO_IMAGE as PRODUCER_HERO_DEFAULT,
  WHY_AZERBAIJAN_IMAGE as WHY_AZ_DEFAULT,
  HOW_IT_WORKS_BUYERS_IMAGE as HOW_BUYERS_DEFAULT,
  HOW_IT_WORKS_SELLERS_IMAGE as HOW_SELLERS_DEFAULT,
  SERVICES_HERO_IMAGE as SERVICES_HERO_DEFAULT,
  PRODUCTS_HERO_IMAGE as PRODUCTS_HERO_DEFAULT,
  HOW_IT_WORKS_HERO_IMAGE as HOW_IT_WORKS_HERO_DEFAULT,
  ABOUT_PAGE_DEFAULT,
  DEFAULT_TEAM_MEMBERS,
  DEFAULT_BUYERS_PAGE,
  DEFAULT_PRODUCERS_PAGE,
  DEFAULT_HOW_IT_WORKS_PAGE,
} from '../data/translations';
import { CmsService, AboutPageContent, TeamMember, PortalPageContent, HowItWorksPageContent } from '../types';
import { DEFAULT_MODALS_CONFIG, AllModalsConfig } from '../data/defaultModals';

// Same origin — both frontend and API run on the same port
const OCTO_API_BASE = '';
const LOC_CACHE_KEY = 'azexbuy_loc_override';
const CONTENT_CACHE_KEY = 'azexbuy_content_override';
const CACHE_VERSION = 'v11';
const CACHE_VERSION_KEY = 'azexbuy_cache_ver';

// Clear stale cache on version mismatch
try {
  if (localStorage.getItem(CACHE_VERSION_KEY) !== CACHE_VERSION) {
    localStorage.removeItem(LOC_CACHE_KEY);
    localStorage.removeItem(CONTENT_CACHE_KEY);
    localStorage.setItem(CACHE_VERSION_KEY, CACHE_VERSION);
  }
} catch {}

function applyFlatOverrides(base: any, flat: Record<string, string>): any {
  if (!flat || Object.keys(flat).length === 0) return base;
  const result = JSON.parse(JSON.stringify(base));
  for (const [path, value] of Object.entries(flat)) {
    const parts = path.replace(/\[(\d+)\]/g, '.$1').split('.').filter(Boolean);
    let cur = result;
    let valid = true;
    for (let i = 0; i < parts.length - 1; i++) {
      const p = parts[i];
      if (cur === null || cur === undefined) { valid = false; break; }
      // Auto-create missing intermediate objects/arrays
      if (cur[p] === undefined || cur[p] === null) {
        const nextKey = parts[i + 1];
        cur[p] = /^\d+$/.test(nextKey) ? [] : {};
      }
      cur = cur[p];
    }
    if (!valid || cur === null || cur === undefined) continue;
    const last = parts[parts.length - 1];
    if (last !== undefined) cur[last] = value;
  }
  return result;
}

function buildMergedStrings(overrides: Record<string, Record<string, string>>) {
  const locales = ['EN', 'AZ', 'TR', 'RU', 'AR', 'ES'];
  const merged: any = {};
  for (const locale of locales) {
    merged[locale] = applyFlatOverrides(
      (UI_STRINGS_DEFAULT as any)[locale],
      overrides[locale] || {}
    );
  }
  return merged;
}

export const DEFAULT_CATEGORY_IMAGES: Record<string, string> = {
  industrial: 'https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?auto=format&fit=crop&w=600&q=80',
  agro: 'https://images.unsplash.com/photo-1595855759920-86582396756a?auto=format&fit=crop&w=600&q=80',
  construction: 'https://images.unsplash.com/photo-1503387762-592deb58ef4e?auto=format&fit=crop&w=600&q=80',
  packaging: 'https://images.unsplash.com/photo-1530587191325-3db32d826c18?auto=format&fit=crop&w=600&q=80',
  chemicals: 'https://images.unsplash.com/photo-1603126857599-f6e157fa2fe6?auto=format&fit=crop&w=600&q=80',
  food: 'https://images.unsplash.com/photo-1506617420156-8e4536971650?auto=format&fit=crop&w=600&q=80',
  metals: 'https://images.unsplash.com/photo-1504917599217-d4dc5ebe6122?auto=format&fit=crop&w=600&q=80',
  textile: 'https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?auto=format&fit=crop&w=600&q=80',
};

export const DEFAULT_CATEGORY_COUNTS: Record<string, number> = {
  industrial: 158,
  agro: 85,
  construction: 66,
  packaging: 42,
  chemicals: 36,
  food: 3,
};

export interface SocialLinks {
  x?: string;
  twitter?: string;
  facebook?: string;
  instagram?: string;
  linkedin?: string;
  whatsapp?: string;
  x_active?: boolean;
  twitter_active?: boolean;
  facebook_active?: boolean;
  instagram_active?: boolean;
  linkedin_active?: boolean;
  whatsapp_active?: boolean;
  [key: string]: any;
}

export const DEFAULT_SOCIAL_LINKS: SocialLinks = {
  x: 'https://x.com/azexbuy',
  twitter: 'https://x.com/azexbuy',
  facebook: 'https://www.facebook.com/azexbuy',
  instagram: 'https://www.instagram.com/azexbuy',
  linkedin: 'https://www.linkedin.com/company/azexbuy',
  whatsapp: 'https://wa.me/994105091959',
  x_active: true,
  twitter_active: true,
  facebook_active: true,
  instagram_active: true,
  linkedin_active: true,
  whatsapp_active: true,
};

type LocalizationContextType = {
  strings: typeof UI_STRINGS_DEFAULT;
  heroImage: string;
  buyerCardImage: string;
  producerCardImage: string;
  buyerHeroImage: string;
  producerHeroImage: string;
  whyAzImage: string;
  howItWorksBuyersImage: string;
  howItWorksSellersImage: string;
  servicesHeroImage: string;
  productsHeroImage: string;
  howItWorksHeroImage: string;
  categoryImages: Record<string, string>;
  categoryCounts?: Record<string, number>;
  products: typeof PRODUCTS_DEFAULT;
  services: typeof SERVICES_DEFAULT;
  buyerSteps: typeof BUYER_STEPS_DEFAULT;
  producerSteps: typeof PRODUCER_STEPS_DEFAULT;
  whyAzexbuyCustom?: any;
  whyAzerbaijanCustom?: any;
  footerLinksCustom?: Array<{ label: Record<string, string> | string; target: string }> | null;
  exportCorridors?: {
    badge?: Record<string, string>;
    title?: Record<string, string>;
    subtitle?: Record<string, string>;
    cities?: Record<string, Record<string, string>>;
  } | null;
  cmsServices: CmsService[];
  about: AboutPageContent;
  buyersPage: PortalPageContent;
  producersPage: PortalPageContent;
  howItWorksPage: HowItWorksPageContent;
  team: TeamMember[];
  social: SocialLinks;
  contact: {
    phone: string;
    phoneAlt: string;
    email: string;
    emailAlt: string;
    hours: string;
  };
  modalsConfig: AllModalsConfig;
  refresh: () => void;
};

const LocalizationContext = createContext<LocalizationContextType>({
  strings: UI_STRINGS_DEFAULT,
  heroImage: HERO_IMAGE_DEFAULT,
  buyerCardImage: BUYER_CARD_DEFAULT,
  producerCardImage: PRODUCER_CARD_DEFAULT,
  buyerHeroImage: BUYER_HERO_DEFAULT,
  producerHeroImage: PRODUCER_HERO_DEFAULT,
  whyAzImage: WHY_AZ_DEFAULT,
  howItWorksBuyersImage: HOW_BUYERS_DEFAULT,
  howItWorksSellersImage: HOW_SELLERS_DEFAULT,
  servicesHeroImage: SERVICES_HERO_DEFAULT,
  productsHeroImage: PRODUCTS_HERO_DEFAULT,
  howItWorksHeroImage: HOW_IT_WORKS_HERO_DEFAULT,
  categoryImages: DEFAULT_CATEGORY_IMAGES,
  categoryCounts: DEFAULT_CATEGORY_COUNTS,
  products: PRODUCTS_DEFAULT,
  services: SERVICES_DEFAULT,
  buyerSteps: BUYER_STEPS_DEFAULT,
  producerSteps: PRODUCER_STEPS_DEFAULT,
  cmsServices: [],
  about: ABOUT_PAGE_DEFAULT,
  buyersPage: DEFAULT_BUYERS_PAGE,
  producersPage: DEFAULT_PRODUCERS_PAGE,
  howItWorksPage: DEFAULT_HOW_IT_WORKS_PAGE,
  team: DEFAULT_TEAM_MEMBERS,
  social: DEFAULT_SOCIAL_LINKS,
  contact: {
    phone: '+994 10 509 19 59',
    phoneAlt: '+994 (50) 290 45 00',
    email: 'info@azexbuy.com',
    emailAlt: 'support@azexbuy.com',
    hours: '09:00 – 18:00 (AZT / UTC+4)',
  },
  modalsConfig: DEFAULT_MODALS_CONFIG,
  refresh: () => {},
});

export const CANONICAL_CATEGORY_LABELS: Record<string, Record<string, string>> = {
  industrial: {
    AZ: 'Sənaye və Tekstil',
    EN: 'Industrial & Textiles',
    TR: 'Endüstri ve Tekstil',
    RU: 'Промышленность и текстиль',
    AR: 'الصناعة والمنسوجات',
    ES: 'Industrial y Textiles',
  },
  agro: {
    AZ: 'Kənd Təsərrüfatı və Təzə Məhsullar',
    EN: 'Agriculture & Fresh Produce',
    TR: 'Tarım ve Taze Ürünler',
    RU: 'Сельское хозяйство и свежие продукты',
    AR: 'الزراعة والمنتجات الطازجة',
    ES: 'Agricultura y Productos Frescos',
  },
  construction: {
    AZ: 'Tikinti Materialları',
    EN: 'Construction Materials',
    TR: 'İnşaat Malzemeleri',
    RU: 'Строительные материалы',
    AR: 'مواد البناء',
    ES: 'Materiales de Construcción',
  },
  packaging: {
    AZ: 'Qablaşdırma və Kisələr',
    EN: 'Packaging & Bulk Bags',
    TR: 'Ambalaj ve Büyük Torbalar',
    RU: 'Упаковка и биг-бэги',
    AR: 'التعبئة والتغليف والأكياس',
    ES: 'Embalaje y Sacos a Granel',
  },
  chemicals: {
    AZ: 'Kimya və Ekstraktlar',
    EN: 'Chemicals & Extracts',
    TR: 'Kimyasallar ve Ekstraktlar',
    RU: 'Химия и экстракты',
    AR: 'المواد الكيميائية والمستخلصات',
    ES: 'Químicos y Extractos',
  },
  food: {
    AZ: 'Qida Məhsulları',
    EN: 'Food Products',
    TR: 'Gıda Ürünleri',
    RU: 'Продукты питания',
    AR: 'المنتجات الغذائية',
    ES: 'Productos Alimenticios',
  },
  metals: {
    AZ: 'Metallurgiya və Sənaye',
    EN: 'Metals & Steel',
    TR: 'Metalürji ve Çelik',
    RU: 'Металлургия и сталь',
    AR: 'المعادن والصلب',
    ES: 'Metales y Acero',
  },
  textile: {
    AZ: 'Tekstil və Xalça',
    EN: 'Textile & Carpets',
    TR: 'Tekstil ve Kilim',
    RU: 'Текстиль и ковры',
    AR: 'المنسوجات والسجاد',
    ES: 'Textil y Alfombras',
  },
};

function normalizeProductItem(p: any): any {
  if (!p) return null;
  const toLoc = (val: any, fallback = ''): any => {
    if (!val && !fallback) return { AZ: '', EN: '', TR: '', RU: '', AR: '', ES: '' };
    if (typeof val === 'string' && (val.trim().startsWith('{') || val.trim().startsWith('['))) {
      try { val = JSON.parse(val); } catch {}
    }
    if (val && typeof val === 'object' && !Array.isArray(val)) {
      const base = val.EN || val.AZ || val.TR || val.RU || Object.values(val)[0] || fallback;
      return {
        AZ: val.AZ || base,
        EN: val.EN || base,
        TR: val.TR || base,
        RU: val.RU || base,
        AR: val.AR || base,
        ES: val.ES || base,
      };
    }
    const str = String(val || fallback || '');
    return { AZ: str, EN: str, TR: str, RU: str, AR: str, ES: str };
  };

  const rawImages = Array.isArray(p.images) ? p.images.filter((img: any) => img && typeof img === 'string' && !img.includes('1542838132-92c53300491e')) : [];
  const rawImg = (p.image && typeof p.image === 'string' && !p.image.includes('1542838132-92c53300491e')) ? p.image : '';
  const imgUrl = rawImg || (rawImages.length > 0 ? rawImages[0] : '');

  const catSlug = String(
    p.categorySlug || p.categoryId || p.categoryKey || p.categoryName || (typeof p.categoryLabel === 'string' ? p.categoryLabel : p.categoryLabel?.EN || '')
  ).toLowerCase();

  let categoryKey = 'agro';
  if (catSlug.includes('food') || catSlug.includes('qida')) {
    categoryKey = 'food';
  } else if (catSlug.includes('agri') || catSlug.includes('agro') || catSlug.includes('kənd') || catSlug.includes('kend') || catSlug.includes('tarim')) {
    categoryKey = 'agro';
  } else if (catSlug.includes('stone') || catSlug.includes('construct') || catSlug.includes('marm') || catSlug.includes('tikinti') || catSlug.includes('inşaat') || catSlug.includes('insaat')) {
    categoryKey = 'construction';
  } else if (catSlug.includes('pack') || catSlug.includes('bag') || catSlug.includes('qablaş') || catSlug.includes('qablas') || catSlug.includes('kise') || catSlug.includes('kisə') || catSlug.includes('torba') || catSlug.includes('ambalaj')) {
    categoryKey = 'packaging';
  } else if (catSlug.includes('chem') || catSlug.includes('urea') || catSlug.includes('fertil') || catSlug.includes('kimya')) {
    categoryKey = 'chemicals';
  } else if (catSlug.includes('text') || catSlug.includes('carpet') || catSlug.includes('xalça') || catSlug.includes('xalca') || catSlug.includes('ipek') || catSlug.includes('ipək') || catSlug.includes('pambıq')) {
    categoryKey = 'industrial';
  } else if (catSlug.includes('metal') || catSlug.includes('steel') || catSlug.includes('pipe') || catSlug.includes('polad')) {
    categoryKey = 'industrial';
  } else if (catSlug.includes('industr') || catSlug.includes('sənaye') || catSlug.includes('senaye') || catSlug.includes('endüstri')) {
    categoryKey = 'industrial';
  } else if (['agro', 'food', 'industrial', 'construction', 'packaging', 'chemicals', 'metals', 'textile'].includes(p.categoryKey)) {
    categoryKey = p.categoryKey;
  }

  const rawName = p.name;
  const nameLoc = toLoc(rawName, p.slug || 'Commodity');
  const shortDescLoc = toLoc(p.shortDesc || p.shortDescription || p.description, typeof rawName === 'string' ? rawName : nameLoc.EN);
  const originLoc = toLoc(p.originRegion, 'Azerbaijan');
  const packagingLoc = toLoc(p.packaging || p.packagingInfo, 'Export standard multi-layer packaging');
  
  const canonicalLabel = CANONICAL_CATEGORY_LABELS[categoryKey] || CANONICAL_CATEGORY_LABELS.agro;
  let catLabelLoc: any;
  const isDummyEnglish =
    p.categoryLabel &&
    typeof p.categoryLabel === 'object' &&
    p.categoryLabel.AZ &&
    p.categoryLabel.EN &&
    p.categoryLabel.AZ === p.categoryLabel.EN;

  if (p.categoryLabel && typeof p.categoryLabel === 'object' && !isDummyEnglish && p.categoryLabel.AZ !== 'Industrial & Textiles') {
    catLabelLoc = {
      AZ: p.categoryLabel.AZ || canonicalLabel.AZ,
      EN: p.categoryLabel.EN || canonicalLabel.EN,
      TR: p.categoryLabel.TR || canonicalLabel.TR,
      RU: p.categoryLabel.RU || canonicalLabel.RU,
      AR: p.categoryLabel.AR || canonicalLabel.AR,
      ES: p.categoryLabel.ES || canonicalLabel.ES,
    };
  } else {
    catLabelLoc = canonicalLabel;
  }

  const certs = Array.isArray(p.certifications) && p.certifications.length > 0
    ? p.certifications
    : (Array.isArray(p.certificates) && p.certificates.length > 0 ? p.certificates : ['ISO 22000', 'AQTA Phytosanitary', 'EUR.1 / CT-1']);

  const incoterms = Array.isArray(p.incoterms) && p.incoterms.length > 0
    ? p.incoterms
    : ['FCA', 'FOB', 'CIF', 'DAP'];

  const specs = p.technicalSpecs || {};
  const gradeSpecsStr = typeof specs === 'object' && Object.keys(specs).length > 0
    ? Object.entries(specs).map(([k, v]) => `${k}: ${v}`).join(' | ')
    : 'EU / International Export Grade A';
  const gradeSpecsLoc = toLoc(p.gradeSpecs || gradeSpecsStr);

  return {
    id: String(p.id || p.slug || Math.random().toString(36).slice(2, 8)),
    slug: p.slug || '',
    featured: !!p.featured || !!p.isFeatured || !!p.is_featured,
    isFeatured: !!p.featured || !!p.isFeatured || !!p.is_featured,
    hsCode: String(p.hsCode || p.hs_code || ''),
    categoryKey,
    categoryId: p.categoryId,
    categorySlug: p.categorySlug,
    name: nameLoc,
    categoryLabel: catLabelLoc,
    shortDesc: shortDescLoc,
    originRegion: originLoc,
    image: imgUrl,
    images: rawImages.length > 0 ? rawImages : (imgUrl ? [imgUrl] : []),
    minOrderQty: p.minOrderQty || p.moq || '1x 20ft FCL',
    moq: p.minOrderQty || p.moq || '1x 20ft FCL',
    annualCapacity: p.annualCapacity || (specs as any)?.['Annual Capacity'] || (specs as any)?.['Yearly Capacity'] || '10,000 MT',
    verifiedSuppliersCount: Number(p.verifiedSuppliersCount) || (Number(p.sortOrder) > 0 ? Number(p.sortOrder) * 4 + 8 : 16),
    incoterms,
    certifications: certs,
    certificates: certs,
    leadTimeDays: p.leadTimeDays || '7–14 Days',
    packaging: packagingLoc,
    gradeSpecs: gradeSpecsLoc,
  };
}

export function mergeServicePillarsWithDefaults(services: any[]): typeof SERVICES_DEFAULT {
  if (!Array.isArray(services) || services.length === 0) {
    return SERVICES_DEFAULT;
  }
  const matchedSavedIds = new Set<string>();
  const merged = SERVICES_DEFAULT.map((defPillar, idx) => {
    const saved = services.find((s) => {
      if (!s) return false;
      if (s.id === defPillar.id) return true;
      if (defPillar.id === 'service-p7m7' && (s.id === 'service-p7m7' || s.id === 'digital-presence')) return true;
      if (defPillar.id === 'service-81sv' && (s.id === 'service-81sv' || s.id === 'readiness-adaptation')) return true;
      if (s.title?.AZ && defPillar.title?.AZ && s.title.AZ.trim().toLowerCase() === defPillar.title.AZ.trim().toLowerCase()) return true;
      return false;
    }) || services[idx];

    if (saved?.id) matchedSavedIds.add(saved.id);
    if (!saved) return defPillar;

    const mergeLoc = (savedObj: any, defObj: any) => {
      const result: any = { ...(defObj || {}) };
      if (savedObj && typeof savedObj === 'object') {
        for (const loc of ['EN', 'AZ', 'TR', 'RU', 'AR', 'ES']) {
          if (savedObj[loc] !== undefined && savedObj[loc] !== null && String(savedObj[loc]).trim().length > 0) {
            result[loc] = savedObj[loc];
          }
        }
      }
      return result;
    };

    const items = (defPillar.items || []).map((defItem: any, itemIdx: number) => {
      const savedItem = saved.items?.[itemIdx];
      if (!savedItem) return defItem;
      if (typeof savedItem === 'string') {
        return { ...defItem, AZ: savedItem };
      }
      const mergedItem = mergeLoc(savedItem, defItem);
      const defDesc = defItem.desc || defItem.description || {};
      const savedDesc = savedItem.desc || savedItem.description || {};
      const mergedDesc = mergeLoc(savedDesc, defDesc);
      mergedItem.desc = mergedDesc;
      mergedItem.description = mergedDesc;
      return mergedItem;
    });

    if (Array.isArray(saved.items) && saved.items.length > (defPillar.items || []).length) {
      for (let i = (defPillar.items || []).length; i < saved.items.length; i++) {
        items.push(saved.items[i]);
      }
    }

    return {
      ...defPillar,
      ...saved,
      id: saved.id || defPillar.id,
      iconClass: saved.iconClass || defPillar.iconClass,
      colorClass: saved.colorClass || defPillar.colorClass,
      linkColorClass: saved.linkColorClass || defPillar.linkColorClass,
      turnaround: saved.turnaround || defPillar.turnaround,
      title: mergeLoc(saved.title, defPillar.title),
      subtitle: mergeLoc(saved.subtitle, defPillar.subtitle),
      items,
      deliverables: saved.deliverables || defPillar.deliverables,
    };
  });

  const knownIds = new Set([...SERVICES_DEFAULT.map((p) => p.id), ...matchedSavedIds]);
  const extraPillars = services.filter((s) => s?.id && !knownIds.has(s.id));
  return [...merged, ...extraPillars];
}

export function mergePortalPage(saved: any, fallback: PortalPageContent): PortalPageContent {
  if (!saved || typeof saved !== 'object') return fallback;
  return {
    hero: { ...fallback.hero, ...(saved.hero || {}) },
    stepsTitle: saved.stepsTitle || saved.stepsSection?.title || fallback.stepsTitle,
    clientLabel: saved.clientLabel || saved.stepsSection?.clientLabel || fallback.clientLabel,
    azexbuyLabel: saved.azexbuyLabel || saved.stepsSection?.azexbuyLabel || fallback.azexbuyLabel,
    resultLabel: saved.resultLabel || saved.stepsSection?.resultLabel || fallback.resultLabel,
    nextLabel: saved.nextLabel || saved.stepsSection?.nextLabel || fallback.nextLabel,
    steps: Array.isArray(saved.steps) && saved.steps.length > 0
      ? saved.steps
      : (Array.isArray(saved.stepsSection?.steps) && saved.stepsSection.steps.length > 0 ? saved.stepsSection.steps : fallback.steps),
    guideBadge: saved.guideBadge || saved.guideSection?.badge || fallback.guideBadge,
    guideTitle: saved.guideTitle || saved.guideSection?.title || fallback.guideTitle,
    guideDesc: saved.guideDesc || saved.guideSection?.desc || fallback.guideDesc,
    guideCards: Array.isArray(saved.guideCards) && saved.guideCards.length > 0
      ? saved.guideCards
      : (Array.isArray(saved.guideSection?.cards) && saved.guideSection.cards.length > 0 ? saved.guideSection.cards : fallback.guideCards),
    bottomCta: { ...fallback.bottomCta, ...(saved.bottomCta || {}) },
  };
}

export function mergeHowItWorksPage(saved: any, fallback: HowItWorksPageContent): HowItWorksPageContent {
  if (!saved || typeof saved !== 'object') return fallback;
  return {
    hero: { ...fallback.hero, ...(saved.hero || {}) },
    section: { ...fallback.section, ...(saved.section || {}) },
    labels: { ...fallback.labels, ...(saved.labels || {}) },
    buyersColumn: { ...fallback.buyersColumn, ...(saved.buyersColumn || {}) },
    sellersColumn: { ...fallback.sellersColumn, ...(saved.sellersColumn || {}) },
    allowEmptySteps: Boolean(saved.allowEmptySteps),
  };
}

function applyContentOverrides(content: any) {
  const images = content?.images || {};
  const about = content?.about ? { ...ABOUT_PAGE_DEFAULT, ...content.about } : { ...ABOUT_PAGE_DEFAULT };
  const buyersPage = mergePortalPage(content?.buyers_page, DEFAULT_BUYERS_PAGE);
  const producersPage = mergePortalPage(content?.producers_page, DEFAULT_PRODUCERS_PAGE);
  const howItWorksPage = mergeHowItWorksPage(content?.how_it_works_page, DEFAULT_HOW_IT_WORKS_PAGE);
  if (images['BUYER_HERO_IMAGE'] && buyersPage.hero) buyersPage.hero.image = images['BUYER_HERO_IMAGE'];
  if (images['PRODUCER_HERO_IMAGE'] && producersPage.hero) producersPage.hero.image = images['PRODUCER_HERO_IMAGE'];
  if (images['HOW_IT_WORKS_HERO_IMAGE'] && howItWorksPage.hero) howItWorksPage.hero.image = images['HOW_IT_WORKS_HERO_IMAGE'];
  if (images['HOW_IT_WORKS_BUYERS_IMAGE'] && howItWorksPage.buyersColumn) howItWorksPage.buyersColumn.image = images['HOW_IT_WORKS_BUYERS_IMAGE'];
  if (images['HOW_IT_WORKS_SELLERS_IMAGE'] && howItWorksPage.sellersColumn) howItWorksPage.sellersColumn.image = images['HOW_IT_WORKS_SELLERS_IMAGE'];
  
  // Link customizable image keys to about sections
  if (images['ABOUT_WHO_WE_ARE_IMAGE'] && about.whoWeAre) about.whoWeAre.image = images['ABOUT_WHO_WE_ARE_IMAGE'];
  if (images['ABOUT_MISSION_IMAGE'] && about.missionVision) about.missionVision.missionImage = images['ABOUT_MISSION_IMAGE'];
  if (images['ABOUT_VISION_IMAGE'] && about.missionVision) about.missionVision.visionImage = images['ABOUT_VISION_IMAGE'];
  if (about.sectors?.items) {
    if (images['ABOUT_SECTOR_0_IMAGE'] && about.sectors.items[0]) about.sectors.items[0].image = images['ABOUT_SECTOR_0_IMAGE'];
    if (images['ABOUT_SECTOR_1_IMAGE'] && about.sectors.items[1]) about.sectors.items[1].image = images['ABOUT_SECTOR_1_IMAGE'];
    if (images['ABOUT_SECTOR_2_IMAGE'] && about.sectors.items[2]) about.sectors.items[2].image = images['ABOUT_SECTOR_2_IMAGE'];
    if (images['ABOUT_SECTOR_3_IMAGE'] && about.sectors.items[3]) about.sectors.items[3].image = images['ABOUT_SECTOR_3_IMAGE'];
    if (images['ABOUT_SECTOR_4_IMAGE'] && about.sectors.items[4]) about.sectors.items[4].image = images['ABOUT_SECTOR_4_IMAGE'];
    if (images['ABOUT_SECTOR_5_IMAGE'] && about.sectors.items[5]) about.sectors.items[5].image = images['ABOUT_SECTOR_5_IMAGE'];
    if (images['ABOUT_SECTOR_6_IMAGE'] && about.sectors.items[6]) about.sectors.items[6].image = images['ABOUT_SECTOR_6_IMAGE'];
    if (images['ABOUT_SECTOR_7_IMAGE'] && about.sectors.items[7]) about.sectors.items[7].image = images['ABOUT_SECTOR_7_IMAGE'];
  }

  const rawProducts = content?.products?.length ? content.products : PRODUCTS_DEFAULT;
  const products = rawProducts.map(normalizeProductItem).filter(Boolean);

  return {
    heroImage: images['HERO_IMAGE'] || HERO_IMAGE_DEFAULT,
    buyerCardImage: images['BUYER_CARD_IMAGE'] || BUYER_CARD_DEFAULT,
    producerCardImage: images['PRODUCER_CARD_IMAGE'] || PRODUCER_CARD_DEFAULT,
    buyerHeroImage: images['BUYER_HERO_IMAGE'] || BUYER_HERO_DEFAULT,
    producerHeroImage: images['PRODUCER_HERO_IMAGE'] || PRODUCER_HERO_DEFAULT,
    whyAzImage: images['WHY_AZERBAIJAN_IMAGE'] || WHY_AZ_DEFAULT,
    howItWorksBuyersImage: images['HOW_IT_WORKS_BUYERS_IMAGE'] || HOW_BUYERS_DEFAULT,
    howItWorksSellersImage: images['HOW_IT_WORKS_SELLERS_IMAGE'] || HOW_SELLERS_DEFAULT,
    servicesHeroImage: images['SERVICES_HERO_IMAGE'] || SERVICES_HERO_DEFAULT,
    productsHeroImage: images['PRODUCTS_HERO_IMAGE'] || PRODUCTS_HERO_DEFAULT,
    howItWorksHeroImage: images['HOW_IT_WORKS_HERO_IMAGE'] || HOW_IT_WORKS_HERO_DEFAULT,
    categoryImages: {
      ...DEFAULT_CATEGORY_IMAGES,
      ...(content?.categoryImages || {}),
    },
    categoryCounts: {
      ...DEFAULT_CATEGORY_COUNTS,
      ...(content?.categoryCounts || {}),
    },
    products: products.length ? products : PRODUCTS_DEFAULT,
    services: mergeServicePillarsWithDefaults(content?.services),
    buyerSteps: Array.isArray(content?.buyer_steps) && (content.buyer_steps.length > 0 || howItWorksPage.allowEmptySteps)
      ? content.buyer_steps
      : BUYER_STEPS_DEFAULT,
    producerSteps: Array.isArray(content?.producer_steps) && (content.producer_steps.length > 0 || howItWorksPage.allowEmptySteps)
      ? content.producer_steps
      : PRODUCER_STEPS_DEFAULT,
    whyAzexbuyCustom: content?.whyAzexbuy || null,
    whyAzerbaijanCustom: content?.whyAzerbaijan || null,
    footerLinksCustom: Array.isArray(content?.footerLinks) && content.footerLinks.length > 0 ? content.footerLinks : null,
    exportCorridors: content?.exportCorridors || null,
    about,
    buyersPage,
    producersPage,
    howItWorksPage,
    social: {
      ...DEFAULT_SOCIAL_LINKS,
      ...(content?.social || content?.socials || {}),
    },
    contact: {
      phone: content?.contact?.phone || '+994 10 509 19 59',
      phoneAlt: content?.contact?.phoneAlt || '+994 (50) 290 45 00',
      email: content?.contact?.email || 'info@azexbuy.com',
      emailAlt: content?.contact?.emailAlt || 'support@azexbuy.com',
      hours: content?.contact?.hours || '09:00 – 18:00 (AZT / UTC+4)',
    },
    modalsConfig: {
      rfqModal: { ...DEFAULT_MODALS_CONFIG.rfqModal, ...(content?.modalsConfig?.rfqModal || content?.modals?.rfqModal || {}) },
      producerModal: { ...DEFAULT_MODALS_CONFIG.producerModal, ...(content?.modalsConfig?.producerModal || content?.modals?.producerModal || {}) },
      serviceModal: { ...DEFAULT_MODALS_CONFIG.serviceModal, ...(content?.modalsConfig?.serviceModal || content?.modals?.serviceModal || {}) },
      aiDeskModal: { ...DEFAULT_MODALS_CONFIG.aiDeskModal, ...(content?.modalsConfig?.aiDeskModal || content?.modals?.aiDeskModal || {}) },
      productSpecModal: { ...DEFAULT_MODALS_CONFIG.productSpecModal, ...(content?.modalsConfig?.productSpecModal || content?.modals?.productSpecModal || {}) },
      searchModal: { ...DEFAULT_MODALS_CONFIG.searchModal, ...(content?.modalsConfig?.searchModal || content?.modals?.searchModal || {}) },
      dossierModal: { ...DEFAULT_MODALS_CONFIG.dossierModal, ...(content?.modalsConfig?.dossierModal || content?.modals?.dossierModal || {}) },
    },
  };
}

export const LocalizationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [strings, setStrings] = useState<typeof UI_STRINGS_DEFAULT>(() => {
    try {
      const cached = localStorage.getItem(LOC_CACHE_KEY);
      if (cached) {
        const parsed = JSON.parse(cached);
        if (parsed && typeof parsed === 'object') {
          return buildMergedStrings(parsed) as typeof UI_STRINGS_DEFAULT;
        }
        localStorage.removeItem(LOC_CACHE_KEY);
      }
    } catch { localStorage.removeItem(LOC_CACHE_KEY); }
    return UI_STRINGS_DEFAULT;
  });

  const [contentOverrides, setContentOverrides] = useState(() => {
    try {
      const cached = localStorage.getItem(CONTENT_CACHE_KEY);
      if (cached) {
        const parsed = JSON.parse(cached);
        if (parsed?.products?.some((p: any) => !p?.name)) {
          localStorage.removeItem(CONTENT_CACHE_KEY);
          return applyContentOverrides({});
        }
        return applyContentOverrides(parsed);
      }
    } catch { localStorage.removeItem(CONTENT_CACHE_KEY); }
    return applyContentOverrides({});
  });

  const [cmsServices, setCmsServices] = useState<CmsService[]>([]);
  const [team, setTeam] = useState<TeamMember[]>(DEFAULT_TEAM_MEMBERS);

  const fetchAndApply = async () => {
    try {
      const [locRes, contentRes, srvRes, teamRes, prodRes] = await Promise.all([
        fetch(`${OCTO_API_BASE}/api/azexbuy/localization`),
        fetch(`${OCTO_API_BASE}/api/azexbuy/content`),
        fetch(`${OCTO_API_BASE}/api/azexbuy/services`),
        fetch(`${OCTO_API_BASE}/api/azexbuy/team`),
        fetch(`${OCTO_API_BASE}/api/azexbuy/products?limit=1000`),
      ]);
      if (locRes.ok) {
        const overrides = await locRes.json();
        if (overrides && Object.keys(overrides).length > 0) {
          localStorage.setItem(LOC_CACHE_KEY, JSON.stringify(overrides));
          setStrings(buildMergedStrings(overrides) as typeof UI_STRINGS_DEFAULT);
        }
      }
      if (contentRes.ok) {
        const content = await contentRes.json();
        localStorage.setItem(CONTENT_CACHE_KEY, JSON.stringify(content || {}));
        setContentOverrides(applyContentOverrides(content || {}));
        if (Array.isArray(content?.cmsServices) && content.cmsServices.length > 0) {
          setCmsServices(content.cmsServices.filter((s: CmsService) => s.isActive));
        }
      }
      if (prodRes.ok) {
        try {
          const apiProds = await prodRes.json();
          if (Array.isArray(apiProds)) {
            const normalized = apiProds.map(normalizeProductItem).filter(Boolean);
            setContentOverrides((prev: any) => ({
              ...prev,
              products: normalized,
            }));
          }
        } catch {}
      }
      if (srvRes.ok) {
        try {
          const srvData: CmsService[] = await srvRes.json();
          if (Array.isArray(srvData) && srvData.length > 0) {
            setCmsServices(srvData.filter(s => s.isActive));
          }
        } catch {}
      }
      if (teamRes.ok) {
        try {
          const teamData = await teamRes.json();
          if (Array.isArray(teamData) && teamData.length > 0) {
            setTeam(teamData.filter((m: TeamMember) => m.isActive));
          }
        } catch {}
      }
    } catch {}
  };

  useEffect(() => {
    fetchAndApply();
    const interval = setInterval(fetchAndApply, 5000);
    return () => clearInterval(interval);
  }, []);

  return (
    <LocalizationContext.Provider value={{ strings, ...contentOverrides, cmsServices, team, refresh: fetchAndApply }}>
      {children}
    </LocalizationContext.Provider>
  );
};

export const useLocalization = () => useContext(LocalizationContext);
