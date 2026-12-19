export type Category = {
  id: string
  name: string
  image: string
  description: string
  active?: boolean
  sortOrder?: number
  he?: { name: string; description: string }
}

export type ProductSizeVariant = {
  nameAr: string
  nameHe: string
  price: number
}

export type Product = {
  id: string
  name: string
  category: string
  categoryId: string
  price: number
  oldPrice?: number
  discountPercent?: number
  pricePrefix?: string
  image: string
  hover: string
  gallery: string[]
  badge?: string
  rating: number
  reviews: number
  description: string
  colors: { name: string; nameHe?: string; value: string }[]
  hideColorOption?: boolean
  deliveryIncluded?: boolean
  sizes: string[]
  sizesHe?: string[]
  sizeVariants?: ProductSizeVariant[]
  dimensions: string
  materials: string
  sku: string
  care: string
  delivery: string
  active?: boolean
  outOfStock?: boolean
  featured?: boolean
  sortOrder?: number
  he?: {
    name: string
    category: string
    pricePrefix?: string
    badge?: string
    description: string
    dimensions: string
    materials: string
    care: string
    delivery: string
  }
}

export const getProductUnitPrice = (product: Pick<Product, 'price' | 'sizeVariants'>, size?: string) =>
  product.sizeVariants?.find((variant) => variant.nameAr === size)?.price ?? product.price

export const categories: Category[] = [
  { id: 'master', name: 'غرف نوم ماستر', image: '/images/category-master.webp', description: 'غرف نوم متكاملة بتفاصيل هادئة وتنفيذ حسب مساحتك.' },
  { id: 'single', name: 'غرف نوم مفردة', image: '/images/category-single.webp', description: 'أسرّة وغرف مفردة تجمع الراحة والعملية.' },
  { id: 'wardrobes', name: 'خزائن مبتكرة', image: '/images/category-wardrobe.webp', description: 'حلول تخزين مصممة لتستفيد من كل سنتيمتر.' },
  { id: 'sofas', name: 'كنب', image: '/images/category-sofa.webp', description: 'كنب وجلسات بأقمشة مختارة وراحة يومية.' },
  { id: 'tables', name: 'طاولات', image: '/images/table-valleria.webp', description: 'طاولات بتفاصيل حجرية وخشبية مصقولة.' },
]

