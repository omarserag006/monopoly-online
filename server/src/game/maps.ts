import { MapData, ColorGroup } from './types';

/* ---------------------------------------------------------------
   ECONOMY DESIGN
   - Starting cash:   $1,500
   - Pass GO salary:  $200
   - Base rent ≈ 8% of purchase price
   - Rent scale: base → ×3 (1H) → ×7 (2H) → ×15 (3H) → ×25 (4H) → ×40 (hotel)
   - Hotels hit hard but do NOT bankrupt from full starting cash
   - House costs: 40–55% of purchase price
   - Full-set bonus: 2× base rent
   --------------------------------------------------------------- */

const standardGroups: ColorGroup[] = [
  { id: 0, name: 'Premium Platinum', color: '#1a1a4e', propertyCount: 2 },
  { id: 1, name: 'Gold',            color: '#FFD700',  propertyCount: 3 },
  { id: 2, name: 'Emerald',         color: '#00AA00',  propertyCount: 3 },
  { id: 3, name: 'Ruby',            color: '#FF0000',  propertyCount: 3 },
  { id: 4, name: 'Sapphire',        color: '#4169E1',  propertyCount: 3 },
  { id: 5, name: 'Amethyst',        color: '#9B59B6',  propertyCount: 3 },
  { id: 6, name: 'Coral',           color: '#FF69B4',  propertyCount: 3 },
  { id: 7, name: 'Bronze',          color: '#CD7F32',  propertyCount: 2 },
];

const extendedGroups: ColorGroup[] = [
  { id: 0, name: 'Premium Platinum', color: '#1a1a4e', propertyCount: 4 },
  { id: 1, name: 'Gold',            color: '#FFD700',  propertyCount: 4 },
  { id: 2, name: 'Emerald',         color: '#00AA00',  propertyCount: 4 },
  { id: 3, name: 'Ruby',            color: '#FF0000',  propertyCount: 4 },
  { id: 4, name: 'Sapphire',        color: '#4169E1',  propertyCount: 4 },
  { id: 5, name: 'Amethyst',        color: '#9B59B6',  propertyCount: 4 },
  { id: 6, name: 'Coral',           color: '#FF69B4',  propertyCount: 4 },
  { id: 7, name: 'Bronze',          color: '#CD7F32',  propertyCount: 4 },
];

function r(base: number): number[] {
  return [
    base,
    base * 3,
    base * 7,
    base * 15,
    base * 40,
  ];
}

/* ---------------------------------------------------------------
   EGYPT  – EL SALAM & FAISAL are the premium pair
   --------------------------------------------------------------- */
