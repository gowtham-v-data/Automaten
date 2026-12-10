export type ToyBuddyAnimal =
  | 'elephant'
  | 'fox'
  | 'tiger'
  | 'panda'
  | 'lion'
  | 'hippo'
  | 'bear'
  | 'monkey'
  | 'penguin'
  | 'bunny'

export interface ToyBuddyInfo {
  id: ToyBuddyAnimal
  name: string
  swatch: string
  accent: string
  signatureAction:
    | 'glass_tap'
    | 'faceplant'
    | 'worm_fail'
    | 'bubblegum'
    | 'ninja'
    | 'confetti_cannon'
    | 'backpack_rummage'
    | 'tickle_panic'
    | 'popcorn_bounce'
    | 'bubble_nap'
  signatureTitle: string
}

export const TOY_BUDDY_CATALOG: ToyBuddyInfo[] = [
  {
    id: 'tiger',
    name: 'Tiger Buddy',
    swatch: '#f59e42',
    accent: '#4a2c18',
    signatureAction: 'worm_fail',
    signatureTitle: 'Clumsy Breakdance Headspin',
  },
  {
    id: 'lion',
    name: 'Lion Buddy',
    swatch: '#f7c552',
    accent: '#c77c28',
    signatureAction: 'ninja',
    signatureTitle: 'Ninja Stealth Fail',
  },
  {
    id: 'elephant',
    name: 'Elephant Buddy',
    swatch: '#9ab5cf',
    accent: '#f7c4cf',
    signatureAction: 'glass_tap',
    signatureTitle: 'Glass-Smudge "Are You There?"',
  },
  {
    id: 'panda',
    name: 'Panda Buddy',
    swatch: '#f8fafc',
    accent: '#2d3138',
    signatureAction: 'bubblegum',
    signatureTitle: 'Giant Bubblegum Lift-Off',
  },
  {
    id: 'bear',
    name: 'Bear Buddy',
    swatch: '#c89260',
    accent: '#e8c49b',
    signatureAction: 'backpack_rummage',
    signatureTitle: 'Backpack Mystery Dig',
  },
  {
    id: 'monkey',
    name: 'Monkey Buddy',
    swatch: '#a56b43',
    accent: '#edd0af',
    signatureAction: 'tickle_panic',
    signatureTitle: 'Wiggly Tickle-Panic',
  },
  {
    id: 'fox',
    name: 'Fox Buddy',
    swatch: '#e87a3d',
    accent: '#fff6e8',
    signatureAction: 'faceplant',
    signatureTitle: 'Drama-Filled Faceplant',
  },
  {
    id: 'hippo',
    name: 'Hippo Buddy',
    swatch: '#c0b3cc',
    accent: '#dfd3ea',
    signatureAction: 'confetti_cannon',
    signatureTitle: 'Confetti Cannon Recoil',
  },
  {
    id: 'penguin',
    name: 'Penguin Buddy',
    swatch: '#3a4e6b',
    accent: '#f59e0b',
    signatureAction: 'popcorn_bounce',
    signatureTitle: 'Popcorn Spin Bounce',
  },
  {
    id: 'bunny',
    name: 'Bunny Buddy',
    swatch: '#fae3d9',
    accent: '#f5b8c2',
    signatureAction: 'bubble_nap',
    signatureTitle: 'Floating Bubble Nap',
  },
]

const STORAGE_KEY = 'automaten_toy_buddy_animal'

export function getSelectedToyBuddy(): ToyBuddyAnimal {
  try {
    const saved = localStorage.getItem(STORAGE_KEY) as ToyBuddyAnimal | null
    if (saved && TOY_BUDDY_CATALOG.some((b) => b.id === saved)) {
      return saved
    }
  } catch {
    // ignore storage errors
  }
  return 'elephant'
}

export function setSelectedToyBuddy(animal: ToyBuddyAnimal): void {
  try {
    localStorage.setItem(STORAGE_KEY, animal)
  } catch {
    // ignore storage errors
  }
  window.dispatchEvent(new CustomEvent('automaten:buddy-changed', { detail: animal }))
}
