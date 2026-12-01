import { config } from '../config/env.js';
import { hashPassword } from '../security/password.js';
import { getDb, nowTimestamp } from './database.js';

const UPHOLSTERY_QUALITIES = [
  {
    code: 'standard_easyclean',
    tier: 'Grade 2 — Standard',
    label_hy: 'Ստանդարտ EasyClean Վելյուր',
    label_en: 'Standard EasyClean Velour',
    label_ru: 'Стандарт EasyClean Велюр',
    priceDelta: 0,
    martindale: '35,000 ցիկլ (Martindale)',
    composition_hy: 'Բարձր խտության միկրովելյուր, ջրակայուն շերտ',
    composition_en: 'High-density micro-velour with water-repellent shield',
    composition_ru: 'Плотный микровелюр с водоотталкивающей пропиткой',
    foam_hy: 'HR35 էլաստիկ օրթոպեդիկ պոլիուրեթան',
    foam_en: 'HR35 high-resilience orthopedic polyurethane foam',
    foam_ru: 'Ортопедический пенополиуретан HR35',
    warrantyYears: 3,
    extraDays: 0
  },
  {
    code: 'premium_italian',
    tier: 'Grade 4 — Premium',
    label_hy: 'Պրեմիում Իտալական Թավիշ / Բուկլե',
    label_en: 'Premium Italian Velvet / Bouclé',
    label_ru: 'Премиум Итальянский Бархат / Букле',
    priceDelta: 145000,
    martindale: '65,000 ցիկլ (Martindale)',
    composition_hy: 'Իտալական պրեմիում թավիշ կամ բելգիական բուկլե, Anti-Claw + Nano-Clean',
    composition_en: 'Italian luxury velvet or Belgian bouclé, Anti-Claw & Nano-Clean',
    composition_ru: 'Итальянский бархат или бельгийское букле, Anti-Claw и Nano-Clean',
    foam_hy: 'HR45 + Memory Foam վերին շերտ, զսպանակային բլոկ',
    foam_en: 'HR45 + Memory Foam topper with pocket-spring support',
    foam_ru: 'HR45 + слой Memory Foam с пружинным блоком',
    warrantyYears: 6,
    extraDays: 4
  },
  {
    code: 'royal_aniline',
    tier: 'Grade 5+ — Royal Luxury',
    label_hy: 'Լյուքս Անիլինային Կաշի / Մոհեր',
    label_en: 'Royal Full-Grain Aniline Leather / Mohair',
    label_ru: 'Люкс Анилиновая Кожа / Мохер',
    priceDelta: 340000,
    martindale: '100,000+ ցիկլ (Contract Luxury)',
    composition_hy: '100% բնական իտալական Full-Grain կաշի կամ մետաքսե մոհեր, BS 5852 հրակայուն',
    composition_en: '100% Italian Full-Grain Aniline Leather or Silk Mohair, BS 5852 FR',
    composition_ru: '100% итальянская кожа Full-Grain или шелковый мохер, BS 5852',
    foam_hy: 'Եռաշերտ բադի փետուր + HR50 լյուքս միջուկ',
    foam_en: 'Triple-layer goose feather blend + HR50 luxury core',
    foam_ru: 'Трёхслойный гусиный пух + ядро HR50 люкс',
    warrantyYears: 10,
    extraDays: 8
  }
];

const WOOD_QUALITIES = [
  {
    code: 'engineered_veneer',
    tier: 'Grade 2 — Architectural Veneer',
    label_hy: 'Բնական Շպոն + MDF Պրեմիում',
    label_en: 'Natural Hardwood Veneer + Marine Core',
    label_ru: 'Натуральный Шпон + Премиум MDF',
    priceDelta: 0,
    martindale: '2K իտալական մատ լաք (Scratch-Guard)',
    composition_hy: 'Ընտրված բնական փայտի շպոն՝ խոնավակայուն հիմքով',
    composition_en: 'Selected natural wood veneer over moisture-resistant architectural core',
    composition_ru: 'Отборный натуральный шпон на влагостойкой основе',
    foam_hy: 'Blum (Ավստրիա) փափուկ փակման մեխանիզմներ',
    foam_en: 'Blum Austria soft-close precision hardware',
    foam_ru: 'Фурнитура плавного закрытия Blum (Австрия)',
    warrantyYears: 4,
    extraDays: 0
  },
  {
    code: 'solid_caucasian_oak',
    tier: 'Grade 4 — Solid Hardwood',
    label_hy: '100% Կովկասյան Կաղնու / Հացենու Զանգված',
    label_en: '100% Solid Caucasian Oak / Ash Timber',
    label_ru: '100% Массив Кавказского Дуба / Ясеня',
    priceDelta: 190000,
    martindale: 'Բնական Rubio Monocoat բիո-յուղ (0% VOC)',
    composition_hy: 'Կամերային չորացման (8% խոնավություն) FSC սերտիֆիկացված ամբողջական փայտ',
    composition_en: 'Kiln-dried (8% MC) FSC-certified full-stave solid hardwood',
    composition_ru: 'Камерная сушка (8%), цельный массив дерева с сертификатом FSC',
    foam_hy: 'Ձեռքով մշակված բաց ծակոտիներով ֆակտուրա',
    foam_en: 'Hand-rubbed open-pore satin organic finish',
    foam_ru: 'Ручная обработка открытых пор, сатиновый блеск',
    warrantyYears: 8,
    extraDays: 5
  },
  {
    code: 'royal_american_walnut',
    tier: 'Grade 5+ — Royal Artisan',
    label_hy: 'Լյուքս Ամերիկյան Ընկուզենի + Բնական Մարմար',
    label_en: 'Royal Solid American Walnut + Natural Stone',
    label_ru: 'Люкс Американский Орех + Натуральный Мрамор',
    priceDelta: 380000,
    martindale: 'Հեղինակային 7-շերտ ձեռագործ լաքապատում + հակաբիծ քար',
    composition_hy: 'Ընտրովի A+ ամերիկյան ընկուզենու զանգված և իտալական բնական մարմար/լատուն',
    composition_en: 'Select A+ Solid American Walnut paired with Italian stone & solid brass',
    composition_ru: 'Отборный массив американского ореха A+ с итальянским мрамором и латунью',
    foam_hy: 'Սերտիֆիկացված GREENGUARD Gold + հեղինակային համարակալում',
    foam_en: 'GREENGUARD Gold certified + numbered artisan brass plaque',
    foam_ru: 'Сертификат GREENGUARD Gold + именная латунная табличка',
    warrantyYears: 12,
    extraDays: 10
  }
];

const KITCHEN_QUALITIES = [
  {
    code: 'kitchen_egger_blum',
    tier: 'Grade 2 — European Standard',
    label_hy: 'Egger (Ավստրիա) + Խոնավակայուն HPL Սեղաներես',
    label_en: 'Austrian Egger E1 + Waterproof HPL Countertop',
    label_ru: 'Австрийский Egger E1 + Влагостойкая HPL Столешница',
    priceDelta: 0,
    martindale: 'Հակաքերծվածք HPL + ջերմակայուն մինչև 180°C',
    composition_hy: 'Ավստրիական Egger E1 էկո-պանելներ և գերմանական Hettich փափուկ փակման մեխանիզմներ',
    composition_en: 'Austrian Egger E1 moisture-resistant cabinetry with German Hettich soft-close hardware',
    composition_ru: 'Влагостойкие плиты Egger E1 (Австрия) и доводчики Hettich (Германия)',
    foam_hy: 'Hettich (Գերմանիա) + LED ներկառուցված լուսավորություն',
    foam_en: 'Hettich Germany hardware + integrated warm LED strip lighting',
    foam_ru: 'Фурнитура Hettich (Германия) + встроенная тёплая LED-подсветка',
    warrantyYears: 5,
    extraDays: 0
  },
  {
    code: 'kitchen_fenix_quartz',
    tier: 'Grade 4 — Italian Fenix NTM',
    label_hy: 'Իտալական Fenix NTM Մատ + Կվարցե Սեղաներես + Blum',
    label_en: 'Italian Fenix NTM Nano-Matte + Quartz Stone + Blum',
    label_ru: 'Итальянский Fenix NTM + Кварцевый Камень + Blum',
    priceDelta: 480000,
    martindale: 'Anti-Fingerprint Նանո-Մատ + Ջերմային ինքնավերականգնում',
    composition_hy: 'Մատնահետք չթողնող իտալական Fenix NTM ճակատներ + 20մմ կվարցե ագլոմերատ սեղաներես',
    composition_en: 'Anti-fingerprint Italian Fenix NTM facades paired with 20mm engineered quartz countertop',
    composition_ru: 'Нано-матовые фасады Fenix NTM (Италия) + столешница из кварцевого камня 20 мм',
    foam_hy: 'Blum Legrabox (Ավստրիա) ամբողջական բացման մեխանիզմներ',
    foam_en: 'Blum Legrabox Austria full-extension drawers & Aventos lifts',
    foam_ru: 'Ящики Blum Legrabox и подъёмники Aventos (Австрия)',
    warrantyYears: 10,
    extraDays: 6
  },
  {
    code: 'kitchen_royal_dekton',
    tier: 'Grade 5+ — Royal Chef Atelier',
    label_hy: 'Լյուքս Բնական Կաղնու/Ընկուզենու Զանգված + Dekton / Մարմար',
    label_en: 'Royal Solid Hardwood + Spanish Dekton / Italian Marble',
    label_ru: 'Люкс Массив Дуба/Ореха + Испанский Dekton / Мрамор',
    priceDelta: 960000,
    martindale: 'Dekton Ուլտրակոմպակտ Քար (ջերմակայուն 800°C, 0% բիծ)',
    composition_hy: 'Ընտրովի բնական փայտի ճակատներ, իսպանական Dekton կամ Calacatta բնական մարմար, Servo-Drive',
    composition_en: 'Solid milled hardwood facades, Spanish Dekton or Calacatta marble slab, electric Servo-Drive',
    composition_ru: 'Фасады из массива, столешница Dekton или мрамор Calacatta, электроприводы Servo-Drive',
    foam_hy: 'Blum Servo-Drive (մեկ հպումով էլեկտրական բացում) + ներքին օրգանայզերներ',
    foam_en: 'Blum Servo-Drive touch-to-open electric system + solid walnut drawer organizers',
    foam_ru: 'Blum Servo-Drive (электрооткрытие) + органайзеры из массива ореха',
    warrantyYears: 15,
    extraDays: 10
  }
];

