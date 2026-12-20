import { z } from 'zod'

const optionalText = z.string().max(5000).optional().nullable()
const idSchema = z.string().trim().regex(/^[A-Za-z0-9][A-Za-z0-9-]*$/).max(64).optional()

export const productInput = z.object({
  id: idSchema,
  categoryId: z.string().trim().min(1).max(64),
  nameAr: z.string().trim().min(1).max(255),
  nameHe: z.string().trim().min(1).max(255),
  price: z.number().int().min(0).max(10000000),
  oldPrice: z.number().int().min(0).max(10000000).optional().nullable(),
  pricePrefixAr: optionalText,
  pricePrefixHe: optionalText,
  image: z.string().trim().min(1).max(1000),
  hover: z.string().trim().min(1).max(1000),
  gallery: z.array(z.string().trim().min(1).max(1000)).min(1).max(12),
  badgeAr: optionalText,
  badgeHe: optionalText,
  rating: z.number().min(0).max(5),
  reviews: z.number().int().min(0).max(1000000),
  descriptionAr: z.string().trim().min(1).max(5000),
  descriptionHe: z.string().trim().min(1).max(5000),
  colors: z.array(z.object({ name: z.string().trim().min(1).max(120), nameHe: z.string().trim().max(120).optional(), value: z.string().regex(/^#[0-9a-fA-F]{6}$/) })).min(1).max(20),
  hideColorOption: z.boolean().default(false),
  deliveryIncluded: z.boolean().default(true),
  sizes: z.array(z.string().trim().min(1).max(120)).min(1).max(20),
  sizesHe: z.array(z.string().trim().min(1).max(120)).min(1).max(20),
  sizeVariants: z.array(z.object({
    nameAr: z.string().trim().min(1).max(120),
    nameHe: z.string().trim().min(1).max(120),
    price: z.number().int().min(0).max(10000000),
  })).min(1).max(20),
  dimensionsAr: z.string().trim().max(5000),
  dimensionsHe: z.string().trim().max(5000),
  materialsAr: z.string().trim().max(5000),
  materialsHe: z.string().trim().max(5000),
  sku: z.string().trim().max(80).optional().nullable(),
  careAr: z.string().trim().max(5000),
  careHe: z.string().trim().max(5000),
  deliveryAr: z.string().trim().max(5000),
  deliveryHe: z.string().trim().max(5000),
  active: z.boolean(),
  outOfStock: z.boolean().default(false),
  featured: z.boolean(),
  sortOrder: z.number().int().min(0).max(100000),
})

export const categoryInput = z.object({
  id: idSchema,
  nameAr: z.string().trim().min(1).max(255),
  nameHe: z.string().trim().min(1).max(255),
  descriptionAr: z.string().trim().min(1).max(5000),
  descriptionHe: z.string().trim().min(1).max(5000),
  image: z.string().trim().min(1).max(1000),
  active: z.boolean(),
  sortOrder: z.number().int().min(0).max(100000),
})

export const discountInput = z.object({
  id: z.number().int().positive().optional(),
  name: z.string().trim().min(1).max(255),
  percent: z.number().int().min(1).max(90),
  scope: z.enum(['all', 'category', 'product']),
  categoryId: z.string().optional().nullable(),
  productId: z.string().optional().nullable(),
  startsAt: z.date().optional().nullable(),
  endsAt: z.date().optional().nullable(),
  active: z.boolean(),
}).superRefine((value, context) => {
  if (value.scope === 'category' && !value.categoryId) context.addIssue({ code: 'custom', message: 'اختر القسم', path: ['categoryId'] })
  if (value.scope === 'product' && !value.productId) context.addIssue({ code: 'custom', message: 'اختر المنتج', path: ['productId'] })
  if (value.startsAt && value.endsAt && value.endsAt <= value.startsAt) context.addIssue({ code: 'custom', message: 'تاريخ الانتهاء يجب أن يكون بعد البدء', path: ['endsAt'] })
})

export const settingsInput = z.object({
  contact: z.object({
    whatsappNumber: z.string().trim().regex(/^\d{8,15}$/),
    phoneInternational: z.string().trim().regex(/^\+\d{8,15}$/),
    phoneDisplay: z.string().trim().min(8).max(40),
    instagram: z.string().trim().url().max(1000),
  }),
  hero: z.array(z.object({
    image: z.string().trim().min(1).max(1000),
    titleAr: z.string().trim().max(255),
    titleLine2Ar: z.string().trim().max(255),
    titleHe: z.string().trim().max(255),
    titleLine2He: z.string().trim().max(255),
    textAr: z.string().trim().max(1000),
    textHe: z.string().trim().max(1000),
    ctaAr: z.string().trim().max(255),
    ctaHe: z.string().trim().max(255),
    link: z.string().trim().max(500).refine((value) => !value || value.startsWith('/'), { message: 'الرابط يجب أن يبدأ بـ /' }),
  })).min(2).max(6),
  features: z.array(z.object({
    image: z.string().trim().min(1).max(1000),
    visible: z.boolean().default(true),
    titleAr: z.string().trim().min(1).max(255),
    titleHe: z.string().trim().min(1).max(255),
    textAr: z.string().trim().min(1).max(1000),
    textHe: z.string().trim().min(1).max(1000),
    ctaAr: z.string().trim().min(1).max(255),
    ctaHe: z.string().trim().min(1).max(255),
    link: z.string().trim().min(1).max(500).refine((value) => value.startsWith('/'), { message: 'الرابط يجب أن يبدأ بـ /' }),
  })).length(3),
  faqs: z.array(z.object({
    id: z.string().trim().min(1).max(80),
    questionAr: z.string().trim().min(1).max(500),
    questionHe: z.string().trim().min(1).max(500),
    answerAr: z.string().trim().min(1).max(5000),
    answerHe: z.string().trim().min(1).max(5000),
  })).min(1).max(20),
  customColors: z.array(z.object({
    name: z.string().trim().min(1).max(80),
    nameHe: z.string().trim().max(80),
    value: z.string().trim().regex(/^#[0-9A-Fa-f]{6}$/, 'اللون يجب أن يكون بصيغة hex مثل #A89780'),
  })).max(200).default([]),
  saleSection: z.object({
    visible: z.boolean().default(false),
    productIds: z.array(z.string().trim().min(1).max(64)).max(60).default([]),
  }).default({ visible: false, productIds: [] }),
  footer: z.object({
    locationTitleAr: z.string().trim().max(255),
    locationTitleHe: z.string().trim().max(255),
    locationTextAr: z.string().trim().max(500),
    locationTextHe: z.string().trim().max(500),
    shippingTitleAr: z.string().trim().max(255),
    shippingTitleHe: z.string().trim().max(255),
    shippingTextAr: z.string().trim().max(500),
    shippingTextHe: z.string().trim().max(500),
  }).default({
    locationTitleAr: 'معرضنا في مجدل شمس — الشمال',
    locationTitleHe: 'אולם התצוגה שלנו במג\'דל שמס — הצפון',
    locationTextAr: 'تفضل بزيارتنا وشاهد القطع عن قرب.',
    locationTextHe: 'בואו לבקר ולראות את הפריטים מקרוב.',
    shippingTitleAr: 'شحن وتركيب لكافة أنحاء البلاد',
    shippingTitleHe: 'משלוח והרכבה לכל רחבי הארץ',
    shippingTextAr: 'نوصل طلبك حتى باب البيت، مع تركيب احترافي.',
    shippingTextHe: 'מגיעים עד פתח הבית, כולל הרכבה מקצועית.',
  }),
  about: z.object({
    heroImage: z.string().trim().min(1).max(1000),
    eyebrowAr: z.string().trim().max(255),
    eyebrowHe: z.string().trim().max(255),
    titleAr: z.string().trim().max(255),
    titleLine2Ar: z.string().trim().max(255),
    titleHe: z.string().trim().max(255),
    titleLine2He: z.string().trim().max(255),
    textAr: z.string().trim().max(2000),
    textHe: z.string().trim().max(2000),
    values: z.array(z.object({
      titleAr: z.string().trim().max(255),
      titleHe: z.string().trim().max(255),
      textAr: z.string().trim().max(1000),
      textHe: z.string().trim().max(1000),
    })).length(3),
    showroomImage: z.string().trim().min(1).max(1000),
    showroomEyebrowAr: z.string().trim().max(255),
    showroomEyebrowHe: z.string().trim().max(255),
    showroomTitleAr: z.string().trim().max(255),
    showroomTitleLine2Ar: z.string().trim().max(255),
    showroomTitleHe: z.string().trim().max(255),
    showroomTitleLine2He: z.string().trim().max(255),
    showroomTextAr: z.string().trim().max(2000),
    showroomTextHe: z.string().trim().max(2000),
    stepsAr: z.array(z.string().trim().max(300)).length(3),
    stepsHe: z.array(z.string().trim().max(300)).length(3),
    ctaAr: z.string().trim().max(255),
    ctaHe: z.string().trim().max(255),
  }),
})

export const orderInput = z.object({
  language: z.enum(['ar', 'he']),
  origin: z.string().trim().url().max(500),
  items: z.array(z.object({
    productId: z.string().trim().min(1).max(64),
    qty: z.number().int().min(1).max(99),
    color: z.string().trim().max(120).optional(),
    size: z.string().trim().max(120).optional(),
  })).min(1).max(50),
})

export type ProductInput = z.infer<typeof productInput>
export type CategoryInput = z.infer<typeof categoryInput>
export type DiscountInput = z.infer<typeof discountInput>
export type SettingsInput = z.infer<typeof settingsInput>
export type OrderInput = z.infer<typeof orderInput>