export const products: Product[] = [
  {
    id: 'noa-sofa', name: 'أريكة نُوى ثلاثية', category: 'كنب', categoryId: 'sofas', price: 4850, oldPrice: 5390,
    image: '/images/sofa-noa.webp', hover: '/images/living-neutral.webp', gallery: ['/images/sofa-noa.webp', '/images/living-neutral.webp', '/images/fabric-moss.webp'], badge: 'الأكثر طلباً', rating: 4.9, reviews: 28,
    description: 'أريكة بخطوط مستقيمة ووسائد عميقة، صممت لتمنح الجلسة اليومية راحة واضحة دون أن تثقل المساحة بصرياً.',
    colors: [{ name: 'عاجي', value: '#E7DFD1' }, { name: 'بيج رملي', value: '#C6B69D' }, { name: 'فحمي', value: '#4A4945' }], sizes: ['220 سم', '240 سم', '280 سم'],
    dimensions: 'العمق 95 سم · الارتفاع 78 سم · عمق الجلسة 60 سم', materials: 'هيكل خشب صلب، إسفنج عالي الكثافة، قماش بوكليه قابل للتنظيف', sku: 'FR-SF-001', care: 'تنظيف جاف لطيف أو بقطعة رطبة دون فرك. تجنب المنظفات الكحولية.', delivery: 'التجهيز خلال 14–21 يوم عمل، والتوصيل والتركيب بالتنسيق المسبق.',
  },
  {
    id: 'monceau-sofa', name: 'أريكة مونسو العريضة', category: 'كنب', categoryId: 'sofas', price: 6250,
    image: '/images/sofa-monceau.webp', hover: '/images/hero-living.webp', gallery: ['/images/sofa-monceau.webp', '/images/hero-living.webp', '/images/fabric-boucle.webp'], badge: 'جديد', rating: 4.8, reviews: 16,
    description: 'جلسة منخفضة وواسعة بذراعين ناعمين، مناسبة لغرف المعيشة التي تبحث عن حضور هادئ وفخم.',
    colors: [{ name: 'عاجي', value: '#ECE6DB' }, { name: 'طيني', value: '#A89780' }], sizes: ['240 سم', '280 سم'],
    dimensions: 'العمق 108 سم · الارتفاع 72 سم · ارتفاع الجلسة 42 سم', materials: 'خشب مجفف، سوست مرنة، إسفنج متعدد الكثافة وقماش بوكليه', sku: 'FR-SF-002', care: 'استخدم فرشاة ناعمة لإزالة الغبار، ومعالجة البقع فوراً بمنظف أقمشة معتمد.', delivery: 'التجهيز خلال 21 يوم عمل، مع فحص المنتج قبل التسليم.',
  },
  {
    id: 'esther-chair', name: 'كرسي إستر المنحني', category: 'كنب', categoryId: 'sofas', price: 1450,
    image: '/images/chair-esther.webp', hover: '/images/chair-avela.webp', gallery: ['/images/chair-esther.webp', '/images/chair-avela.webp', '/images/fabric-boucle.webp'], rating: 4.7, reviews: 12,
    description: 'كرسي منفرد بمنحنيات ناعمة وظهر محيط، يضيف لمسة معمارية إلى الزاوية أو غرفة النوم.',
    colors: [{ name: 'حليبي', value: '#EEEAE0' }, { name: 'بيج', value: '#CFC1AA' }], sizes: ['مقاس موحد'],
    dimensions: 'العرض 76 سم · العمق 74 سم · الارتفاع 72 سم', materials: 'هيكل خشبي، إسفنج عالي المرونة، قماش بوكليه', sku: 'FR-CH-003', care: 'تنظيف بالمكنسة بفرشاة ناعمة وبعيداً عن أشعة الشمس المباشرة.', delivery: 'متوفر للتجهيز خلال 10–14 يوم عمل.',
  },
  {
    id: 'avela-chair', name: 'كرسي أفيلا بوكليه', category: 'كنب', categoryId: 'sofas', price: 1690, oldPrice: 1890,
    image: '/images/chair-avela.webp', hover: '/images/chair-esther.webp', gallery: ['/images/chair-avela.webp', '/images/chair-esther.webp', '/images/fabric-boucle.webp'], badge: 'عرض خاص', rating: 4.9, reviews: 21,
    description: 'تصميم منحوت بظهر ملفوف وقاعدة ثابتة، يجمع بين الكرسي الفني وراحة الاستخدام اليومي.',
    colors: [{ name: 'عاجي', value: '#E8E3D9' }, { name: 'رمادي دافئ', value: '#A9A49A' }], sizes: ['مقاس موحد'],
    dimensions: 'العرض 74 سم · العمق 70 سم · الارتفاع 76 سم', materials: 'قاعدة خشب صلب وإسفنج مقولب وقماش بوكليه كثيف', sku: 'FR-CH-004', care: 'ينظف بقطعة بيضاء رطبة، ثم يترك ليجف طبيعياً.', delivery: 'التجهيز خلال 10–14 يوم عمل.',
  },
  {
    id: 'celina-bedroom', name: 'غرفة نوم سيلينا', category: 'غرف نوم ماستر', categoryId: 'master', price: 12800,
    image: '/images/bed-celina.webp', hover: '/images/banner-bedroom.webp', gallery: ['/images/bed-celina.webp', '/images/banner-bedroom.webp', '/images/category-master.webp'], badge: 'تفصيل حسب الطلب', rating: 5, reviews: 9,
    description: 'مجموعة غرفة نوم متكاملة بلوح خلفي عريض وتفاصيل منجدة، تشمل السرير والكومدينو والتسريحة.',
    colors: [{ name: 'بيج حريري', value: '#D8CCBA' }, { name: 'بندقي', value: '#8D7D6A' }], sizes: ['160 × 200 سم', '180 × 200 سم', '200 × 200 سم'],
    dimensions: 'تُراجع القياسات النهائية حسب الغرفة والمقاس المختار', materials: 'خشب صلب وMDF عالي الجودة، تنجيد إسفنجي وقماش مختار', sku: 'FR-BD-005', care: 'تنظيف السطوح بقطعة ناعمة جافة، والأقمشة وفق تعليمات الخامة.', delivery: 'معاينة وتنفيذ خلال 25–35 يوم عمل بعد اعتماد التفاصيل.',
  },
  {
    id: 'louvre-wardrobe', name: 'خزانة لوفر المدمجة', category: 'خزائن مبتكرة', categoryId: 'wardrobes', price: 8900, pricePrefix: 'يبدأ من',
    image: '/images/wardrobe-louvre.webp', hover: '/images/banner-closet.webp', gallery: ['/images/wardrobe-louvre.webp', '/images/banner-closet.webp', '/images/category-wardrobe.webp'], rating: 4.8, reviews: 14,
    description: 'خزانة بأبواب كاملة وتفاصيل تهوية دقيقة، توزع التخزين الداخلي حسب احتياجك الفعلي.',
    colors: [{ name: 'بيج دخاني', value: '#B7AA99' }, { name: 'عاجي', value: '#E4DED2' }], sizes: ['عرض 240 سم', 'عرض 320 سم', 'حسب المساحة'],
    dimensions: 'العمق القياسي 60 سم · الارتفاع حسب السقف', materials: 'ألواح خشبية مقاومة للرطوبة، مفصلات هادئة وإكسسوارات معدنية', sku: 'FR-WR-006', care: 'تنظف بقطعة ناعمة رطبة ثم تجفف مباشرة.', delivery: 'تتطلب معاينة، والتنفيذ خلال 25–35 يوم عمل.',
  },
  {
    id: 'valleria-table', name: 'طاولة فاليريا الدائرية', category: 'طاولات', categoryId: 'tables', price: 1950,
    image: '/images/table-valleria.webp', hover: '/images/more-table.webp', gallery: ['/images/table-valleria.webp', '/images/living-neutral.webp', '/images/fabric-moss.webp'], badge: 'قطعة مميزة', rating: 4.9, reviews: 18,
    description: 'طاولة وسط دائرية بسطح حجري فاتح وقاعدة خشبية محززة، تمنح الجلسة مركزاً واضحاً ودافئاً.',
    colors: [{ name: 'ترافرتين فاتح', value: '#D9CBB4' }, { name: 'جوزي', value: '#77604A' }], sizes: ['قطر 80 سم', 'قطر 100 سم'],
    dimensions: 'الارتفاع 32 سم · السماكة والتفاصيل حسب المقاس', materials: 'سطح ترافرتين وقاعدة خشب طبيعي معالج', sku: 'FR-TB-007', care: 'استخدم قواعد للأكواب، وامسح السوائل مباشرة بقطعة ناعمة.', delivery: 'التجهيز خلال 10–18 يوم عمل.',
  },
  {
    id: 'luna-dining', name: 'طاولة طعام لونا', category: 'طاولات', categoryId: 'tables', price: 7400,
    image: '/images/dining-luna.webp', hover: '/images/dining-neutral.webp', gallery: ['/images/dining-luna.webp', '/images/dining-neutral.webp', '/images/hero-interior.webp'], rating: 4.8, reviews: 11,
    description: 'طاولة بيضاوية بقاعدة خشبية محززة وستة كراسٍ منجدة، لمساحة طعام مريحة ومتناسقة.',
    colors: [{ name: 'بلوط طبيعي', value: '#B79772' }, { name: 'جوز داكن', value: '#665143' }], sizes: ['6 كراسٍ', '8 كراسٍ'],
    dimensions: 'طاولة 220 × 105 سم · الارتفاع 75 سم', materials: 'خشب بلوط، قشرة طبيعية، وكراسٍ بقماش مقاوم للاستخدام اليومي', sku: 'FR-DN-008', care: 'تنظيف بقطعة رطبة جيداً ثم تجفيف السطح، وتجنب الحرارة المباشرة.', delivery: 'التجهيز خلال 21–28 يوم عمل، والتركيب بالتنسيق.',
  },
]