const egypt: MapData = {
  id: 'egypt',
  name: 'Royal Egypt',
  flag: 'EG',
  description: 'EL SALAM and FAISAL reign supreme as the most valuable properties',
  boardSize: 11,
  colorGroups: standardGroups,
  spaces: [
    { id: 0,  type: 'go',           name: 'GO', icon: 'arrow-right' },
    { id: 1,  type: 'property',     name: 'EL SALAM',       color: '#1a1a4e', price: 450, rent: r(35), houseCost: 200, group: 0 },
    { id: 2,  type: 'mohakim',     name: 'Mohakim',      icon: 'gavel' },
    { id: 3,  type: 'property',     name: 'FAISAL',         color: '#1a1a4e', price: 400, rent: r(30), houseCost: 200, group: 0 },
    { id: 4,  type: 'mohakim',     name: 'Mohakim',      icon: 'gavel' },
    { id: 5,  type: 'station',      name: 'Cairo Airport',  icon: 'plane', price: 200, group: 100 },
    { id: 6,  type: 'property',     name: 'New Cairo',      color: '#FFD700', price: 220, rent: r(18), houseCost: 120, group: 1 },
    { id: 7,  type: 'hazak',       name: 'Hazak',         icon: 'zap' },
    { id: 8,  type: 'property',     name: 'Madinaty',       color: '#FFD700', price: 220, rent: r(18), houseCost: 120, group: 1 },
    { id: 9,  type: 'property',     name: 'Rehab',          color: '#FFD700', price: 240, rent: r(20), houseCost: 120, group: 1 },
    { id: 10, type: 'jail',         name: 'Jail',           icon: 'lock' },
    { id: 11, type: 'property',     name: 'Heliopolis',     color: '#00AA00', price: 190, rent: r(15), houseCost: 100, group: 2 },
    { id: 12, type: 'utility',      name: 'Electricity Co', icon: 'zap', price: 150, group: 101 },
    { id: 13, type: 'property',     name: 'Nasr City',      color: '#00AA00', price: 190, rent: r(15), houseCost: 100, group: 2 },
    { id: 14, type: 'property',     name: 'Zamalek',        color: '#00AA00', price: 200, rent: r(16), houseCost: 100, group: 2 },
    { id: 15, type: 'station',      name: 'Alex Port',      icon: 'ship', price: 200, group: 100 },
    { id: 16, type: 'property',     name: 'Sheikh Zayed',   color: '#FF0000', price: 170, rent: r(14), houseCost: 90, group: 3 },
    { id: 17, type: 'mohakim',     name: 'Mohakim',      icon: 'gavel' },
    { id: 18, type: 'property',     name: '6th October',    color: '#FF0000', price: 170, rent: r(14), houseCost: 90, group: 3 },
    { id: 19, type: 'property',     name: 'Dokki',          color: '#FF0000', price: 180, rent: r(15), houseCost: 90, group: 3 },
    { id: 20, type: 'free-parking', name: 'Free Parking',   icon: 'parking-circle' },
    { id: 21, type: 'property',     name: 'Giza',           color: '#4169E1', price: 150, rent: r(12), houseCost: 80, group: 4 },
    { id: 22, type: 'hazak-mohakim', name: 'حظ ومحكمة', icon: 'sparkles' },
    { id: 23, type: 'property',     name: 'Maadi',          color: '#4169E1', price: 150, rent: r(12), houseCost: 80, group: 4 },
    { id: 24, type: 'property',     name: 'Alexandria',     color: '#4169E1', price: 160, rent: r(13), houseCost: 80, group: 4 },
    { id: 25, type: 'station',      name: 'Suez Terminal',  icon: 'anchor', price: 150, group: 100 },
    { id: 26, type: 'property',     name: 'Port Said',      color: '#9B59B6', price: 130, rent: r(10), houseCost: 70, group: 5 },
    { id: 27, type: 'property',     name: 'Ismailia',       color: '#9B59B6', price: 130, rent: r(10), houseCost: 70, group: 5 },
    { id: 28, type: 'utility',      name: 'Water Authority',icon: 'droplets', price: 150, group: 101 },
    { id: 29, type: 'property',     name: 'Suez',           color: '#9B59B6', price: 140, rent: r(11), houseCost: 70, group: 5 },
    { id: 30, type: 'go-to-jail',   name: 'Go To Jail',     icon: 'arrow-left-to-line' },
    { id: 31, type: 'property',     name: 'Mansoura',       color: '#FF69B4', price: 110, rent: r(9),  houseCost: 60, group: 6 },
    { id: 32, type: 'property',     name: 'Tanta',          color: '#FF69B4', price: 110, rent: r(9),  houseCost: 60, group: 6 },
    { id: 33, type: 'property',     name: 'Luxor',          color: '#FF69B4', price: 120, rent: r(10), houseCost: 60, group: 6 },
    { id: 34, type: 'station',      name: 'Luxor Intl',     icon: 'plane', price: 150, group: 100 },
    { id: 35, type: 'hazak-mohakim', name: 'حظ ومحكمة', icon: 'sparkles' },
    { id: 36, type: 'property',     name: 'Aswan',          color: '#CD7F32', price: 80,  rent: r(6),  houseCost: 40, group: 7 },
    { id: 37, type: 'mohakim',     name: 'Mohakim',      icon: 'gavel' },
    { id: 38, type: 'property',     name: 'Hurghada',       color: '#CD7F32', price: 80,  rent: r(6),  houseCost: 40, group: 7 },
    { id: 39, type: 'mohakim',     name: 'Mohakim',      icon: 'gavel' },
  ],
};

/* ---------------------------------------------------------------
   WORLD  – 60 spaces, 8 colour groups of 4
   --------------------------------------------------------------- */