const HARDWARE_FINISHES = [
  { code: 'champagne_brass', label_hy: 'Շամպայն Ոսկեգույն Լատուն', label_en: 'Brushed Champagne Brass', label_ru: 'Матовая Шампань Латунь', hex: '#D4AF37', priceDelta: 0 },
  { code: 'obsidian_black', label_hy: 'Մատ Սև Մետաղ', label_en: 'Obsidian Matte Steel', label_ru: 'Матовый Чёрный Металл', hex: '#1E1E22', priceDelta: 0 },
  { code: 'natural_oak_leg', label_hy: 'Բնական Կաղնի', label_en: 'Natural Solid Oak', label_ru: 'Натуральный Дуб', hex: '#B99268', priceDelta: 15000 },
  { code: 'rose_copper', label_hy: 'Վարդագույն Պղինձ', label_en: 'Brushed Rose Copper', label_ru: 'Матовая Розовая Медь', hex: '#C77952', priceDelta: 25000 }
];

const CATALOG_PRODUCTS = [
  // ==================== LIVING ROOM (ՀՅՈՒՐԱՍԵՆՅԱԿ — 7 MODELS) ====================
  {
    slug: 'ararat-modular-sofa',
    category: 'living',
    name_hy: '«Արարատ» Պրեմիում Բազմոց',
    name_en: 'Ararat Sculptural Velvet Sofa',
    name_ru: 'Диван «Арарат» Премиум',
    subtitle_hy: 'Հյուրասենյակ · Իտալական ձևվածք և անհատական գույնի ընտրություն',
    subtitle_en: 'Living Room · Italian architectural silhouette in 4 tailored shades',
    subtitle_ru: 'Гостиная · Итальянский архитектурный силуэт в 4 оттенках',
    description_hy: 'Ձեռքով հավաքված պրեմիում դասի բազմոց՝ ամուր հաճարենու և կաղնու կարկասով, խորը նստատեղերով և շամպայն ոսկեգույն լատունե ոտքերով։ Կատարյալ է ժամանակակից հյուրասենյակների համար։',
    description_en: 'Hand-built luxury sofa featuring a kiln-dried beech and oak frame, deep tailored bench seating, and brushed champagne brass legs. Tailored in Yerevan to your chosen upholstery shade and Martindale grade.',
    description_ru: 'Диван ручной сборки с каркасом из бука и дуба камерной сушки, глубокими сиденьями и латунными ножками оттенка шампань. Изготавливается по вашему выбору цвета и класса обивки.',
    base_price_amd: 690000,
    lead_days: 14,
    dimensions_summary: '240 × 102 × 82 սմ',
    frame_hy: 'Չորացված հաճարենի + կաղնի, իտալական էլաստիկ ժապավեններ',
    frame_en: 'Kiln-dried solid beech & oak timber frame with Italian elastic webbing',
    frame_ru: 'Массив бука и дуба камерной сушки, итальянские ремни',
    certifications: ['OEKO-TEX Standard 100', 'FSC Solid Timber', 'BS 5852 Fire-Safe'],
    sort_order: 1,
    options: {
      subType: 'sofa',
      colors: [
        { code: 'royal_emerald', label_hy: 'Թագավորական Զմրուխտ', label_en: 'Royal Emerald Green', label_ru: 'Королевский Изумруд', hex: '#195443', swatchAccent: '#0E352A', image: '/images/furniture/sofa-ararat-emerald.jpg', priceDelta: 0 },
        { code: 'sapphire_navy', label_hy: 'Սապֆիրե Կապույտ', label_en: 'Royal Sapphire Navy', label_ru: 'Сапфировый Синий', hex: '#1D3354', swatchAccent: '#101E34', image: '/images/furniture/sofa-ararat-navy.jpg', priceDelta: 0 },
        { code: 'champagne_cream', label_hy: 'Շամպայն Կրեմագույն', label_en: 'Champagne Cream Bouclé', label_ru: 'Шампань Кремовый', hex: '#E6DCCF', swatchAccent: '#CFC0AC', image: '/images/furniture/sofa-ararat-cream.jpg', priceDelta: 20000 },
        { code: 'terracotta_cognac', label_hy: 'Տերակոտա Կոնյակ', label_en: 'Terracotta Cognac', label_ru: 'Терракота Коньяк', hex: '#A85235', swatchAccent: '#7C3821', image: '/images/furniture/sofa-ararat-terracotta.jpg', priceDelta: 15000 }
      ],
      qualities: UPHOLSTERY_QUALITIES,
      sizes: [
        { code: '2_seater', label_hy: '2-տեղանի (185 սմ)', label_en: '2-Seater (185 cm)', label_ru: '2-местный (185 см)', priceDelta: -90000 },
        { code: '3_seater', label_hy: '3-տեղանի Ստանդարտ (240 սմ)', label_en: '3-Seater Classic (240 cm)', label_ru: '3-местный Классик (240 см)', priceDelta: 0 },
        { code: 'corner_l', label_hy: 'Անկյունային L-ձև (310 × 175 սմ)', label_en: 'L-Shape Sectional (310 × 175 cm)', label_ru: 'Угловой L-образный (310 × 175 см)', priceDelta: 280000 }
      ],
      finishes: HARDWARE_FINISHES
    }
  },
  {
    slug: 'versailles-corner-sectional',
    category: 'living',
    name_hy: '«Վերսալ» Անկյունային Մոդուլային Բազմոց',
    name_en: 'Versailles Grand Corner Sectional',
    name_ru: 'Угловой Модульный Диван «Версаль»',
    subtitle_hy: 'Հյուրասենյակ · Ընդարձակ L-ձև մոդուլային հանգստի գոտի',
    subtitle_en: 'Living Room · Expansive L-shape modular lounge sectional',
    subtitle_ru: 'Гостиная · Просторный угловой модульный диван для гостиной',
    description_hy: 'Մեծ հյուրասենյակների համար ստեղծված անկյունային բազմոց՝ խորը դեկորատիվ կարերով, օրթոպեդիկ բազմաշերտ բարձերով և ցանկության դեպքում՝ քնելու մեխանիզմով։',
    description_en: 'Grand architectural corner sectional designed for open-plan living spaces, featuring quilted luxury cushions, deep lounge seating, and optional hidden guest sleeper mechanism.',
    description_ru: 'Просторный угловой диван для современных гостиных с глубокими подушками, декоративной стёжкой и опциональным спальным механизмом.',
    base_price_amd: 1180000,
    lead_days: 18,
    dimensions_summary: '330 × 220 × 86 սմ',
    frame_hy: 'Կաղնու և հաճարենու ամրացված կոնստրուկցիա + պողպատե միացումներ',
    frame_en: 'Reinforced solid oak & beech modular frame with steel interlocking connectors',
    frame_ru: 'Усиленный модульный каркас из дуба и бука со стальными замками',
    certifications: ['OEKO-TEX Standard 100', 'Anti-Claw Pet Safe', '10-Year Frame'],
    sort_order: 2,
    options: {
      subType: 'sofa',
      colors: [
        { code: 'obsidian_graphite', label_hy: 'Օբսիդիան Գրաֆիտ', label_en: 'Obsidian Graphite', label_ru: 'Обсидиан Графит', hex: '#2D3036', swatchAccent: '#17191D', image: '/images/furniture/sectional-versailles-obsidian.jpg', priceDelta: 0 },
        { code: 'emerald_velvet', label_hy: 'Զմրուխտյա Թավիշ', label_en: 'Royal Emerald Velvet', label_ru: 'Изумрудный Бархат', hex: '#255D4B', swatchAccent: '#13382C', image: '/images/furniture/sectional-versailles-emerald.jpg', priceDelta: 25000 },
        { code: 'cognac_saddle', label_hy: 'Կոնյակ Սադլ', label_en: 'Cognac Saddle', label_ru: 'Коньяк Сэдл', hex: '#9A5A35', swatchAccent: '#693B1F', image: '/images/furniture/sectional-versailles-cognac.jpg', priceDelta: 25000 },
        { code: 'sapphire_midnight', label_hy: 'Կեսգիշերային Սապֆիր', label_en: 'Midnight Sapphire', label_ru: 'Полуночный Сапфир', hex: '#284570', swatchAccent: '#172A47', image: '/images/furniture/sectional-versailles-sapphire.jpg', priceDelta: 20000 }
      ],
      qualities: UPHOLSTERY_QUALITIES.map((q) => ({ ...q, priceDelta: Math.round(q.priceDelta * 1.35) })),
      sizes: [
        { code: 'l_left_300', label_hy: 'Ձախ անկյուն (300 × 200 սմ)', label_en: 'Left Chaise (300 × 200 cm)', label_ru: 'Левый угол (300 × 200 см)', priceDelta: 0 },
        { code: 'l_right_330', label_hy: 'Աջ անկյուն Ստանդարտ (330 × 220 սմ)', label_en: 'Right Chaise Grand (330 × 220 cm)', label_ru: 'Правый угол Гранд (330 × 220 см)', priceDelta: 75000 },
        { code: 'u_shape_380', label_hy: 'U-ձև Մեգա + Քնելու մեխանիզմ (380 սմ)', label_en: 'U-Shape Mega + Sleeper (380 cm)', label_ru: 'П-образный + Спальное место (380 см)', priceDelta: 340000 }
      ],
      finishes: HARDWARE_FINISHES
    }
  },
  {
    slug: 'louvre-wingback-armchair',
    category: 'living',
    name_hy: '«Լուվր» Լաունջ Բազկաթոռ',
    name_en: 'Louvre Sculptural Lounge Armchair',
    name_ru: 'Кресло «Лувр» Лаунж',
    subtitle_hy: 'Հյուրասենյակ · Էրգոնոմիկ կոր մեջք և նրբագեղ ձեռագործ կարեր',
    subtitle_en: 'Living Room · Enveloping ergonomic wingback with brass tapered legs',
    subtitle_ru: 'Гостиная · Эргономичная изогнутая спинка и латунные ножки',
    description_hy: 'Ակցենտային բազկաթոռ՝ ստեղծված հարմարավետ ընթերցանության, աշխատասենյակի կամ հյուրասենյակի համար։ Ոսկեգույն լատունե բարակ ոտքերը և բարձր խտության HR միջուկը ապահովում են անթերի տեսք տարիներ շարունակ։',
    description_en: 'Statement accent armchair engineered for effortless lumbar support in lounges, studies, or hotel suites. Tapered champagne brass legs and high-resilience core cushioning keep its crisp sculptural poise.',
    description_ru: 'Акцентное кресло для гостиной, кабинета или премиум-лаунжа. Тонкие ножки из латуни и высокоэластичный наполнитель гарантируют идеальную форму на долгие годы.',
    base_price_amd: 265000,
    lead_days: 10,
    dimensions_summary: '84 × 88 × 94 սմ',
    frame_hy: 'Ամբողջական հաճարենու կարկաս + պողպատե ամրացում',
    frame_en: 'Solid steamed beech core with reinforced steel leg brackets',
    frame_ru: 'Каркас из массива бука со стальным усилением',
    certifications: ['OEKO-TEX Standard 100', 'GREENGUARD Gold', 'FSC Certified'],
    sort_order: 3,
    options: {
      subType: 'armchair',
      colors: [
        { code: 'cognac_caramel', label_hy: 'Կոնյակ Կարամել', label_en: 'Cognac Caramel', label_ru: 'Коньяк Карамель', hex: '#9E582C', swatchAccent: '#6E3B1B', image: '/images/furniture/armchair-louvre-cognac.jpg', priceDelta: 0 },
        { code: 'burgundy_wine', label_hy: 'Թագավորական Բորդո', label_en: 'Deep Burgundy Wine', label_ru: 'Глубокий Бордо', hex: '#6B1F2B', swatchAccent: '#48121B', image: '/images/furniture/armchair-louvre-burgundy.jpg', priceDelta: 0 },
        { code: 'forest_sage', label_hy: 'Ձիթապտղի Կանաչ', label_en: 'Forest Sage Velvet', label_ru: 'Шалфейный Зелёный', hex: '#5D6E59', swatchAccent: '#3F4C3C', image: '/images/furniture/armchair-louvre-sage.jpg', priceDelta: 0 },
        { code: 'charcoal_anthracite', label_hy: 'Անտրացիտ Գրաֆիտ', label_en: 'Charcoal Anthracite', label_ru: 'Графит Антрацит', hex: '#36383D', swatchAccent: '#1E1F23', image: '/images/furniture/armchair-louvre-charcoal.jpg', priceDelta: 10000 }
      ],
      qualities: UPHOLSTERY_QUALITIES.map((q) => ({ ...q, priceDelta: Math.round(q.priceDelta * 0.45) })),
      sizes: [
        { code: 'single_chair', label_hy: 'Մեկ բազկաթոռ (84 սմ)', label_en: 'Single Armchair (84 cm)', label_ru: 'Одно кресло (84 см)', priceDelta: 0 },
        { code: 'with_ottoman', label_hy: 'Բազկաթոռ + Պուֆ (Օտոման)', label_en: 'Armchair + Matching Ottoman', label_ru: 'Кресло + Пуф (Оттоманка)', priceDelta: 75000 },
        { code: 'pair_set', label_hy: 'Զույգ հավաքածու (2 հատ, -5%)', label_en: 'Curated Pair (Set of 2, -5%)', label_ru: 'Пара кресел (2 шт., -5%)', priceDelta: 238000 }
      ],
      finishes: HARDWARE_FINISHES
    }
  },
  {
    slug: 'elegance-fluted-sideboard',
    category: 'living',
    name_hy: '«Էլեգանս» Դիզայներական Կոմոդ',
    name_en: 'Elegance Fluted Marble-Top Sideboard',
    name_ru: 'Комод-Консоль «Элеганс»',
    subtitle_hy: 'Հյուրասենյակ · Ռիֆլավորված ճակատներ, մարմարե սալիկ և Blum',
    subtitle_en: 'Living Room · Fluted doors, honed natural marble top & Blum hardware',
    subtitle_ru: 'Гостиная · Рифлёные фасады, мраморная столешница и Blum',
    description_hy: 'Չորս դռնանի հեղինակային կոմոդ՝ ուղղահայաց ռիֆլավորված ճակատներով, շամպայն լատունե բռնակներով և բնական քարե վերնամասով։ Իդեալական է հյուրասենյակի և ճաշասենյակի համար։',
    description_en: 'Four-door architectural credenza showcasing precision-milled fluted fronts, full-height brushed champagne brass pulls, Austrian Blum soft-close hinges, and a honed natural stone top slab.',
    description_ru: 'Четырёхдверный дизайнерский комод с рифлёными фасадами, латунными ручками, австрийской фурнитурой Blum и столешницей из натурального камня.',
    base_price_amd: 430000,
    lead_days: 15,
    dimensions_summary: '190 × 46 × 80 սմ',
    frame_hy: 'Հացենու/ընկուզենու ճակատներ + բնական քարե սալիկ + Blum',
    frame_en: 'Milled hardwood fronts + honed natural marble slab + Blum hardware',
    frame_ru: 'Фасады из массива + натуральный мрамор + фурнитура Blum',
    certifications: ['Blum Austria Hardware', 'FSC Certified Wood', '0% VOC Lacquer'],
    sort_order: 4,
    options: {
      subType: 'cabinet',
      colors: [
        { code: 'obsidian_black', label_hy: 'Օբսիդիան Մատ Սև', label_en: 'Obsidian Matte Black', label_ru: 'Обсидиан Матовый Чёрный', hex: '#1C1C20', swatchAccent: '#0B0B0D', image: '/images/furniture/sideboard-elegance-obsidian.jpg', priceDelta: 0 },
        { code: 'warm_walnut', label_hy: 'Տաք Ընկուզենի և Տրավերտին', label_en: 'Warm Walnut & Travertine', label_ru: 'Тёплый Орех и Травертин', hex: '#694631', swatchAccent: '#462C1D', image: '/images/furniture/sideboard-elegance-walnut.jpg', priceDelta: 20000 },
        { code: 'pearl_cashmere', label_hy: 'Մարգարտե Քաշմիր', label_en: 'Pearl Cashmere Beige', label_ru: 'Жемчужный Кашемир', hex: '#DDD4C7', swatchAccent: '#B8AD9E', image: '/images/furniture/sideboard-elegance-cashmere.jpg', priceDelta: 15000 },
        { code: 'deep_forest', label_hy: 'Խորը Անտառային Կանաչ', label_en: 'Deep Forest Matte', label_ru: 'Глубокий Лесной Зелёный', hex: '#1F3A32', swatchAccent: '#12241E', image: '/images/furniture/sideboard-elegance-forest.jpg', priceDelta: 20000 }
      ],
      qualities: WOOD_QUALITIES.map((q) => ({ ...q, priceDelta: Math.round(q.priceDelta * 0.8) })),
      sizes: [
        { code: 'compact_150', label_hy: 'Կոմպակտ 3-դռնանի (150 սմ)', label_en: 'Compact 3-Door (150 cm)', label_ru: 'Компактный 3-дверный (150 см)', priceDelta: -55000 },
        { code: 'standard_190', label_hy: 'Ստանդարտ 4-դռնանի (190 սմ)', label_en: 'Standard 4-Door (190 cm)', label_ru: 'Стандарт 4-дверный (190 см)', priceDelta: 0 },
        { code: 'grand_230', label_hy: 'Գրանդ 4-դռնանի + Բար բաժին (230 սմ)', label_en: 'Grand 4-Door + Wine Bar (230 cm)', label_ru: 'Гранд 4-дверный + Бар (230 см)', priceDelta: 135000 }
      ],
      finishes: HARDWARE_FINISHES
    }
  },
  {
    slug: 'nora-marble-coffee-table',
    category: 'living',
    name_hy: '«Նորա» Մարմարե և Փայտյա Սուրճի Սեղան',
    name_en: 'Nora Marble & Timber Coffee Table',
    name_ru: 'Журнальный Столик «Нора» из Мрамора',
    subtitle_hy: 'Հյուրասենյակ · Բնական մարմարե սեղաներես և մինիմալիստական հիմք',
    subtitle_en: 'Living Room · Architectural stone coffee table in 4 luxury finishes',
    subtitle_ru: 'Гостиная · Дизайнерский журнальный столик из натурального камня',
    description_hy: 'Հյուրասենյակի կենտրոնական զարդը՝ պաշտպանված հակաբիծ ծածկույթով բնական մարմարից կամ տրավերտինից և ամուր փայտյա/մետաղյա հիմքով։ Հասանելի է նաև կրկնակի (nesting) հավաքածուով։',
    description_en: 'Sculptural centerpiece coffee table crafted from sealed natural Calacatta marble, travertine, or walnut-framed stone. Available as a standalone centerpiece or curated dual nesting set.',
    description_ru: 'Центральный акцент гостиной — журнальный столик из мрамора Calacatta, травертина или ореха с защитным покрытием от пятен.',
    base_price_amd: 225000,
    lead_days: 10,
    dimensions_summary: '120 × 70 × 38 սմ',
    frame_hy: 'Բնական քարե սալիկ (20 մմ) + փոշեներկված պողպատ կամ փայտ',
    frame_en: '20mm honed natural stone top + solid wood or powder-coated steel base',
    frame_ru: 'Столешница из камня 20 мм + массив дерева или стальное основание',
    certifications: ['Italian Natural Stone', 'Stain-Sealed Coat', 'FSC Timber Base'],
    sort_order: 5,
    options: {
      subType: 'coffee_table',
      colors: [
        { code: 'calacatta_pearl', label_hy: 'Կալակատա Սպիտակ Մարմար', label_en: 'Calacatta Pearl Marble', label_ru: 'Мрамор Калакатта Белый', hex: '#EAE6DF', swatchAccent: '#C9C2B6', image: '/images/furniture/coffee-nora-calacatta.jpg', priceDelta: 0 },
        { code: 'warm_travertine', label_hy: 'Հայկական Տրավերտին', label_en: 'Warm Roman Travertine', label_ru: 'Тёплый Травертин', hex: '#D1BC9C', swatchAccent: '#A68E6C', image: '/images/furniture/coffee-nora-travertine.jpg', priceDelta: 15000 },
        { code: 'american_walnut', label_hy: 'Ամերիկյան Ընկուզենի', label_en: 'Smoked American Walnut', label_ru: 'Американский Орех', hex: '#6A4732', swatchAccent: '#422B1D', image: '/images/furniture/coffee-nora-walnut.jpg', priceDelta: 10000 },
        { code: 'nero_marquina', label_hy: 'Ներո Մարկինա Սև Մարմար', label_en: 'Nero Marquina Black Marble', label_ru: 'Чёрный Мрамор Неро', hex: '#282A30', swatchAccent: '#141519', image: '/images/furniture/coffee-nora-nero.jpg', priceDelta: 30000 }
      ],
      qualities: WOOD_QUALITIES.map((q) => ({ ...q, priceDelta: Math.round(q.priceDelta * 0.45) })),
      sizes: [
        { code: 'round_90', label_hy: 'Կլոր / Օվալ (95 սմ)', label_en: 'Round / Oval (95 cm)', label_ru: 'Круглый / Овал (95 см)', priceDelta: -25000 },
        { code: 'rect_120', label_hy: 'Ուղղանկյուն Ստանդարտ (120 × 70 սմ)', label_en: 'Standard Rectangular (120 × 70 cm)', label_ru: 'Стандарт (120 × 70 см)', priceDelta: 0 },
        { code: 'dual_nesting', label_hy: 'Կրկնակի Հավաքածու (Մեծ + Կողային)', label_en: 'Dual Nesting Set (Main + Side)', label_ru: 'Двойной комплект (Основной + Приставной)', priceDelta: 110000 }
      ],
      finishes: HARDWARE_FINISHES
    }
  },
  {
    slug: 'milano-tv-console',
    category: 'living',
    name_hy: '«Միլանո» TV Պատ և Մեդիա Կոնսոլ',
    name_en: 'Milano Architectural TV Wall & Console',
    name_ru: 'ТВ-Зона и Медиа-Консоль «Милано»',
    subtitle_hy: 'Հյուրասենյակ · Կախովի մեդիա կոնսոլ, թաքնված մալուխներ և LED լուսավորություն',
    subtitle_en: 'Living Room · Floating TV console with concealed cables & warm LED paneling',
    subtitle_ru: 'Гостиная · Подвесная ТВ-тумба со скрытой проводкой и LED-панелями',
    description_hy: 'Ժամանակակից հյուրասենյակի TV գոտու ամբողջական լուծում՝ կախովի կոնսոլով, փայտյա դեկորատիվ սյուներով, թաքնված մալուխային անցքերով և տաք LED լուսավորությամբ։',
    description_en: 'Complete architectural TV wall system combining a minimalist floating console, ribbed hardwood acoustic panels, concealed cable routing, and integrated warm gallery LEDs.',
    description_ru: 'Комплексное решение ТВ-зоны: минималистичная подвесная консоль, деревянные декоративные панели, скрытый кабель-канал и тёплая LED-подсветка.',
    base_price_amd: 495000,
    lead_days: 16,
    dimensions_summary: '240 × 45 × 42 սմ (+ պատի պանելներ)',
    frame_hy: 'Խոնավակայուն MDF + բնական փայտի շպոն/զանգված + Blum Tip-On',
    frame_en: 'Moisture-sealed architectural core + hardwood panels + Blum Tip-On',
    frame_ru: 'Влагостойкий MDF + панели из шпона/массива + Blum Tip-On',
    certifications: ['Blum Tip-On Push-Open', 'Warm LED 3000K', 'Cable-Free Design'],
    sort_order: 6,
    options: {
      subType: 'tv_console',
      colors: [
        { code: 'warm_teak_ivory', label_hy: 'Տաք Տիկ և Ալաբաստեր', label_en: 'Warm Teak & Alabaster', label_ru: 'Тёплый Тик и Алебастр', hex: '#A46A3C', swatchAccent: '#6E4220', image: '/images/furniture/tv-milano-teak.jpg', priceDelta: 0 },
        { code: 'dark_walnut', label_hy: 'Մուգ Ընկուզենի', label_en: 'Espresso Dark Walnut', label_ru: 'Тёмный Орех Эспрессо', hex: '#553827', swatchAccent: '#332015', image: '/images/furniture/tv-milano-walnut.jpg', priceDelta: 20000 },
        { code: 'pearl_cashmere', label_hy: 'Մարգարտե Քաշմիր', label_en: 'Pearl Cashmere Matte', label_ru: 'Жемчужный Кашемир', hex: '#D6CBB9', swatchAccent: '#B0A38F', image: '/images/furniture/tv-milano-cashmere.jpg', priceDelta: 15000 },
        { code: 'graphite_stone', label_hy: 'Գրաֆիտ և Քար', label_en: 'Graphite Slate & Stone', label_ru: 'Графит и Камень', hex: '#3C3F47', swatchAccent: '#23252B', image: '/images/furniture/tv-milano-graphite.jpg', priceDelta: 25000 }
      ],
      qualities: WOOD_QUALITIES.map((q) => ({ ...q, priceDelta: Math.round(q.priceDelta * 0.9) })),
      sizes: [
        { code: 'console_200', label_hy: 'Միայն TV Կոնսոլ (200 սմ)', label_en: 'Floating Console Only (200 cm)', label_ru: 'Только ТВ-тумба (200 см)', priceDelta: -115000 },
        { code: 'console_wall_260', label_hy: 'Կոնսոլ + Դեկորատիվ Պատ (260 սմ)', label_en: 'Console + Accent Wall Panels (260 cm)', label_ru: 'Тумба + Стеновые панели (260 см)', priceDelta: 0 },
        { code: 'full_media_340', label_hy: 'Ամբողջական Մեդիա Պատ + Վիտրինա (340 սմ)', label_en: 'Full Media Wall + Glass Vitrine (340 cm)', label_ru: 'Полная стена + Витрина LED (340 см)', priceDelta: 290000 }
      ],
      finishes: HARDWARE_FINISHES
    }
  },
  {
    slug: 'venice-living-ensemble',
    category: 'living',
    name_hy: '«Վենետիկ» Հյուրասենյակի Լրիվ Հավաքածու',
    name_en: 'Venice Complete Living Room Suite',
    name_ru: 'Полный Комплект Гостиной «Венеция»',
    subtitle_hy: 'Հյուրասենյակ · Անկյունային բազմոց + Չեսթերֆիլդ բազկաթոռ + Փայտյա սեղան',
    subtitle_en: 'Living Room · Curated suite: L-sectional + Chesterfield chair + solid table',
    subtitle_ru: 'Гостиная · Готовый ансамбль: угловой диван + кресло Честерфилд + столик',
    description_hy: 'Դիզայների կողմից ներդաշնակեցված հյուրասենյակի ամբողջական կահավորում՝ մեկ պատվերով և 10% փաթեթային զեղչով։ Ներառում է ընդարձակ անկյունային բազմոց, կաշվե/թավշյա բազկաթոռ և ամուր փայտյա սուրճի սեղան։',
    description_en: 'Designer-curated full living room ensemble offered as a cohesive bespoke package with 10% suite savings: expansive corner sectional, tufted Chesterfield accent armchair, and solid timber coffee table.',
    description_ru: 'Дизайнерский комплект мягкой мебели для гостиной с выгодой 10%: угловой диван, кресло Честерфилд с каретной стяжкой и журнальный стол из массива.',
    base_price_amd: 1490000,
    lead_days: 20,
    dimensions_summary: 'Բազմոց 310×210 + Բազկաթոռ 105 + Սեղան 130 սմ',
    frame_hy: 'Ամբողջական կաղնի և հաճարենի + ձեռագործ կապիտոնե կարեր',
    frame_en: 'Solid oak & beech frames + hand-tufted diamond capitonné upholstery',
    frame_ru: 'Массив дуба и бука + ручная каретная стяжка капитоне',
    certifications: ['Complete Room Suite -10%', 'OEKO-TEX Standard 100', '10-Year Frame'],
    sort_order: 7,
    options: {
      subType: 'living_set',
      colors: [
        { code: 'classic_charcoal_cognac', label_hy: 'Գրաֆիտ և Կոնյակ Կաշի', label_en: 'Charcoal & Saddle Cognac', label_ru: 'Графит и Коньячная Кожа', hex: '#4B3A32', swatchAccent: '#262324', image: '/images/furniture/venice-living-classic.jpg', priceDelta: 0 },
        { code: 'olive_earth', label_hy: 'Ձիթապտղի Կանաչ և Ընկուզենի', label_en: 'Olive Sage & Walnut', label_ru: 'Оливковый и Орех', hex: '#586953', swatchAccent: '#364233', image: '/images/furniture/venice-living-olive.jpg', priceDelta: 30000 },
        { code: 'royal_burgundy', label_hy: 'Թագավորական Բորդո Հավաքածու', label_en: 'Royal Burgundy Ensemble', label_ru: 'Королевский Бордо', hex: '#732A35', swatchAccent: '#47181F', image: '/images/furniture/venice-living-burgundy.jpg', priceDelta: 35000 },
        { code: 'warm_taupe', label_hy: 'Տաք Տաուպ և Քաշմիր', label_en: 'Warm Taupe & Cashmere', label_ru: 'Тёплый Тауп и Кашемир', hex: '#B4A28E', swatchAccent: '#877664', image: '/images/furniture/venice-living-taupe.jpg', priceDelta: 25000 }
      ],
      qualities: UPHOLSTERY_QUALITIES.map((q) => ({ ...q, priceDelta: Math.round(q.priceDelta * 1.5) })),
      sizes: [
        { code: 'suite_standard', label_hy: 'Ստանդարտ Հավաքածու (3 մաս)', label_en: 'Standard 3-Piece Suite', label_ru: 'Стандартный комплект (3 предмета)', priceDelta: 0 },
        { code: 'suite_plus_sideboard', label_hy: 'Պրեմիում Հավաքածու + Կոմոդ (4 մաս)', label_en: 'Grand Suite + Matching Sideboard (4 pcs)', label_ru: 'Премиум комплект + Комод (4 предмета)', priceDelta: 390000 }
      ],
      finishes: HARDWARE_FINISHES
    }
  },

  // ==================== KITCHEN & DINING (ԽՈՀԱՆՈՑ ԵՎ ՃԱՇԱՍԵՆՅԱԿ — 5 MODELS) ====================
  {
    slug: 'royal-kitchen-suite',
    category: 'kitchen',
    name_hy: '«Ռոյալ» Անհատական Խոհանոցային Կահույք',
    name_en: 'Royal Custom Modular Kitchen & Island',
    name_ru: 'Модульная Кухня «Роял» с Островом',
    subtitle_hy: 'Խոհանոց · Ամբողջական անհատական նախագծում, մարմարե կղզյակ և Blum',
    subtitle_en: 'Kitchen · Floor-to-ceiling bespoke cabinetry, waterfall island & soft-close',
    subtitle_ru: 'Кухня · Индивидуальный проект, мраморный остров и фурнитура Blum',
    description_hy: 'Ձեր խոհանոցի ճշգրիտ չափագրմամբ պատրաստվող պրեմիում խոհանոցային համակարգ՝ կենտրոնական մարմարե կղզյակով, ներկառուցված տեխնիկայի պահարաններով, խոնավակայուն կորպուսով և LED աշխատանքային լուսավորությամբ։',
    description_en: 'Custom-measured architectural kitchen suite featuring classic shaker or flat-panel tall cabinetry, a waterfall veined quartz/marble island, moisture-sealed carcass, and under-cabinet LED task lighting.',
    description_ru: 'Премиальная кухня на заказ по точным замерам: высокие шкафы под потолок, остров с мраморной столешницей, влагостойкий корпус и LED-подсветка.',
    base_price_amd: 1850000,
    lead_days: 24,
    dimensions_summary: '4.2 գծ. մետր + Կղզյակ 220 × 100 սմ',
    frame_hy: 'Ավստրիական Egger / Իտալական Fenix ճակատներ + Blum/Hettich + Քարե սեղաներես',
    frame_en: 'Austrian Egger / Italian Fenix fronts + Blum Austria + Stone Countertop',
    frame_ru: 'Фасады Egger / Fenix NTM + фурнитура Blum + каменная столешница',
    certifications: ['Free Yerevan 3D Measure', 'Blum Lifetime Hinges', 'Waterproof Base'],
    sort_order: 8,
    options: {
      subType: 'kitchen_suite',
      colors: [
        { code: 'pearl_white_slate', label_hy: 'Մարգարտե Սպիտակ և Գրաֆիտ Կղզյակ', label_en: 'Pearl White & Slate Island', label_ru: 'Жемчужный Белый и Графит', hex: '#EDEBE6', swatchAccent: '#4B525C', image: '/images/furniture/kitchen-royal-pearl.jpg', priceDelta: 0 },
        { code: 'warm_cashmere', label_hy: 'Տաք Քաշմիր Բեժ', label_en: 'Warm Cashmere Beige', label_ru: 'Тёплый Кашемир Беж', hex: '#D8C6AE', swatchAccent: '#B39B7E', image: '/images/furniture/kitchen-royal-cashmere.jpg', priceDelta: 65000 },
        { code: 'royal_sage', label_hy: 'Թագավորական Ձիթապտղի Կանաչ', label_en: 'Royal Olive Sage Matte', label_ru: 'Королевский Шалфей Мат', hex: '#7A9280', swatchAccent: '#526858', image: '/images/furniture/kitchen-royal-sage.jpg', priceDelta: 85000 },
        { code: 'classic_navy', label_hy: 'Դասական Կապույտ և Սպիտակ Մարմար', label_en: 'Classic Navy & White Marble', label_ru: 'Классический Синий и Мрамор', hex: '#3B5478', swatchAccent: '#233652', image: '/images/furniture/kitchen-royal-navy.jpg', priceDelta: 95000 }
      ],
      qualities: KITCHEN_QUALITIES,
      sizes: [
        { code: 'linear_3m', label_hy: 'Ուղիղ Խոհանոց (3.2 մետր)', label_en: 'Linear Kitchen (3.2 m)', label_ru: 'Прямая кухня (3.2 м)', priceDelta: -360000 },
        { code: 'l_shape_island', label_hy: 'L-ձև Խոհանոց + Կղզյակ (4.2 մ)', label_en: 'L-Shape + Center Island (4.2 m)', label_ru: 'Угловая + Остров (4.2 м)', priceDelta: 0 },
        { code: 'villa_grand_6m', label_hy: 'Առանձնատան Գրանդ Խոհանոց (6.0 մ + Բար)', label_en: 'Grand Villa Kitchen (6.0 m + Bar)', label_ru: 'Гранд Кухня для Виллы (6.0 м)', priceDelta: 780000 }
      ],
      finishes: HARDWARE_FINISHES
    }
  },
  {
    slug: 'verona-modern-kitchen',
    category: 'kitchen',
    name_hy: '«Վերոնա» Մատ և Բնական Փայտյա Խոհանոց',
    name_en: 'Verona Matte & Natural Oak Kitchen',
    name_ru: 'Современная Кухня «Верона» Мат и Дуб',
    subtitle_hy: 'Խոհանոց · Իտալական մինիմալիզմ, բնական փայտի սյուներ և կղզյակ',
    subtitle_en: 'Kitchen · Minimalist handle-less matte facades paired with warm oak grain',
    subtitle_ru: 'Кухня · Итальянский минимализм, шпон дуба и встроенный винный шкаф',
    description_hy: 'Ժամանակակից եվրոպական ճարտարապետությամբ խոհանոց՝ մատ ճակատների և բնական փայտի ներդաշնակ համադրությամբ։ Ներառում է ներկառուցվող սառնարանի և գինու պահարանի բարձր սյուներ ու ընդարձակ կղզյակ։',
    description_en: 'Contemporary Italian-inspired kitchen harmonizing velvety matte cabinetry with tall natural hardwood pantry columns, integrated wine cooler niche, and a sculptural waterfall island.',
    description_ru: 'Современная кухня в итальянском стиле: сочетание матовых фасадов и высоких колонн из натурального дерева, ниша под винный шкаф и остров.',
    base_price_amd: 2150000,
    lead_days: 26,
    dimensions_summary: '4.6 գծ. մետր + Կղզյակ 240 × 95 սմ',
    frame_hy: 'Anti-Fingerprint մատ պանելներ + բնական կաղնու/ընկուզենու շպոն + Blum',
    frame_en: 'Anti-fingerprint matte cabinetry + natural oak/walnut tall columns + Blum',
    frame_ru: 'Матовые фасады Anti-Fingerprint + колонны из дуба/ореха + Blum',
    certifications: ['Anti-Fingerprint Matte', 'Blum Legrabox Austria', 'Free 3D Design'],
    sort_order: 9,
    options: {
      subType: 'kitchen_suite',
      colors: [
        { code: 'graphite_oak', label_hy: 'Գրաֆիտ Մատ և Բնական Կաղնի', label_en: 'Graphite Matte & Natural Oak', label_ru: 'Графит Мат и Натуральный Дуб', hex: '#5A616A', swatchAccent: '#B98C5E', image: '/images/furniture/kitchen-verona-graphite.jpg', priceDelta: 0 },
        { code: 'warm_walnut', label_hy: 'Ամերիկյան Ընկուզենի և Կրեմ', label_en: 'American Walnut & Warm Cream', label_ru: 'Американский Орех и Крем', hex: '#7F5639', swatchAccent: '#4F3320', image: '/images/furniture/kitchen-verona-walnut.jpg', priceDelta: 75000 },
        { code: 'emerald_matte', label_hy: 'Զմրուխտ Մատ և Ոսկեգույն', label_en: 'Deep Emerald Matte & Brass', label_ru: 'Изумруд Мат и Латунь', hex: '#346353', swatchAccent: '#1E3D33', image: '/images/furniture/kitchen-verona-emerald.jpg', priceDelta: 85000 },
        { code: 'champagne_sand', label_hy: 'Շամպայն Ավազագույն', label_en: 'Champagne Sand Matte', label_ru: 'Шампань Песочный Мат', hex: '#CEBEA6', swatchAccent: '#9F8E75', image: '/images/furniture/kitchen-verona-champagne.jpg', priceDelta: 55000 }
      ],
      qualities: KITCHEN_QUALITIES,
      sizes: [
        { code: 'compact_35', label_hy: 'Կոմպակտ L-ձև (3.5 մ)', label_en: 'Compact L-Shape (3.5 m)', label_ru: 'Компактная угловая (3.5 м)', priceDelta: -320000 },
        { code: 'standard_46', label_hy: 'Ստանդարտ + Կղզյակ (4.6 մ)', label_en: 'Standard + Waterfall Island (4.6 m)', label_ru: 'Стандарт + Остров (4.6 м)', priceDelta: 0 },
        { code: 'penthouse_65', label_hy: 'Պենտհաուս Հավաքածու + Գինու պահարան (6.5 մ)', label_en: 'Penthouse Suite + Wine Wall (6.5 m)', label_ru: 'Пентхаус + Винная стена (6.5 м)', priceDelta: 890000 }
      ],
      finishes: HARDWARE_FINISHES
    }
  },
  {
    slug: 'monaco-gloss-kitchen',
    category: 'kitchen',
    name_hy: '«Մոնակո» Խոհանոց և Նախաճաշի Բար-Սեղան',
    name_en: 'Monaco High-Gloss Kitchen & Breakfast Bar',
    name_ru: 'Кухня «Монако» Глянец и Барный Стол',
    subtitle_hy: 'Խոհանոց · Ժամանակակից ստուդիա-բնակարանների և բարձր փայլի սիրահարների համար',
    subtitle_en: 'Kitchen · Sleek acrylic high-gloss cabinetry with frosted glass & bar counter',
    subtitle_ru: 'Кухня · Элегантный глянец, матовое стекло и встроенная барная зона',
    description_hy: 'Կոմպակտ և շքեղ խոհանոցային լուծում՝ ակրիլային բարձր փայլի ճակատներով, ապակյա վերին դռներով և համադրված նախաճաշի բար-սեղանով։ Հրաշալի է ստուդիա բնակարանների համար։',
    description_en: 'Refined architectural studio kitchen pairing mirror-grade Senosan acrylic gloss doors, frosted aluminum-framed upper cabinets, and an integrated dining breakfast bar.',
    description_ru: 'Стильная студийная кухня с акриловыми глянцевыми фасадами Senosan, витринами из матового стекла и интегрированным барным столом.',
    base_price_amd: 1390000,
    lead_days: 20,
    dimensions_summary: '3.6 գծ. մետր + Բար-Սեղան 180 × 80 սմ',
    frame_hy: 'Senosan (Ավստրիա) ակրիլային փայլ + ալյումինե շրջանակ + Blum',
    frame_en: 'Austrian Senosan scratch-proof acrylic gloss + aluminum glass frames + Blum',
    frame_ru: 'Акриловый глянец Senosan (Австрия) + алюминиевые рамки + Blum',
    certifications: ['Senosan Austria Gloss', 'Moisture-Proof Core', 'Blum Soft-Close'],
    sort_order: 10,
    options: {
      subType: 'kitchen_suite',
      colors: [
        { code: 'titanium_gloss', label_hy: 'Տիտան Մոխրագույն Փայլ', label_en: 'Titanium Grey High-Gloss', label_ru: 'Титан Серый Глянец', hex: '#70747A', swatchAccent: '#484B50', image: '/images/furniture/kitchen-monaco-titanium.jpg', priceDelta: 0 },
        { code: 'ivory_pearl', label_hy: 'Փղոսկր Մարգարտե Փայլ', label_en: 'Ivory Pearl Gloss', label_ru: 'Слоновая Кость Глянец', hex: '#DFD5C5', swatchAccent: '#B8AC99', image: '/images/furniture/kitchen-monaco-ivory.jpg', priceDelta: 30000 },
        { code: 'espresso_bronze', label_hy: 'Էսպրեսսո Բրոնզ', label_en: 'Espresso Bronze Gloss', label_ru: 'Эспрессо Бронза', hex: '#634737', swatchAccent: '#3D2A20', image: '/images/furniture/kitchen-monaco-espresso.jpg', priceDelta: 45000 },
        { code: 'sage_olive', label_hy: 'Ձիթապտղի Սատին', label_en: 'Olive Satin Lacquer', label_ru: 'Оливковый Сатин', hex: '#5D6E5B', swatchAccent: '#3E4B3C', image: '/images/furniture/kitchen-monaco-olive.jpg', priceDelta: 45000 }
      ],
      qualities: KITCHEN_QUALITIES.map((q) => ({ ...q, priceDelta: Math.round(q.priceDelta * 0.8) })),
      sizes: [
        { code: 'studio_30', label_hy: 'Ստուդիա (3.0 մ առանց բարի)', label_en: 'Studio Wall Only (3.0 m)', label_ru: 'Студия без бара (3.0 м)', priceDelta: -210000 },
        { code: 'studio_bar_36', label_hy: 'Խոհանոց + Բար-Սեղան (3.6 մ)', label_en: 'Kitchen + Breakfast Bar (3.6 m)', label_ru: 'Кухня + Барный стол (3.6 м)', priceDelta: 0 },
        { code: 'extended_48', label_hy: 'Ընդլայնված + 4 Բարի Աթոռ (4.8 մ)', label_en: 'Extended + 4 Bar Stools (4.8 m)', label_ru: 'Расширенная + 4 барных стула (4.8 м)', priceDelta: 420000 }
      ],
      finishes: HARDWARE_FINISHES
    }
  },
  {
    slug: 'garni-hardwood-dining-table',
    category: 'kitchen',
    name_hy: '«Գառնի» Փայտյա Ճաշասեղան',
    name_en: 'Garni Fluted Hardwood Dining Table',
    name_ru: 'Обеденный Стол «Гарни»',
    subtitle_hy: 'Խոհանոց և Ճաշասենյակ · Քանդակագործական սյունաձև ոտքեր և փայտի 4 երանգ',
    subtitle_en: 'Kitchen & Dining · Architectural twin fluted pedestals in 4 timber finishes',
    subtitle_ru: 'Кухня и Столовая · Архитектурные рифлёные опоры и 4 оттенка массива',
    description_hy: 'Հայկական դասական սյունաշարերից ոգեշնչված հեղինակային ճաշասեղան՝ հաստ թեք եզրագծով սեղաներեսով և լատունե օղակներով զարդարված կրկնակի սյունաձև հենարաններով։ Պաշտպանված է ջրակայուն էկո-յուղով։',
    description_en: 'Inspired by classical Armenian fluted stone columns, the Garni dining table pairs a sculptural beveled tabletop with twin fluted solid timber pedestals anchored in brushed brass collars.',
    description_ru: 'Вдохновлённый классическими колоннами, стол «Гарни» сочетает массивную столешницу со скошенным краем и парные рифлёные опоры с латунными кольцами.',
    base_price_amd: 480000,
    lead_days: 18,
    dimensions_summary: '220 × 105 × 76 սմ (8 անձ)',
    frame_hy: 'Կամերային չորացման բնական փայտ + պողպատե ներքին կայունացուցիչ',
    frame_en: 'Kiln-dried solid timber with concealed anti-warp steel channels',
    frame_ru: 'Древесина камерной сушки со скрытым стальным стабилизатором',
    certifications: ['FSC Sustainable Timber', '0% VOC Bio-Oil', 'GREENGUARD Gold'],
    sort_order: 11,
    options: {
      subType: 'dining_table',
      colors: [
        { code: 'american_walnut', label_hy: 'Ամերիկյան Ընկուզենի', label_en: 'American Dark Walnut', label_ru: 'Американский Орех', hex: '#4E3426', swatchAccent: '#2E1D14', image: '/images/furniture/table-garni-walnut.jpg', priceDelta: 0 },
        { code: 'caucasian_oak', label_hy: 'Բնական Կովկասյան Կաղնի', label_en: 'Natural Caucasian Oak', label_ru: 'Натуральный Кавказский Дуб', hex: '#C4A47C', swatchAccent: '#9A7C55', image: '/images/furniture/table-garni-oak.jpg', priceDelta: 0 },
        { code: 'smoked_ebony', label_hy: 'Ծխեցված Սև Հացենի', label_en: 'Smoked Ebony Ash', label_ru: 'Копчёный Чёрный Ясень', hex: '#222123', swatchAccent: '#101012', image: '/images/furniture/table-garni-ebony.jpg', priceDelta: 25000 },
        { code: 'warm_honey_teak', label_hy: 'Մեղրագույն Տիկ', label_en: 'Warm Honey Teak', label_ru: 'Медовый Тик', hex: '#A66B37', swatchAccent: '#784A21', image: '/images/furniture/table-garni-honey.jpg', priceDelta: 15000 }
      ],
      qualities: WOOD_QUALITIES,
      sizes: [
        { code: '6_seater', label_hy: '6 անձի համար (180 × 95 սմ)', label_en: '6-Seater (180 × 95 cm)', label_ru: 'На 6 персон (180 × 95 см)', priceDelta: -65000 },
        { code: '8_seater', label_hy: '8 անձի համար (220 × 105 սմ)', label_en: '8-Seater (220 × 105 cm)', label_ru: 'На 8 персон (220 × 105 см)', priceDelta: 0 },
        { code: '10_seater', label_hy: '10-12 անձի համար (280 × 110 սմ)', label_en: '10-12 Seater Grand (280 × 110 cm)', label_ru: 'На 10-12 персон (280 × 110 см)', priceDelta: 165000 }
      ],
      finishes: HARDWARE_FINISHES
    }
  },
  {
    slug: 'palazzo-dining-bar-set',
    category: 'kitchen',
    name_hy: '«Պալացցո» Բարի Աթոռներ և Ճաշասենյակի Հավաքածու',
    name_en: 'Palazzo Kitchen Bar Stools & Velvet Dining Set',
    name_ru: 'Барные Стулья и Обеденная Группа «Палаццо»',
    subtitle_hy: 'Խոհանոց և Ճաշասենյակ · Կղզյակի բարի աթոռներ և փափուկ թավշյա ճաշասենյակի աթոռներ',
    subtitle_en: 'Kitchen & Dining · Coordinated solid-wood bar stools & EasyClean velvet dining chairs',
    subtitle_ru: 'Кухня и Столовая · Комплект барных стульев и обеденных кресел с обивкой EasyClean',
    description_hy: 'Խոհանոց-ճաշասենյակի համար նախատեսված ներդաշնակ նստատեղերի հավաքածու՝ EasyClean հակաբիծ թավշով պատված էրգոնոմիկ ճաշասենյակի աթոռներով և ամուր փայտյա-մետաղական բարի աթոռներով։',
    description_en: 'Coordinated kitchen and dining seating tailored with stain-shielded EasyClean velvet dining chairs and kiln-dried hardwood counter bar stools with powder-coated steel frames.',
    description_ru: 'Единая коллекция посадочных мест для кухни-столовой: обеденные кресла в ткани EasyClean с защитой от пятен и прочные барные стулья для острова.',
    base_price_amd: 320000,
    lead_days: 12,
    dimensions_summary: 'Բարի աթոռ 65/75 սմ · Ճաշասենյակի աթոռ 54 × 58 × 84 սմ',
    frame_hy: 'Ամբողջական հաճարենի / պողպատե եռակցված կարկաս + EasyClean գործվածք',
    frame_en: 'Solid beech / welded steel architectural frame + EasyClean stain-proof fabric',
    frame_ru: 'Массив бука / сварной стальной каркас + ткань EasyClean',
    certifications: ['EasyClean Stain-Proof', 'Heavy-Duty 140 kg', 'OEKO-TEX 100'],
    sort_order: 12,
    options: {
      subType: 'dining_chairs',
      colors: [
        { code: 'smoked_charcoal', label_hy: 'Ծխեցված Գրաֆիտ Թավիշ', label_en: 'Smoked Charcoal Velvet', label_ru: 'Дымчатый Графит Бархат', hex: '#494C52', swatchAccent: '#2B2D32', image: '/images/furniture/barstool-palazzo-charcoal.jpg', priceDelta: 0 },
        { code: 'cognac_walnut', label_hy: 'Կոնյակ և Ընկուզենի', label_en: 'Cognac & Warm Walnut', label_ru: 'Коньяк и Тёплый Орех', hex: '#9E613A', swatchAccent: '#693E22', image: '/images/furniture/barstool-palazzo-cognac.jpg', priceDelta: 15000 },
        { code: 'royal_navy', label_hy: 'Թագավորական Կապույտ', label_en: 'Royal Navy Velvet', label_ru: 'Королевский Синий', hex: '#2F486E', swatchAccent: '#1B2D47', image: '/images/furniture/barstool-palazzo-navy.jpg', priceDelta: 15000 },
        { code: 'emerald_velvet', label_hy: 'Զմրուխտյա Կանաչ', label_en: 'Emerald Green Velvet', label_ru: 'Изумрудный Бархат', hex: '#275946', swatchAccent: '#16382B', image: '/images/furniture/barstool-palazzo-emerald.jpg', priceDelta: 15000 }
      ],
      qualities: UPHOLSTERY_QUALITIES.map((q) => ({ ...q, priceDelta: Math.round(q.priceDelta * 0.5) })),
      sizes: [
        { code: 'bar_stools_3', label_hy: '3 Բարի Աթոռ (Կղզյակի համար)', label_en: 'Set of 3 Kitchen Bar Stools', label_ru: '3 барных стула для острова', priceDelta: -95000 },
        { code: 'dining_6', label_hy: '6 Ճաշասենյակի Աթոռ (Հավաքածու)', label_en: 'Set of 6 Velvet Dining Chairs', label_ru: 'Комплект из 6 обеденных стульев', priceDelta: 0 },
        { code: 'full_6_plus_3', label_hy: 'Լրիվ Հավաքածու (6 Ճաշի + 3 Բարի Աթոռ)', label_en: 'Complete Set (6 Dining + 3 Bar Stools)', label_ru: 'Полный комплект (6 обеденных + 3 барных)', priceDelta: 195000 }
      ],
      finishes: HARDWARE_FINISHES
    }
  },

  // ==================== BEDROOM (ՆՆՋԱՍԵՆՅԱԿ — 1 FLAGSHIP MODEL) ====================
  {
    slug: 'imperial-channeled-bed',
    category: 'bedroom',
    name_hy: '«Իմպերիալ» Փափուկ Մահճակալ',
    name_en: 'Imperial Channeled Luxury Bed',
    name_ru: 'Кровать «Империал» Люкс',
    subtitle_hy: 'Ննջասենյակ · Ուղղահայաց գծավոր բարձր գլխամաս և լատունե եզրագիծ',
    subtitle_en: 'Bedroom · Vertical-channeled tall headboard with brushed gold trim',
    subtitle_ru: 'Спальня · Высокое изголовье с вертикальной стёжкой и латунным кантом',
    description_hy: 'Հյուրանոցային 5-աստղանի դասի մահճակալ՝ ձայնամեկուսիչ բարձր փափուկ գլխամասով, օրթոպեդիկ փայտյա ցանցով և ցանկության դեպքում՝ գազային բարձրացման պահոցային մեխանիզմով։',
    description_en: 'Five-star suite caliber upholstered bed featuring an acoustic padded vertical-channeled headboard, solid orthopedic birch slat platform, and optional German pneumatic under-bed storage lift.',
    description_ru: 'Кровать уровня пятизвёздочного люкса с мягким высоким изголовьем, ортопедическим основанием и опциональным подъёмным механизмом для хранения.',
    base_price_amd: 520000,
    lead_days: 16,
    dimensions_summary: '180 × 200 սմ (գլխամասը՝ 142 սմ)',
    frame_hy: 'Մետաղական օրթոպեդիկ շրջանակ + հաճարենու լամելներ',
    frame_en: 'Reinforced steel orthopedic frame with flexed beech slats',
    frame_ru: 'Усиленная стальная рама с буковыми ламелями',
    certifications: ['OEKO-TEX Standard 100', 'GREENGUARD Gold', 'Orthopedic Support'],
    sort_order: 13,
    options: {
      subType: 'bed',
      colors: [
        { code: 'alabaster_ivory', label_hy: 'Ալաբաստեր Փղոսկր', label_en: 'Alabaster Ivory Bouclé', label_ru: 'Алебастр Слоновая Кость', hex: '#EAE4DA', swatchAccent: '#D2C8B8', image: '/images/furniture/bed-imperial-ivory.jpg', priceDelta: 0 },
        { code: 'midnight_graphite', label_hy: 'Կեսգիշերային Գրաֆիտ', label_en: 'Midnight Graphite Velvet', label_ru: 'Полуночный Графит', hex: '#2F323A', swatchAccent: '#1A1C21', image: '/images/furniture/bed-imperial-graphite.jpg', priceDelta: 0 },
        { code: 'dusty_rose', label_hy: 'Մոխրագույն Վարդագույն', label_en: 'Dusty Rose Velvet', label_ru: 'Пыльная Роза', hex: '#B98D8B', swatchAccent: '#8F6462', image: '/images/furniture/bed-imperial-rose.jpg', priceDelta: 15000 },
        { code: 'royal_navy', label_hy: 'Թագավորական Կապույտ', label_en: 'Royal Navy Velvet', label_ru: 'Королевский Синий', hex: '#1F314D', swatchAccent: '#121E30', image: '/images/furniture/bed-imperial-navy.jpg', priceDelta: 15000 }
      ],
      qualities: UPHOLSTERY_QUALITIES.map((q) => ({ ...q, priceDelta: Math.round(q.priceDelta * 0.85) })),
      sizes: [
        { code: 'queen_160', label_hy: 'Queen 160 × 200 սմ', label_en: 'Queen 160 × 200 cm', label_ru: 'Queen 160 × 200 см', priceDelta: -45000 },
        { code: 'king_180', label_hy: 'King 180 × 200 սմ', label_en: 'King 180 × 200 cm', label_ru: 'King 180 × 200 см', priceDelta: 0 },
        { code: 'king_storage', label_hy: 'King 180 × 200 + Պահոցային մեխանիզմ', label_en: 'King 180 × 200 + Lift Storage', label_ru: 'King 180 × 200 + Подъёмный короб', priceDelta: 95000 },
        { code: 'super_king_200', label_hy: 'Super King 200 × 200 սմ', label_en: 'Super King 200 × 200 cm', label_ru: 'Super King 200 × 200 см', priceDelta: 120000 }
      ],
      finishes: HARDWARE_FINISHES
    }
  }
];