export const CONTACT = {
  whatsappNumber: '972502555463',
  phoneInternational: '+972502555463',
  phoneDisplay: '+972 50-255-5463',
  instagram: 'https://www.instagram.com/farsha_furniture?ig_mid=EF431F0F-4039-41BA-8A02-6F87FC27E0A3&utm_source=igweb',
}
export const whatsappLink = (message: string, whatsappNumber = CONTACT.whatsappNumber) => `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`
export type HeroSetting = {
  image: string
  titleAr: string
  titleLine2Ar: string
  titleHe: string
  titleLine2He: string
  textAr: string
  textHe: string
  ctaAr: string
  ctaHe: string
  link: string
}

export type FaqSetting = {
  id: string
  questionAr: string
  questionHe: string
  answerAr: string
  answerHe: string
}

export type AboutValueSetting = {
  titleAr: string
  titleHe: string
  textAr: string
  textHe: string
}

export type AboutSettings = {
  heroImage: string
  eyebrowAr: string
  eyebrowHe: string
  titleAr: string
  titleLine2Ar: string
  titleHe: string
  titleLine2He: string
  textAr: string
  textHe: string
  values: AboutValueSetting[]
  showroomImage: string
  showroomEyebrowAr: string
  showroomEyebrowHe: string
  showroomTitleAr: string
  showroomTitleLine2Ar: string
  showroomTitleHe: string
  showroomTitleLine2He: string
  showroomTextAr: string
  showroomTextHe: string
  stepsAr: string[]
  stepsHe: string[]
  ctaAr: string
  ctaHe: string
}