const world: MapData = {
  id: 'world',
  name: 'World Capitals',
  flag: 'GL',
  description: '60 premier global destinations across 8 tiers',
  boardSize: 16,
  colorGroups: extendedGroups,
  spaces: [
    // ── BOTTOM  (pos 0 … 15) ──
    { id: 0,  type: 'go',           name: 'GO', icon: 'arrow-right' },
    { id: 1,  type: 'property',     name: 'New York',       color: '#1a1a4e', price: 500, rent: r(38), houseCost: 220, group: 0 },
    { id: 2,  type: 'mohakim',     name: 'Mohakim',      icon: 'gavel' },
    { id: 3,  type: 'property',     name: 'London',         color: '#1a1a4e', price: 480, rent: r(36), houseCost: 220, group: 0 },
    { id: 4,  type: 'property',     name: 'Tokyo',          color: '#1a1a4e', price: 460, rent: r(34), houseCost: 220, group: 0 },
    { id: 5,  type: 'property',     name: 'Dubai',          color: '#1a1a4e', price: 440, rent: r(32), houseCost: 220, group: 0 },
    { id: 6,  type: 'station',      name: 'JFK Airport',    icon: 'plane', price: 250, group: 100 },
    { id: 7,  type: 'property',     name: 'Paris',          color: '#FFD700', price: 280, rent: r(22), houseCost: 150, group: 1 },
    { id: 8,  type: 'hazak',       name: 'Hazak',         icon: 'zap' },
    { id: 9,  type: 'property',     name: 'Singapore',      color: '#FFD700', price: 270, rent: r(22), houseCost: 150, group: 1 },
    { id: 10, type: 'property',     name: 'Hong Kong',      color: '#FFD700', price: 260, rent: r(20), houseCost: 150, group: 1 },
    { id: 11, type: 'property',     name: 'Seoul',          color: '#FFD700', price: 250, rent: r(20), houseCost: 150, group: 1 },
    { id: 12, type: 'mohakim',     name: 'Mohakim',      icon: 'gavel' },
    { id: 13, type: 'property',     name: 'Sydney',         color: '#00AA00', price: 230, rent: r(18), houseCost: 130, group: 2 },
    { id: 14, type: 'mohakim',     name: 'Mohakim',      icon: 'gavel' },
    { id: 15, type: 'jail',         name: 'Jail',           icon: 'lock' },
    // ── RIGHT  (pos 16 … 29) ──
    { id: 16, type: 'property',     name: 'Berlin',         color: '#00AA00', price: 220, rent: r(18), houseCost: 130, group: 2 },
    { id: 17, type: 'property',     name: 'Rome',           color: '#00AA00', price: 220, rent: r(18), houseCost: 130, group: 2 },
    { id: 18, type: 'property',     name: 'Madrid',         color: '#00AA00', price: 210, rent: r(16), houseCost: 130, group: 2 },
    { id: 19, type: 'station',      name: 'Heathrow',       icon: 'plane', price: 200, group: 100 },
    { id: 20, type: 'property',     name: 'Mumbai',         color: '#FF0000', price: 200, rent: r(16), houseCost: 110, group: 3 },
    { id: 21, type: 'hazak',       name: 'Hazak',         icon: 'zap' },
    { id: 22, type: 'property',     name: 'Shanghai',       color: '#FF0000', price: 200, rent: r(16), houseCost: 110, group: 3 },
    { id: 23, type: 'property',     name: 'Bangkok',        color: '#FF0000', price: 190, rent: r(15), houseCost: 110, group: 3 },
    { id: 24, type: 'property',     name: 'Toronto',        color: '#FF0000', price: 190, rent: r(15), houseCost: 110, group: 3 },
    { id: 25, type: 'utility',      name: 'Power Grid',     icon: 'zap', price: 200, group: 101 },
    { id: 26, type: 'property',     name: 'Moscow',         color: '#4169E1', price: 180, rent: r(14), houseCost: 100, group: 4 },
    { id: 27, type: 'mohakim',     name: 'Mohakim',      icon: 'gavel' },
    { id: 28, type: 'property',     name: 'Istanbul',       color: '#4169E1', price: 180, rent: r(14), houseCost: 100, group: 4 },
    { id: 29, type: 'property',     name: 'Amsterdam',      color: '#4169E1', price: 170, rent: r(14), houseCost: 100, group: 4 },
    // ── TOP  (pos 30 … 45) ──
    { id: 30, type: 'free-parking', name: 'Free Parking',   icon: 'parking-circle' },
    { id: 31, type: 'property',     name: 'Barcelona',      color: '#4169E1', price: 170, rent: r(13), houseCost: 100, group: 4 },
    { id: 32, type: 'property',     name: 'Vienna',         color: '#9B59B6', price: 160, rent: r(13), houseCost: 90, group: 5 },
    { id: 33, type: 'hazak',       name: 'Hazak',         icon: 'zap' },
    { id: 34, type: 'property',     name: 'Prague',         color: '#9B59B6', price: 160, rent: r(13), houseCost: 90, group: 5 },
    { id: 35, type: 'property',     name: 'Dublin',         color: '#9B59B6', price: 150, rent: r(12), houseCost: 90, group: 5 },
    { id: 36, type: 'property',     name: 'Copenhagen',     color: '#9B59B6', price: 150, rent: r(12), houseCost: 90, group: 5 },
    { id: 37, type: 'station',      name: 'Changi Airport', icon: 'plane', price: 200, group: 100 },
    { id: 38, type: 'property',     name: 'Stockholm',      color: '#FF69B4', price: 140, rent: r(11), houseCost: 80, group: 6 },
    { id: 39, type: 'mohakim',     name: 'Mohakim',      icon: 'gavel' },
    { id: 40, type: 'property',     name: 'Oslo',           color: '#FF69B4', price: 140, rent: r(11), houseCost: 80, group: 6 },
    { id: 41, type: 'property',     name: 'Helsinki',       color: '#FF69B4', price: 130, rent: r(10), houseCost: 80, group: 6 },
    { id: 42, type: 'property',     name: 'Brussels',       color: '#FF69B4', price: 130, rent: r(10), houseCost: 80, group: 6 },
    { id: 43, type: 'hazak-mohakim', name: 'حظ ومحكمة', icon: 'sparkles' },
    { id: 44, type: 'property',     name: 'Zurich',         color: '#CD7F32', price: 110, rent: r(8), houseCost: 60, group: 7 },
    { id: 45, type: 'go-to-jail',   name: 'Go To Jail',     icon: 'arrow-left-to-line' },
    // ── LEFT  (pos 46 … 59) ──
    { id: 46, type: 'property',     name: 'Lisbon',         color: '#CD7F32', price: 100, rent: r(8), houseCost: 60, group: 7 },
    { id: 47, type: 'hazak',       name: 'Hazak',         icon: 'zap' },
    { id: 48, type: 'property',     name: 'Athens',         color: '#CD7F32', price: 100, rent: r(8), houseCost: 60, group: 7 },
    { id: 49, type: 'property',     name: 'Kuala Lumpur',   color: '#CD7F32', price: 90,  rent: r(7), houseCost: 60, group: 7 },
    { id: 50, type: 'station',      name: 'Grand Central',  icon: 'train', price: 150, group: 100 },
    { id: 51, type: 'property',     name: 'Jakarta',        color: '#CD7F32', price: 90,  rent: r(7), houseCost: 60, group: 7 },
    { id: 52, type: 'mohakim',     name: 'Mohakim',      icon: 'gavel' },
    { id: 53, type: 'property',     name: 'Manila',         color: '#CD7F32', price: 80,  rent: r(6), houseCost: 60, group: 7 },
    { id: 54, type: 'property',     name: 'Sao Paulo',      color: '#FF69B4', price: 130, rent: r(10), houseCost: 80, group: 6 },
    { id: 55, type: 'hazak',       name: 'Hazak',         icon: 'zap' },
    { id: 56, type: 'utility',      name: 'Water Utility',  icon: 'droplets', price: 150, group: 101 },
    { id: 57, type: 'property',     name: 'Buenos Aires',   color: '#FF69B4', price: 130, rent: r(10), houseCost: 80, group: 6 },
    { id: 58, type: 'property',     name: 'Mexico City',    color: '#FF69B4', price: 120, rent: r(10), houseCost: 80, group: 6 },
    { id: 59, type: 'mohakim',     name: 'Mohakim',      icon: 'gavel' },
  ],
};

