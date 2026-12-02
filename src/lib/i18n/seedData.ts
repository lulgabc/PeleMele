import type { Locale } from './types';

export interface SeedEventTemplate {
  title: string;
  location?: string;
  notes?: string;
}

export interface SeedTemplate {
  familyName: string;
  members: {
    dad: string;
    mom: string;
    dou: string;
    guo: string;
  };
  events: [
    SeedEventTemplate,
    SeedEventTemplate,
    SeedEventTemplate,
    SeedEventTemplate,
    SeedEventTemplate,
    SeedEventTemplate,
    SeedEventTemplate,
    SeedEventTemplate,
    SeedEventTemplate,
    SeedEventTemplate,
    SeedEventTemplate,
    SeedEventTemplate,
  ];
}

export const SEED_TEMPLATES: Record<Locale, SeedTemplate> = {
  zh: {
    familyName: '小满一家',
    members: { dad: '阿哲', mom: '小满', dou: '豆豆', guo: '果果' },
    events: [
      { title: '电影夜 · 客厅', notes: '爆米花 + 豆豆选的动画片。' },
      { title: '豆豆 · 游泳课', location: '社区泳池' },
      { title: '溪边露营', location: '青岚溪谷', notes: '带帐篷、防蚊液和豆豆的望远镜。' },
      { title: '外婆生日午餐', location: '外婆家', notes: '订一个少糖的草莓蛋糕。' },
      { title: '果果 · 牙医复查', location: '微笑牙科' },
      { title: '朋友家晚餐', location: '阿林家', notes: '带一瓶气泡水和果果的备用衣服。' },
      { title: '豆豆 · 足球友谊赛', location: '滨河球场' },
      { title: '同学生日会', location: '小鹿亲子空间' },
      { title: '植物园野餐', location: '南门大草坪', notes: '带野餐垫和泡泡机。' },
      { title: '海边小长假', location: '阿那亚', notes: '订两晚民宿，看日出。' },
      { title: '妈妈生日', location: '家里', notes: '果果负责插蜡烛，豆豆负责藏礼物。' },
      { title: '豆豆 · 家长会', location: '豆豆学校' },
    ],
  },
  en: {
    familyName: 'The Millers',
    members: { dad: 'Sam', mom: 'Maya', dou: 'Leo', guo: 'Milo' },
    events: [
      { title: 'Movie Night · Living Room', notes: 'Popcorn + Leo’s animated pick.' },
      { title: 'Leo · Swim Lesson', location: 'Community Pool' },
      { title: 'Riverside Camping', location: 'Green Valley Creek', notes: 'Tent, bug spray, and Leo’s binoculars.' },
      { title: "Grandma's Birthday Lunch", location: "Grandma's House", notes: 'Order a lightly sweet strawberry cake.' },
      { title: 'Milo · Dentist Checkup', location: 'Smile Dental' },
      { title: 'Dinner at Friends’', location: 'Alex & Mia’s', notes: 'Bring sparkling water and spare clothes for Milo.' },
      { title: 'Leo · Friendly Soccer Match', location: 'Riverbank Field' },
      { title: "Classmate's Birthday Party", location: 'Little Deer Playspace' },
      { title: 'Botanical Garden Picnic', location: 'South Gate Lawn', notes: 'Picnic blanket and bubble machine.' },
      { title: 'Seaside Mini-Break', location: 'Cape Cove', notes: 'Book two nights and catch the sunrise.' },
      { title: "Mom's Birthday", location: 'Home', notes: 'Milo places candles, Leo hides the gift.' },
      { title: 'Leo · Parent-Teacher Evening', location: 'Oakwood School' },
    ],
  },
  fr: {
    familyName: 'Famille Martin',
    members: { dad: 'Thomas', mom: 'Claire', dou: 'Léo', guo: 'Milo' },
    events: [
      { title: 'Ciné maison · Salon', notes: 'Pop-corn et dessin animé choisi par Léo.' },
      { title: 'Léo · Cours de natation', location: 'Piscine municipale' },
      { title: 'Camping au bord de l’eau', location: 'Vallée Claire', notes: 'Tente, anti-moustiques et jumelles de Léo.' },
      { title: 'Déjeuner anniversaire Mamie', location: 'Chez Mamie', notes: 'Commander un fraisier peu sucré.' },
      { title: 'Milo · Dentiste', location: 'Cabinet Sourire' },
      { title: 'Dîner chez des amis', location: 'Chez Camille', notes: 'Apporter de l’eau pétillante et un change.' },
      { title: 'Léo · Match de foot', location: 'Terrain du Quai' },
      { title: 'Anniversaire d’un copain', location: 'Atelier Petit Cerf' },
      { title: 'Pique-nique au jardin', location: 'Pelouse Sud', notes: 'Nappe de pique-nique et machine à bulles.' },
      { title: 'Escapade à la mer', location: 'Baie Bleue', notes: 'Deux nuits en maison d’hôtes face au lever.' },
      { title: 'Anniversaire de Maman', location: 'À la maison', notes: 'Milo met les bougies, Léo cache le cadeau.' },
      { title: 'Léo · Réunion parents', location: 'École des Chênes' },
    ],
  },
  es: {
    familyName: 'Familia Vega',
    members: { dad: 'Mateo', mom: 'Lucía', dou: 'Leo', guo: 'Gael' },
    events: [
      { title: 'Noche de cine · Salón', notes: 'Palomitas y película elegida por Leo.' },
      { title: 'Leo · Natación', location: 'Piscina municipal' },
      { title: 'Acampada junto al río', location: 'Valle Verde', notes: 'Tienda, repelente y los prismáticos de Leo.' },
      { title: 'Comida cumple de la abuela', location: 'Casa de la abuela', notes: 'Encargar tarta de fresas suave.' },
      { title: 'Gael · Revisión dentista', location: 'Clínica Sonrisa' },
      { title: 'Cena con amigos', location: 'Casa de Marcos', notes: 'Llevar agua con gas y muda para Gael.' },
      { title: 'Leo · Partido de fútbol', location: 'Campo del Río' },
      { title: 'Cumpleaños de clase', location: 'Espacio Ciervo' },
      { title: 'Picnic en el botánico', location: 'Pradera Sur', notes: 'Manta de picnic y pompero.' },
      { title: 'Escapada a la costa', location: 'Playa Brisa', notes: 'Dos noches en casita rural y amanecer.' },
      { title: 'Cumpleaños de Mamá', location: 'En casa', notes: 'Gael pone las velas, Leo esconde el regalo.' },
      { title: 'Leo · Reunión escolar', location: 'Colegio Roble' },
    ],
  },
  it: {
    familyName: 'Famiglia Rossi',
    members: { dad: 'Marco', mom: 'Elena', dou: 'Leo', guo: 'Timo' },
    events: [
      { title: 'Serata cinema · Salotto', notes: 'Popcorn e cartone scelto da Leo.' },
      { title: 'Leo · Nuoto', location: 'Piscina comunale' },
      { title: 'Campeggio sul fiume', location: 'Valle Verde', notes: 'Tenda, spray e binocolo di Leo.' },
      { title: 'Pranzo compleanno Nonna', location: 'Dalla Nonna', notes: 'Ordinare torta alle fragole leggera.' },
      { title: 'Timo · Controllo dentista', location: 'Studio Sorriso' },
      { title: 'Cena da amici', location: 'Da Giulia', notes: 'Portare acqua frizzante e cambio per Timo.' },
      { title: 'Leo · Partita di calcio', location: 'Campo Lungofiume' },
      { title: 'Festa di compleanno', location: 'Spazio Cerbiatto' },
      { title: 'Picnic all’orto botanico', location: 'Prato Sud', notes: 'Telo da picnic e bolle di sapone.' },
      { title: 'Weekend al mare', location: 'Baia Chiara', notes: 'Due notti in B&B a vedere l’alba.' },
      { title: 'Compleanno della Mamma', location: 'A casa', notes: 'Timo mette le candeline, Leo nasconde il regalo.' },
      { title: 'Leo · Colloquio scuola', location: 'Scuola Quercia' },
    ],
  },
  de: {
    familyName: 'Familie Weber',
    members: { dad: 'Jonas', mom: 'Lena', dou: 'Leo', guo: 'Milo' },
    events: [
      { title: 'Filmabend · Wohnzimmer', notes: 'Popcorn + Leos Wunschfilm.' },
      { title: 'Leo · Schwimmkurs', location: 'Stadtbad' },
      { title: 'Camping am Bach', location: 'Grünes Tal', notes: 'Zelt, Mückenspray und Leos Fernglas.' },
      { title: 'Omas Geburtstagsessen', location: 'Bei Oma', notes: 'Leichten Erdbeerkuchen bestellen.' },
      { title: 'Milo · Zahnarzt', location: 'Zahnarztpraxis' },
      { title: 'Abendessen bei Freunden', location: 'Bei Max', notes: 'Sprudelwasser und Wechselkleidung einpacken.' },
      { title: 'Leo · Fußballspiel', location: 'Uferplatz' },
      { title: 'Kindergeburtstag', location: 'Spielhaus Reh' },
      { title: 'Picknick im Botanischen Garten', location: 'Südwiese', notes: 'Picknickdecke und Seifenblasen.' },
      { title: 'Kurzurlaub am Meer', location: 'Ostseebucht', notes: 'Zwei Nächte im Ferienhaus, Sonnenaufgang.' },
      { title: 'Mamas Geburtstag', location: 'Zuhause', notes: 'Milo steckt die Kerzen, Leo versteckt das Geschenk.' },
      { title: 'Leo · Elternabend', location: 'Eichenschule' },
    ],
  },
  ja: {
    familyName: 'たかはし家',
    members: { dad: 'けんじ', mom: 'あおい', dou: 'そうた', guo: 'みのり' },
    events: [
      { title: 'おうち映画ナイト', notes: 'ポップコーン＋そうたが選んだアニメ。' },
      { title: 'そうた · スイミング', location: '市民プール' },
      { title: '川辺キャンプ', location: '緑の渓谷', notes: 'テント、虫よけ、そうたの双眼鏡。' },
      { title: 'おばあちゃんの誕生日ランチ', location: 'おばあちゃんの家', notes: '甘さ控えめの苺ケーキを予約。' },
      { title: 'みのり · 歯医者さん', location: 'スマイル歯科' },
      { title: 'お友達のおうちで夕食', location: 'さとう家', notes: '炭酸水とみのりの着替えを持参。' },
      { title: 'そうた · サッカー交流戦', location: '川沿いグラウンド' },
      { title: 'お友達の誕生日会', location: 'こじかキッズスペース' },
      { title: '植物園ピクニック', location: '南門芝生広場', notes: 'レジャーシートとシャボン玉。' },
      { title: '海辺のプチ旅行', location: '白浜ビーチ', notes: '民宿に2泊して朝日を見る。' },
      { title: 'ママの誕生日', location: 'おうち', notes: 'みのりがろうそく担当、そうたがプレゼント隠し。' },
      { title: 'そうた · 保護者会', location: 'そうたの学校' },
    ],
  },
};