export type CustomColor = {
  name: string
  nameHe: string
  value: string
}

export type FeatureSetting = {
  image: string
  visible: boolean
  titleAr: string
  titleHe: string
  textAr: string
  textHe: string
  ctaAr: string
  ctaHe: string
  link: string
}

export const DEFAULT_FEATURES: FeatureSetting[] = [
  {
    image: '/images/hero-interior.webp',
    visible: true,
    titleAr: 'زوروا معرض فرشة',
    titleHe: 'בואו לבקר באולם התצוגה של פרשה',
    textAr: 'تفضل بزيارتنا وشاهد القطع عن قرب، وخامات وألوان تلمسها بيدك قبل أن تختار.',
    textHe: 'בואו לראות את הפריטים מקרוב, ולגעת בחומרים ובצבעים לפני שתבחרו.',
    ctaAr: 'من نحن',
    ctaHe: 'עלינו',
    link: '/about',
  },
  {
    image: '/images/hero-living.webp',
    visible: true,
    titleAr: 'شحن وتركيب لكافة أنحاء البلاد',
    titleHe: 'משלוח והרכבה לכל רחבי הארץ',
    textAr: 'نوصل طلبك حتى باب البيت، مع تركيب احترافي.',
    textHe: 'נגיע עד פתח הבית, כולל הרכבה מקצועית.',
    ctaAr: 'عرض كل المنتجات',
    ctaHe: 'לכל המוצרים',
    link: '/category/all',
  },
  {
    image: '/images/fabric-boucle.webp',
    visible: true,
    titleAr: 'تفصيل حسب ذوقك ومساحتك',
    titleHe: 'התאמה אישית לטעם ולחלל שלכם',
    textAr: 'اختر الخامة واللون والمقاس، وننفّذ القطعة كما تخيّلتها تمامًا.',
    textHe: 'בחרו חומר, צבע ומידות, ונייצר את הפריט בדיוק כפי שדמיינתם.',
    ctaAr: 'ابدأ تصميم غرفتك',
    ctaHe: 'התחילו לעצב את החדר',
    link: '/design',
  },
]

export type StoreSettings = {
  contact: typeof CONTACT
  hero: HeroSetting[]
  features: FeatureSetting[]
  faqs: FaqSetting[]
  about: AboutSettings
  customColors: CustomColor[]
  saleSection: SaleSectionSettings
  footer: FooterSettings
}

export type FooterSettings = {
  locationTitleAr: string
  locationTitleHe: string
  locationTextAr: string
  locationTextHe: string
  shippingTitleAr: string
  shippingTitleHe: string
  shippingTextAr: string
  shippingTextHe: string
}

export const DEFAULT_FOOTER: FooterSettings = {
  locationTitleAr: 'معرضنا في مجدل شمس — الشمال',
  locationTitleHe: 'אולם התצוגה שלנו במג\'דל שמס — הצפון',
  locationTextAr: 'تفضل بزيارتنا وشاهد القطع عن قرب.',
  locationTextHe: 'בואו לבקר ולראות את הפריטים מקרוב.',
  shippingTitleAr: 'شحن وتركيب لكافة أنحاء البلاد',
  shippingTitleHe: 'משלוח והרכבה לכל רחבי הארץ',
  shippingTextAr: 'نوصل طلبك حتى باب البيت، مع تركيب احترافي.',
  shippingTextHe: 'מגיעים עד פתח הבית, כולל הרכבה מקצועית.',
}