/* ---------------------------------------------------------------
   GULF STATES  – GCC cities, oil economy
   --------------------------------------------------------------- */
const gcc: MapData = {
  id: 'gcc',
  name: 'Gulf States',
  flag: 'AE',
  description: 'Premium Gulf properties with oil economy',
  boardSize: 11,
  colorGroups: standardGroups,
  spaces: [
    { id: 0,  type: 'go',           name: 'GO', icon: 'arrow-right' },
    { id: 1,  type: 'property',     name: 'Burj Khalifa',   color: '#1a1a4e', price: 420, rent: r(32), houseCost: 200, group: 0 },
    { id: 2,  type: 'mohakim',     name: 'Mohakim',      icon: 'gavel' },
    { id: 3,  type: 'property',     name: 'Palm Jumeirah',  color: '#1a1a4e', price: 380, rent: r(30), houseCost: 200, group: 0 },
    { id: 4,  type: 'mohakim',     name: 'Mohakim',      icon: 'gavel' },
    { id: 5,  type: 'station',      name: 'Dubai Metro',    icon: 'train', price: 200, group: 100 },
    { id: 6,  type: 'property',     name: 'Abu Dhabi Corn', color: '#FFD700', price: 210, rent: r(17), houseCost: 120, group: 1 },
    { id: 7,  type: 'hazak',       name: 'Hazak',         icon: 'zap' },
    { id: 8,  type: 'property',     name: 'Doha Pearl',     color: '#FFD700', price: 210, rent: r(17), houseCost: 120, group: 1 },
    { id: 9,  type: 'property',     name: 'Kuwait Towers',  color: '#FFD700', price: 220, rent: r(18), houseCost: 120, group: 1 },
    { id: 10, type: 'jail',         name: 'Jail',           icon: 'lock' },
    { id: 11, type: 'property',     name: 'Manama',         color: '#00AA00', price: 190, rent: r(15), houseCost: 100, group: 2 },
    { id: 12, type: 'utility',      name: 'ADNOC Energy',   icon: 'zap', price: 200, group: 101 },
    { id: 13, type: 'property',     name: 'Muscat',         color: '#00AA00', price: 190, rent: r(15), houseCost: 100, group: 2 },
    { id: 14, type: 'property',     name: 'Sharjah Arts',   color: '#00AA00', price: 200, rent: r(16), houseCost: 100, group: 2 },
    { id: 15, type: 'station',      name: 'Abu Dhabi Apt',  icon: 'plane', price: 200, group: 100 },
    { id: 16, type: 'property',     name: 'Riyadh KAFD',    color: '#FF0000', price: 170, rent: r(14), houseCost: 90, group: 3 },
    { id: 17, type: 'mohakim',     name: 'Mohakim',      icon: 'gavel' },
    { id: 18, type: 'property',     name: 'Jeddah Creek',   color: '#FF0000', price: 170, rent: r(14), houseCost: 90, group: 3 },
    { id: 19, type: 'property',     name: 'Mecca Royal',    color: '#FF0000', price: 180, rent: r(15), houseCost: 90, group: 3 },
    { id: 20, type: 'free-parking', name: 'Free Parking',   icon: 'parking-circle' },
    { id: 21, type: 'property',     name: 'Medina Oasis',   color: '#4169E1', price: 150, rent: r(12), houseCost: 80, group: 4 },
    { id: 22, type: 'hazak',       name: 'Hazak',         icon: 'zap' },
    { id: 23, type: 'property',     name: 'Khobar WF',      color: '#4169E1', price: 150, rent: r(12), houseCost: 80, group: 4 },
    { id: 24, type: 'property',     name: 'Dammam Tower',   color: '#4169E1', price: 160, rent: r(13), houseCost: 80, group: 4 },
    { id: 25, type: 'station',      name: 'Doha Metro',     icon: 'train', price: 150, group: 100 },
    { id: 26, type: 'property',     name: 'Ajman Beach',    color: '#9B59B6', price: 130, rent: r(10), houseCost: 70, group: 5 },
    { id: 27, type: 'property',     name: 'Fujairah Port',  color: '#9B59B6', price: 130, rent: r(10), houseCost: 70, group: 5 },
    { id: 28, type: 'utility',      name: 'Desalination Co',icon: 'droplets', price: 150, group: 101 },
    { id: 29, type: 'property',     name: 'Ras Al Khaimah', color: '#9B59B6', price: 140, rent: r(11), houseCost: 70, group: 5 },
    { id: 30, type: 'go-to-jail',   name: 'Go To Jail',     icon: 'arrow-left-to-line' },
    { id: 31, type: 'property',     name: 'Umm Al Quwain',  color: '#FF69B4', price: 110, rent: r(9),  houseCost: 60, group: 6 },
    { id: 32, type: 'property',     name: 'Salalah',        color: '#FF69B4', price: 110, rent: r(9),  houseCost: 60, group: 6 },
    { id: 33, type: 'property',     name: 'Al Ain Oasis',   color: '#FF69B4', price: 120, rent: r(10), houseCost: 60, group: 6 },
    { id: 34, type: 'station',      name: 'Kuwait Apt',     icon: 'plane', price: 150, group: 100 },
    { id: 35, type: 'hazak',       name: 'Hazak',         icon: 'zap' },
    { id: 36, type: 'property',     name: 'Sakhir',         color: '#CD7F32', price: 80,  rent: r(6),  houseCost: 40, group: 7 },
    { id: 37, type: 'hazak-mohakim', name: 'حظ ومحكمة', icon: 'sparkles' },
    { id: 38, type: 'property',     name: 'Souq Waqif',     color: '#CD7F32', price: 80,  rent: r(6),  houseCost: 40, group: 7 },
    { id: 39, type: 'mohakim',     name: 'Mohakim',      icon: 'gavel' },
  ],
};