export async function seedDatabase() {
  const db = getDb();

  // 1. Seed initial admin user if missing
  const existingAdmin = await db.queryOne('SELECT id FROM users WHERE email = ?', [config.adminEmail]);
  if (!existingAdmin) {
    const hash = hashPassword(config.adminPassword);
    await db.execute(
      `INSERT INTO users (full_name, email, phone, password_hash, role, created_at)
       VALUES (?, ?, ?, ?, 'admin', ?)`,
      [config.adminName, config.adminEmail, '+374 10 000000', hash, nowTimestamp()]
    );
  }

  // 2. Upsert all 13 catalog products
  const upsertSql = `
    INSERT INTO products (
      slug, category, name_hy, name_en, name_ru,
      subtitle_hy, subtitle_en, subtitle_ru,
      description_hy, description_en, description_ru,
      base_price_amd, lead_days, dimensions_summary,
      frame_hy, frame_en, frame_ru,
      certifications_json, options_json, active, sort_order
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
    ON CONFLICT(slug) DO UPDATE SET
      category = excluded.category,
      name_hy = excluded.name_hy,
      name_en = excluded.name_en,
      name_ru = excluded.name_ru,
      subtitle_hy = excluded.subtitle_hy,
      subtitle_en = excluded.subtitle_en,
      subtitle_ru = excluded.subtitle_ru,
      description_hy = excluded.description_hy,
      description_en = excluded.description_en,
      description_ru = excluded.description_ru,
      base_price_amd = excluded.base_price_amd,
      lead_days = excluded.lead_days,
      dimensions_summary = excluded.dimensions_summary,
      frame_hy = excluded.frame_hy,
      frame_en = excluded.frame_en,
      frame_ru = excluded.frame_ru,
      certifications_json = excluded.certifications_json,
      options_json = excluded.options_json,
      sort_order = excluded.sort_order
  `;

  for (const p of CATALOG_PRODUCTS) {
    await db.execute(upsertSql, [
      p.slug,
      p.category,
      p.name_hy,
      p.name_en,
      p.name_ru,
      p.subtitle_hy,
      p.subtitle_en,
      p.subtitle_ru,
      p.description_hy,
      p.description_en,
      p.description_ru,
      p.base_price_amd,
      p.lead_days,
      p.dimensions_summary,
      p.frame_hy,
      p.frame_en,
      p.frame_ru,
      JSON.stringify(p.certifications),
      JSON.stringify(p.options),
      p.sort_order
    ]);
  }
}