export type SaleSectionSettings = {
  visible: boolean
  productIds: string[]
}

export const DEFAULT_ABOUT: AboutSettings = {
  heroImage: '/images/living-neutral.webp',
  eyebrowAr: 'عن فرشة',
  eyebrowHe: 'על פרשה',
  titleAr: 'نصنع أثاثاً',
  titleLine2Ar: 'من تفاصيل حياتك.',
  titleHe: 'אנחנו יוצרים רהיטים',
  titleLine2He: 'מתוך פרטי החיים שלכם.',
  textAr: 'فرشة هي طريقة أكثر هدوءاً ووضوحاً لاختيار الأثاث: تصميم جميل، خامات مفهومة، ومقاسات تراعي بيتك الحقيقي.',
  textHe: 'פרשה היא דרך רגועה וברורה יותר לבחור רהיטים: עיצוב יפה, חומרים מוכרים ומידות שמתאימות לבית האמיתי שלכם.',
  values: [
    { titleAr: 'مساحتك أولاً', titleHe: 'החלל שלכם קודם', textAr: 'لا نبدأ من كتالوج جاهز فقط؛ نبدأ من المقاسات والحركة والاستخدام اليومي.', textHe: 'אנחנו לא מתחילים רק מקטלוג מוכן; אנחנו מתחילים במידות, בתנועה ובשימוש היומיומי.' },
    { titleAr: 'راحة يمكن الشعور بها', titleHe: 'נוחות שמרגישים', textAr: 'نوازن بين الشكل، عمق الجلسة، مرونة الإسفنج وملمس القماش.', textHe: 'אנחנו מאזנים בין צורה, עומק הישיבה, גמישות הספוג ומגע הבד.' },
    { titleAr: 'تفاصيل بلا مفاجآت', titleHe: 'פרטים ללא הפתעות', textAr: 'نوضح الخامة واللون والسعر والمدة قبل التنفيذ، ونبقيك على اطلاع.', textHe: 'אנחנו מבהירים את החומר, הצבע, המחיר ומשך הזמן לפני הייצור ומעדכנים לאורך הדרך.' },
  ],
  showroomImage: '/images/banner-closet.webp',
  showroomEyebrowAr: 'من المعاينة إلى التركيب',
  showroomEyebrowHe: 'מהמדידה ועד ההרכבה',
  showroomTitleAr: 'اختيارك يبدأ',
  showroomTitleLine2Ar: 'بلمسة حقيقية.',
  showroomTitleHe: 'הבחירה שלכם מתחילה',
  showroomTitleLine2He: 'במגע אמיתי.',
  showroomTextAr: 'أرسل صورة المساحة والمقاسات المتاحة، وسنساعدك في ترتيب الخطوة التالية: اختيار المنتج، ضبط المقاس، ثم اعتماد الخامة واللون.',
  showroomTextHe: 'שלחו תמונה של החלל והמידות הקיימות ונעזור לכם בשלבים הבאים: בחירת המוצר, התאמת המידות ואישור החומר והצבע.',
  stepsAr: ['شاركنا المساحة واحتياجك.', 'اعتمد التصميم والخامات.', 'تابع التنفيذ ونسّق التسليم.'],
  stepsHe: ['שתפו אותנו בחלל ובצרכים שלכם.', 'אשרו את העיצוב והחומרים.', 'עקבו אחר הייצור ותאמו את המסירה.'],
  ctaAr: 'ابدأ الاستشارة',
  ctaHe: 'התחילו ייעוץ',
}

