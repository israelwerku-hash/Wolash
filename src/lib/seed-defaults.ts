import { ItemCategory } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export const DEFAULT_READINGS = [
  {
    dayNumber: 1,
    reference: "Psalm 23:1-4 (WEB)",
    title: "Beside Still Waters",
    passageText:
      "Yahweh is my shepherd; I shall lack nothing. He makes me lie down in green pastures. He leads me beside still waters. He restores my soul. He guides me in the paths of righteousness for his name's sake. Even though I walk through the valley of the shadow of death, I will fear no evil, for you are with me. Your rod and your staff, they comfort me.",
    reflectionPrompt: "Where in your week do you most need God to restore your soul?",
  },
  {
    dayNumber: 2,
    reference: "Ecclesiastes 4:9-10, 12 (WEB)",
    title: "Two Are Better Than One",
    passageText:
      "Two are better than one, because they have a good reward for their labor. For if they fall, the one will lift up his fellow; but woe to him who is alone when he falls, and doesn't have another to lift him up. If a man prevails against one who is alone, two shall withstand him; and a threefold cord is not quickly broken.",
    reflectionPrompt: "How can you lift up or encourage your partner today?",
  },
  {
    dayNumber: 3,
    reference: "Proverbs 3:5-6 (WEB)",
    title: "Trust With All Your Heart",
    passageText:
      "Trust in Yahweh with all your heart, and don't lean on your own understanding. In all your ways acknowledge him, and he will make your paths straight.",
    reflectionPrompt: "What decision are you tempted to overthink instead of entrusting to God?",
  },
  {
    dayNumber: 4,
    reference: "Matthew 6:26, 33-34 (WEB)",
    title: "Consider the Birds of the Sky",
    passageText:
      "See the birds of the sky, that they don't sow, neither do they reap, nor gather into barns. Your heavenly Father feeds them. Aren't you of much more value than they? But seek first God's Kingdom and his righteousness; and all these things will be given to you as well. Therefore don't be anxious for tomorrow, for tomorrow will be anxious for itself.",
    reflectionPrompt: "What worry about tomorrow can you set down right now?",
  },
  {
    dayNumber: 5,
    reference: "Philippians 4:6-7 (WEB)",
    title: "Peace That Guards Your Heart",
    passageText:
      "In nothing be anxious, but in everything, by prayer and petition with thanksgiving, let your requests be made known to God. And the peace of God, which surpasses all understanding, will guard your hearts and your thoughts in Christ Jesus.",
    reflectionPrompt: "Name one thing you are thankful for and one prayer request today.",
  },
  {
    dayNumber: 6,
    reference: "Colossians 3:12-14 (WEB)",
    title: "Clothed With Compassion",
    passageText:
      "Put on therefore, as God's chosen ones, holy and beloved, a heart of compassion, kindness, lowliness, humility, and perseverance; bearing with one another, and forgiving each other, if any man has a complaint against any; even as Christ forgave you, so you also do. Above all these things, walk in love, which is the bond of perfection.",
    reflectionPrompt: "Which of these—kindness, humility, or patience—do you want to practice today?",
  },
  {
    dayNumber: 7,
    reference: "1 John 4:7-11 (WEB)",
    title: "Beloved, Let Us Love",
    passageText:
      "Beloved, let us love one another, for love is of God; and everyone who loves has been born of God and knows God. He who doesn't love doesn't know God, for God is love. Beloved, if God loved us in this way, we also ought to love one another.",
    reflectionPrompt: "What is one small, concrete way you can show love to someone today?",
  },
];

export const DEFAULT_SHOP_ITEMS = [
  {
    id: "hat-sprout",
    name: "Olive Sprout",
    category: ItemCategory.HAT,
    costCoins: 30,
    isPro: false,
    assetKey: "sprout",
  },
  {
    id: "hat-shepherd",
    name: "Shepherd Cap",
    category: ItemCategory.HAT,
    costCoins: 50,
    isPro: false,
    assetKey: "shepherd",
  },
  {
    id: "hat-halo",
    name: "Golden Halo",
    category: ItemCategory.HAT,
    costCoins: 70,
    isPro: false,
    assetKey: "halo",
  },
  {
    id: "bg-meadow",
    name: "Quiet Meadow",
    category: ItemCategory.BACKGROUND,
    costCoins: 40,
    isPro: false,
    assetKey: "meadow",
  },
  {
    id: "bg-sunrise",
    name: "Morning Sunrise",
    category: ItemCategory.BACKGROUND,
    costCoins: 60,
    isPro: false,
    assetKey: "sunrise",
  },
  {
    id: "bg-starry",
    name: "Starry Night",
    category: ItemCategory.BACKGROUND,
    costCoins: 80,
    isPro: false,
    assetKey: "starry",
  },
  {
    id: "pro-crown",
    name: "Crown of Peace",
    category: ItemCategory.HAT,
    costCoins: 0,
    isPro: true,
    assetKey: "crown",
  },
  {
    id: "pro-stained-glass",
    name: "Cathedral Light",
    category: ItemCategory.BACKGROUND,
    costCoins: 0,
    isPro: true,
    assetKey: "stained-glass",
  },
];

export async function ensureSeedDefaults() {
  const [readingCount, itemCount] = await Promise.all([
    prisma.dailyReading.count(),
    prisma.shopItem.count(),
  ]);

  if (readingCount < DEFAULT_READINGS.length) {
    for (const reading of DEFAULT_READINGS) {
      await prisma.dailyReading.upsert({
        where: { dayNumber: reading.dayNumber },
        update: reading,
        create: reading,
      });
    }
  }

  if (itemCount < DEFAULT_SHOP_ITEMS.length) {
    for (const item of DEFAULT_SHOP_ITEMS) {
      await prisma.shopItem.upsert({
        where: { id: item.id },
        update: item,
        create: item,
      });
    }
  }
}