/* ---------------------------------------------------------------
   ANCIENT EGYPT  – Pharaoh-themed
   --------------------------------------------------------------- */
const ancient: MapData = {
  id: 'ancient',
  name: 'Ancient Egypt',
  flag: 'AE',
  description: 'Walk with the Pharaohs through mythical properties',
  boardSize: 11,
  colorGroups: standardGroups,
  spaces: [
    { id: 0,  type: 'go',           name: 'GO', icon: 'arrow-right' },
    { id: 1,  type: 'property',     name: 'Great Pyramid',  color: '#1a1a4e', price: 440, rent: r(34), houseCost: 200, group: 0 },
    { id: 2,  type: 'mohakim',     name: 'Mohakim',      icon: 'gavel' },
    { id: 3,  type: 'property',     name: 'Sphinx',         color: '#1a1a4e', price: 390, rent: r(30), houseCost: 200, group: 0 },
    { id: 4,  type: 'mohakim',     name: 'Mohakim',      icon: 'gavel' },
    { id: 5,  type: 'station',      name: 'Solar Barge',    icon: 'ship', price: 200, group: 100 },
    { id: 6,  type: 'property',     name: 'Valley of Kings',color: '#FFD700', price: 210, rent: r(17), houseCost: 120, group: 1 },
    { id: 7,  type: 'hazak',       name: 'Hazak',         icon: 'zap' },
    { id: 8,  type: 'property',     name: 'Karnak Temple',  color: '#FFD700', price: 210, rent: r(17), houseCost: 120, group: 1 },
    { id: 9,  type: 'property',     name: 'Luxor Temple',   color: '#FFD700', price: 220, rent: r(18), houseCost: 120, group: 1 },
    { id: 10, type: 'jail',         name: 'Dungeon',        icon: 'lock' },
    { id: 11, type: 'property',     name: 'Abu Simbel',     color: '#00AA00', price: 190, rent: r(15), houseCost: 100, group: 2 },
    { id: 12, type: 'utility',      name: 'Nile Waters',    icon: 'droplets', price: 150, group: 101 },
    { id: 13, type: 'property',     name: 'Philae Temple',  color: '#00AA00', price: 190, rent: r(15), houseCost: 100, group: 2 },
    { id: 14, type: 'property',     name: 'Edfu Temple',    color: '#00AA00', price: 200, rent: r(16), houseCost: 100, group: 2 },
    { id: 15, type: 'station',      name: 'Royal Barge',    icon: 'ship', price: 200, group: 100 },
    { id: 16, type: 'property',     name: 'Kom Ombo',       color: '#FF0000', price: 170, rent: r(14), houseCost: 90, group: 3 },
    { id: 17, type: 'mohakim',     name: 'Mohakim',      icon: 'gavel' },
    { id: 18, type: 'property',     name: 'Dendera',        color: '#FF0000', price: 170, rent: r(14), houseCost: 90, group: 3 },
    { id: 19, type: 'property',     name: 'Abydos',         color: '#FF0000', price: 180, rent: r(15), houseCost: 90, group: 3 },
    { id: 20, type: 'free-parking', name: 'Oasis',          icon: 'parking-circle' },
    { id: 21, type: 'property',     name: 'Saqqara',        color: '#4169E1', price: 150, rent: r(12), houseCost: 80, group: 4 },
    { id: 22, type: 'hazak',       name: 'Hazak',         icon: 'zap' },
    { id: 23, type: 'property',     name: 'Dahshur',        color: '#4169E1', price: 150, rent: r(12), houseCost: 80, group: 4 },
    { id: 24, type: 'property',     name: 'Meidum',         color: '#4169E1', price: 160, rent: r(13), houseCost: 80, group: 4 },
    { id: 25, type: 'station',      name: 'Nile Cruise',    icon: 'ship', price: 150, group: 100 },
    { id: 26, type: 'property',     name: 'Beni Hasan',     color: '#9B59B6', price: 130, rent: r(10), houseCost: 70, group: 5 },
    { id: 27, type: 'property',     name: 'Amarna',         color: '#9B59B6', price: 130, rent: r(10), houseCost: 70, group: 5 },
    { id: 28, type: 'utility',      name: 'Temple Solar',   icon: 'sun', price: 150, group: 101 },
    { id: 29, type: 'property',     name: 'Tell el-Amarna', color: '#9B59B6', price: 140, rent: r(11), houseCost: 70, group: 5 },
    { id: 30, type: 'go-to-jail',   name: 'Curse!',         icon: 'arrow-left-to-line' },
    { id: 31, type: 'property',     name: 'Memphis',        color: '#FF69B4', price: 110, rent: r(9),  houseCost: 60, group: 6 },
    { id: 32, type: 'property',     name: 'Thebes',         color: '#FF69B4', price: 110, rent: r(9),  houseCost: 60, group: 6 },
    { id: 33, type: 'property',     name: 'Alexandria Anc', color: '#FF69B4', price: 120, rent: r(10), houseCost: 60, group: 6 },
    { id: 34, type: 'station',      name: 'Sun Barge',      icon: 'ship', price: 150, group: 100 },
    { id: 35, type: 'hazak',       name: 'Hazak',         icon: 'zap' },
    { id: 36, type: 'property',     name: 'Rosetta',        color: '#CD7F32', price: 80,  rent: r(6),  houseCost: 40, group: 7 },
    { id: 37, type: 'hazak-mohakim', name: 'حظ ومحكمة', icon: 'sparkles' },
    { id: 38, type: 'property',     name: 'Siwa Oasis',     color: '#CD7F32', price: 80,  rent: r(6),  houseCost: 40, group: 7 },
    { id: 39, type: 'mohakim',     name: 'Mohakim',      icon: 'gavel' },
  ],
};