export const DEFAULT_FAQS: FaqSetting[] = [
  { id: 'why-farsha', questionAr: 'لماذا أختار فرشة للأثاث؟', questionHe: 'למה לבחור בפרשה רהיטים?', answerAr: 'لأن كل قطعة تبدأ بفهم مساحتك واستخدامك، ثم نراجع معك المقاس والخامة واللون قبل التنفيذ، لتصل إلى نتيجة متناسقة وواضحة.', answerHe: 'כי כל פריט מתחיל בהבנת החלל והשימוש שלכם. נבדוק יחד מידות, חומר וצבע לפני הייצור כדי להגיע לתוצאה מאוחדת וברורה.' },
  { id: 'custom-sizing', questionAr: 'هل يمكنني تعديل المقاسات والألوان؟', questionHe: 'אפשר לשנות מידות וצבעים?', answerAr: 'نعم، القطع المعلّمة بخدمة التفصيل يمكن تعديل مقاساتها وألوانها وخاماتها. تظهر الخيارات الأساسية في صفحة المنتج، ونؤكد معك أي تخصيص إضافي.', answerHe: 'כן. בפריטים המסומנים כהתאמה אישית אפשר לשנות מידות, צבעים וחומרים. האפשרויות הבסיסיות מופיעות בעמוד המוצר וכל התאמה נוספת תאושר איתכם.' },
  { id: 'room-fit', questionAr: 'كيف أتأكد أن المقاس مناسب لمساحتي؟', questionHe: 'איך אדע שהמידות מתאימות לחלל שלי?', answerAr: 'راجع الأبعاد في صفحة المنتج، واترك مساحة للحركة والأبواب. عند الحاجة نساعدك في قراءة المقاسات أو ترتيب معاينة قبل التنفيذ.', answerHe: 'בדקו את המידות בעמוד המוצר והשאירו מקום לתנועה ולדלתות. במידת הצורך נעזור לכם להבין את המידות או לתאם מדידה לפני הייצור.' },
  { id: 'lead-time', questionAr: 'كم يستغرق تجهيز الطلب؟', questionHe: 'כמה זמן לוקח להכין את ההזמנה?', answerAr: 'تختلف المدة حسب القطعة ودرجة التخصيص. المدة التقديرية موضحة في صفحة كل منتج، ويتم تأكيدها معك قبل بدء التنفيذ.', answerHe: 'משך הזמן משתנה לפי הפריט ומידת ההתאמה. הזמן המשוער מופיע בעמוד כל מוצר ויאושר איתכם לפני תחילת הייצור.' },
  { id: 'delivery', questionAr: 'هل التوصيل والتركيب مشمولان؟', questionHe: 'המשלוח וההרכבה כלולים?', answerAr: 'يتم تنسيق التوصيل والتركيب حسب المدينة وطبيعة المنتج. نوضح لك التفاصيل والتكلفة إن وجدت قبل اعتماد الطلب، دون رسوم مفاجئة.', answerHe: 'המשלוח וההרכבה מתואמים לפי העיר וסוג המוצר. נפרט את העלות, אם קיימת, לפני אישור ההזמנה וללא חיובים מפתיעים.' },
  { id: 'care', questionAr: 'كيف أعتني بالأقمشة والخشب؟', questionHe: 'איך מטפלים בבדים ובעץ?', answerAr: 'ستجد تعليمات العناية داخل صفحة كل منتج. عموماً ننصح بإزالة الغبار بانتظام ومعالجة البقع فوراً وتجنب المنظفات القوية والحرارة المباشرة.', answerHe: 'הוראות הטיפול מופיעות בעמוד כל מוצר. מומלץ להסיר אבק באופן קבוע, לטפל בכתמים מיד ולהימנע מחומרי ניקוי חזקים ומחום ישיר.' },
]

const blankHeroSlide: HeroSetting = {
  image: '/images/hero-living.webp', titleAr: '', titleLine2Ar: '', titleHe: '', titleLine2He: '',
  textAr: '', textHe: '', ctaAr: '', ctaHe: '', link: '/category/all',
}

