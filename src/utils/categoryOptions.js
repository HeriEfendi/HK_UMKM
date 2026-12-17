import {
  fastFoodOutline,
  cafeOutline,
  iceCreamOutline,
  shirtOutline,
  colorPaletteOutline,
  basketOutline,
  phonePortraitOutline,
  medkitOutline,
  sparklesOutline,
  homeOutline,
  constructOutline,
  bookOutline,
  giftOutline,
  leafOutline,
  carOutline,
  pricetagOutline
} from 'ionicons/icons'

export const CATEGORY_COLORS = [
  '#10b981', // emerald
  '#0d9488', // teal
  '#06b6d4', // cyan
  '#0ea5e9', // sky
  '#2563eb', // blue
  '#6366f1', // indigo
  '#8b5cf6', // violet
  '#a855f7', // purple
  '#ec4899', // pink
  '#f43f5e', // rose
  '#ef4444', // red
  '#f97316', // orange
  '#f59e0b', // amber
  '#475569', // slate
]

export const CATEGORY_ICONS = [
  { name: 'food', label: 'Makanan', icon: fastFoodOutline },
  { name: 'drink', label: 'Minuman', icon: cafeOutline },
  { name: 'snack', label: 'Jajanan', icon: iceCreamOutline },
  { name: 'fashion', label: 'Pakaian', icon: shirtOutline },
  { name: 'craft', label: 'Kerajinan', icon: colorPaletteOutline },
  { name: 'retail', label: 'Sembako', icon: basketOutline },
  { name: 'gadget', label: 'Elektronik', icon: phonePortraitOutline },
  { name: 'health', label: 'Kesehatan', icon: medkitOutline },
  { name: 'featured', label: 'Kecantikan', icon: sparklesOutline },
  { name: 'home', label: 'Rumah Tangga', icon: homeOutline },
  { name: 'service', label: 'Jasa', icon: constructOutline },
  { name: 'stationery', label: 'Alat Tulis', icon: bookOutline },
  { name: 'gift', label: 'Hadiah', icon: giftOutline },
  { name: 'organic', label: 'Tanaman', icon: leafOutline },
  { name: 'automotive', label: 'Otomotif', icon: carOutline },
  { name: 'tag', label: 'Umum', icon: pricetagOutline },
]

export function getCategoryIcon(iconName) {
  const match = CATEGORY_ICONS.find((item) => item.name === iconName)
  return match ? match.icon : pricetagOutline
}