const extendedEgyptGroups: ColorGroup[] = [
  { id: 0, name: 'FAISAL GROUP',   color: '#1a1a4e', propertyCount: 3 },
  { id: 1, name: 'Gold',            color: '#FFD700',  propertyCount: 3 },
  { id: 2, name: 'Emerald',         color: '#00AA00',  propertyCount: 3 },
  { id: 3, name: 'Ruby',            color: '#FF0000',  propertyCount: 3 },
  { id: 4, name: 'Sapphire',        color: '#4169E1',  propertyCount: 3 },
  { id: 5, name: 'Amethyst',        color: '#9B59B6',  propertyCount: 3 },
  { id: 6, name: 'Coral',           color: '#FF69B4',  propertyCount: 3 },
  { id: 7, name: 'Bronze',          color: '#CD7F32',  propertyCount: 2 },
  { id: 8, name: 'EL SALAM GROUP', color: '#4a1a1a',  propertyCount: 3 },
  { id: 9, name: 'Alexandria',      color: '#008080',  propertyCount: 3 },
  { id: 10, name: 'Ainshams',       color: '#D2691E',  propertyCount: 3 },
];

/* ---------------------------------------------------------------
   EXTENDED EGYPT  –  15×15 board, 56 spaces
   FAISAL GROUP (ids 4-6) and EL SALAM GROUP (ids 1-3) are
   contiguous on the bottom row.
   --------------------------------------------------------------- */