export const DEFAULT_SETTINGS: StoreSettings = {
  contact: CONTACT,
  about: DEFAULT_ABOUT,
  features: DEFAULT_FEATURES,
  customColors: [],
  saleSection: { visible: false, productIds: [] },
  footer: DEFAULT_FOOTER,
  hero: [
    { ...blankHeroSlide },
    { image: '/images/hero-delivery.webp', titleAr: 'التوصيل والتركيب', titleLine2Ar: 'علينا', titleHe: 'משלוח והרכבה', titleLine2He: 'עלינו', textAr: 'من مشغلنا إلى بيتك، بعناية تليق بكل قطعة.', textHe: 'מהסדנה שלנו לבית שלכם, בטיפול שמתאים לכל פריט.', ctaAr: 'اكتشف المجموعة', ctaHe: 'גלו את הקולקציה', link: '/category/all' },
    { image: '/images/hero-interior.webp', titleAr: 'أثاث منزلك', titleLine2Ar: 'بتصاميم متكاملة', titleHe: 'הרהיטים לבית שלכם', titleLine2He: 'בעיצוב משלים ומאוחד', textAr: 'من غرف النوم إلى الكنب والخزائن، بتفاصيل تجمع بيتك.', textHe: 'מחדרי שינה ועד ספות וארונות, בפרטים שמחברים את הבית.', ctaAr: 'تسوّق الكنب', ctaHe: 'לקניית ספות', link: '/category/sofas' },
    { image: '/images/hero-bedroom.webp', titleAr: 'تفصيل حسب', titleLine2Ar: 'مساحتك وذوقك', titleHe: 'התאמה אישית', titleLine2He: 'לחלל ולטעם שלכם', textAr: 'اختر المقاس والخامة واللون، ونحن نتولى بقية التفاصيل.', textHe: 'בחרו מידות, חומר וצבע, ואנחנו נדאג לכל שאר הפרטים.', ctaAr: 'ابدأ التفصيل', ctaHe: 'התחילו התאמה אישית', link: '/design' },
  ],
  faqs: DEFAULT_FAQS,
}

const hasHeroText = (slide: HeroSetting) => Boolean(slide.titleAr || slide.titleLine2Ar || slide.titleHe || slide.titleLine2He || slide.textAr || slide.textHe || slide.ctaAr || slide.ctaHe)

function normalizeHero(value?: HeroSetting[] | null): HeroSetting[] {
  const source = Array.isArray(value) && value.length >= 2 && value.length <= 6 ? value : DEFAULT_SETTINGS.hero
  let hero = source.map((slide) => ({ ...blankHeroSlide, ...slide }))
  // The first slide always stays logo-only. Older data stored the delivery
  // text on it, so move that content to a dedicated slide right after it.
  if (hasHeroText(hero[0])) {
    hero = [
      { ...hero[0], titleAr: '', titleLine2Ar: '', titleHe: '', titleLine2He: '', textAr: '', textHe: '', ctaAr: '', ctaHe: '', link: '/category/all' },
      { ...hero[0], image: '/images/hero-delivery.webp' },
      ...hero.slice(1),
    ].slice(0, 6)
  }
  return hero
}

function normalizeAbout(value?: Partial<AboutSettings> | null): AboutSettings {
  const base = DEFAULT_ABOUT
  if (!value) return base
  return {
    ...base,
    ...value,
    values: base.values.map((item, index) => ({ ...item, ...value.values?.[index] })),
    stepsAr: base.stepsAr.map((step, index) => value.stepsAr?.[index] ?? step),
    stepsHe: base.stepsHe.map((step, index) => value.stepsHe?.[index] ?? step),
  }
}

export function normalizeSettings(value?: Partial<StoreSettings> | null): StoreSettings {
  return {
    contact: { ...DEFAULT_SETTINGS.contact, ...value?.contact },
    hero: normalizeHero(value?.hero),
    features: DEFAULT_FEATURES.map((feature, index) => ({ ...feature, ...value?.features?.[index] })),
    faqs: Array.isArray(value?.faqs) ? value.faqs : DEFAULT_SETTINGS.faqs,
    about: normalizeAbout(value?.about),
    customColors: Array.isArray(value?.customColors) ? value.customColors.filter((color) => color && color.name && /^#[0-9A-Fa-f]{6}$/.test(color.value)).map((color) => ({ name: color.name, nameHe: color.nameHe || color.name, value: color.value })) : [],
    saleSection: {
      visible: Boolean(value?.saleSection?.visible),
      productIds: Array.isArray(value?.saleSection?.productIds) ? [...new Set(value.saleSection.productIds.filter((id) => typeof id === 'string' && id.trim()).map((id) => id.trim()))].slice(0, 60) : [],
    },
    footer: { ...DEFAULT_FOOTER, ...(value?.footer || {}) },
  }
}