const extendedEgypt: MapData = {
  id: 'extended-egypt',
  name: 'Extended Egypt',
  flag: 'EG',
  description: 'FAISAL GROUP • EL SALAM GROUP • 56 spaces',
  boardSize: 15,
  colorGroups: extendedEgyptGroups,
  spaces: [
    /* ── BOTTOM ROW  (0–14): EL SALAM GROUP + Gold + Coral ── */
    { id: 0,  type: 'go',           name: 'GO',               icon: 'arrow-right' },
    { id: 1,  type: 'property',     name: 'EL SALAM',         color: '#4a1a1a', price: 450, rent: r(35), houseCost: 200, group: 8 },
    { id: 2,  type: 'station',      name: 'Cairo Airport',    icon: 'plane', price: 200, group: 100 },
    { id: 3,  type: 'property',     name: 'EL NAHDA',         color: '#4a1a1a', price: 360, rent: r(27), houseCost: 180, group: 8 },
    { id: 4,  type: 'mohakim',     name: 'Mohakim',      icon: 'gavel' },
    { id: 5,  type: 'property',     name: 'EL MO7TLA',        color: '#4a1a1a', price: 480, rent: r(38), houseCost: 220, group: 8 },
    { id: 6,  type: 'property',     name: 'New Cairo',        color: '#FFD700', price: 220, rent: r(18), houseCost: 120, group: 1 },
    { id: 7,  type: 'hazak',       name: 'Hazak',         icon: 'zap' },
    { id: 8,  type: 'property',     name: 'Madinaty',         color: '#FFD700', price: 220, rent: r(18), houseCost: 120, group: 1 },
    { id: 9,  type: 'hazak-mohakim', name: 'حظ ومحكمة', icon: 'sparkles' },
    { id: 10, type: 'property',     name: 'Rehab',            color: '#FFD700', price: 240, rent: r(20), houseCost: 120, group: 1 },
    { id: 11, type: 'property',     name: 'Mansoura',         color: '#FF69B4', price: 110, rent: r(9),  houseCost: 60, group: 6 },
    { id: 12, type: 'property',     name: 'Luxor',            color: '#FF69B4', price: 120, rent: r(10), houseCost: 60, group: 6 },
    { id: 13, type: 'property',     name: 'Tanta',            color: '#FF69B4', price: 110, rent: r(9),  houseCost: 60, group: 6 },
    { id: 14, type: 'jail',         name: 'Jail',             icon: 'lock' },
    /* ── RIGHT COLUMN  (15–27): FAISAL GROUP + Green + Teal ── */
    { id: 15, type: 'property',     name: 'FAISAL',           color: '#1a1a4e', price: 400, rent: r(30), houseCost: 200, group: 0 },
    { id: 16, type: 'mohakim',       name: 'Mohakim',          icon: 'gavel' },
    { id: 17, type: 'property',     name: 'HARAM',            color: '#1a1a4e', price: 350, rent: r(26), houseCost: 180, group: 0 },
    { id: 18, type: 'property',     name: 'MARYOTYA',         color: '#1a1a4e', price: 420, rent: r(32), houseCost: 200, group: 0 },
    { id: 19, type: 'station',      name: 'Alex Port',        icon: 'ship', price: 200, group: 100 },
    { id: 20, type: 'property',     name: 'Heliopolis',       color: '#00AA00', price: 190, rent: r(15), houseCost: 100, group: 2 },
    { id: 21, type: 'hazak',       name: 'Hazak',         icon: 'zap' },
    { id: 22, type: 'property',     name: 'Nasr City',        color: '#00AA00', price: 190, rent: r(15), houseCost: 100, group: 2 },
    { id: 23, type: 'property',     name: 'Zamalek',          color: '#00AA00', price: 200, rent: r(16), houseCost: 100, group: 2 },
    { id: 24, type: 'property',     name: 'EL MA3MORA',       color: '#008080', price: 170, rent: r(14), houseCost: 90, group: 9 },
    { id: 25, type: 'mohakim',     name: 'Mohakim',      icon: 'gavel' },
    { id: 26, type: 'property',     name: 'EL GANKLES',         color: '#008080', price: 175, rent: r(14), houseCost: 90, group: 9 },
    { id: 27, type: 'property',     name: 'M7RM BEH',         color: '#008080', price: 180, rent: r(15), houseCost: 90, group: 9 },
    /* ── TOP ROW  (28–42): Red + Sapphire + Blue + Amethyst ── */
    { id: 28, type: 'free-parking', name: 'Free Parking',     icon: 'parking-circle' },
    { id: 29, type: 'property',     name: 'Sheikh Zayed',     color: '#FF0000', price: 170, rent: r(14), houseCost: 90, group: 3 },
    { id: 30, type: 'mohakim',     name: 'Mohakim',      icon: 'gavel' },
    { id: 31, type: 'property',     name: '6th October',      color: '#FF0000', price: 170, rent: r(14), houseCost: 90, group: 3 },
    { id: 32, type: 'property',     name: 'Dokki',            color: '#FF0000', price: 180, rent: r(15), houseCost: 90, group: 3 },
    { id: 33, type: 'station',      name: 'Suez Terminal',    icon: 'anchor', price: 150, group: 100 },
    { id: 34, type: 'property',     name: 'Giza',             color: '#4169E1', price: 150, rent: r(12), houseCost: 80, group: 4 },
    { id: 35, type: 'hazak',       name: 'Hazak',         icon: 'zap' },
    { id: 36, type: 'property',     name: 'Maadi',            color: '#4169E1', price: 150, rent: r(12), houseCost: 80, group: 4 },
    { id: 37, type: 'property',     name: 'Alexandria',       color: '#4169E1', price: 160, rent: r(13), houseCost: 80, group: 4 },
    { id: 38, type: 'property',     name: 'Port Said',        color: '#9B59B6', price: 130, rent: r(10), houseCost: 70, group: 5 },
    { id: 39, type: 'hazak-mohakim', name: 'حظ ومحكمة', icon: 'sparkles' },
    { id: 40, type: 'property',     name: 'Ismailia',         color: '#9B59B6', price: 130, rent: r(10), houseCost: 70, group: 5 },
    { id: 41, type: 'property',     name: 'Suez',             color: '#9B59B6', price: 140, rent: r(11), houseCost: 70, group: 5 },
    { id: 42, type: 'go-to-jail',   name: 'Go To Jail',       icon: 'arrow-left-to-line' },
    /* ── LEFT COLUMN  (43–55): Utility + Ain Shams + Bronze ── */
    { id: 43, type: 'utility',      name: 'Nile Ferry',       icon: 'anchor', price: 150, group: 101 },
    { id: 44, type: 'property',     name: 'AIN SHAMS',        color: '#D2691E', price: 130, rent: r(10), houseCost: 70, group: 10 },
    { id: 45, type: 'mohakim',       name: 'Mohakim',          icon: 'gavel' },
    { id: 46, type: 'property',     name: '3ZBA EL NA5L',     color: '#D2691E', price: 135, rent: r(10), houseCost: 70, group: 10 },
    { id: 47, type: 'property',     name: 'EL MARG',          color: '#D2691E', price: 140, rent: r(11), houseCost: 70, group: 10 },
    { id: 48, type: 'utility',      name: 'Electricity Co',   icon: 'zap', price: 150, group: 101 },
    { id: 49, type: 'station',      name: 'Luxor Intl',       icon: 'plane', price: 150, group: 100 },
    { id: 50, type: 'property',     name: 'Aswan',            color: '#CD7F32', price: 80,  rent: r(6),  houseCost: 40, group: 7 },
    { id: 51, type: 'hazak-mohakim', name: 'حظ ومحكمة', icon: 'sparkles' },
    { id: 52, type: 'property',     name: 'Hurghada',         color: '#CD7F32', price: 80,  rent: r(6),  houseCost: 40, group: 7 },
    { id: 53, type: 'utility',      name: 'Water Authority',  icon: 'droplets', price: 150, group: 101 },
    { id: 54, type: 'hazak',       name: 'Hazak',         icon: 'zap' },
    { id: 55, type: 'mohakim',     name: 'Mohakim',      icon: 'gavel' },
  ],
};

export const MAPS: Record<string, MapData> = { egypt, world, gcc, ancient, 'extended-egypt': extendedEgypt };

export function getMap(mapId: string): MapData {
  return MAPS[mapId] || MAPS.egypt;
}
