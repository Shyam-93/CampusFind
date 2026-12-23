export const ITEM_CATEGORIES = [
  'Calculators',
  'ID Cards & Passes',
  'Mobile Phones & Earbuds',
  'Hostel & Vehicle Keys',
  'Lab Manuals & Observation Books',
  'Stationery & Drawing Drafters',
  'Backpacks & Bottles',
  'Wallets & Metro Passes',
  'Others',
];

export const CATEGORY_PRESET_IMAGES = {
  Calculators: '/presets/calculators.svg',
  'ID Cards & Passes': '/presets/id-cards.svg',
  'Mobile Phones & Earbuds': '/presets/electronics.svg',
  'Hostel & Vehicle Keys': '/presets/keys.svg',
  'Lab Manuals & Observation Books': '/presets/books.svg',
  'Stationery & Drawing Drafters': '/presets/stationery.svg',
  'Backpacks & Bottles': '/presets/bags-bottles.svg',
  'Wallets & Metro Passes': '/presets/wallets.svg',
  Others: '/presets/others.svg',
};

export function getCategoryPresetImage(category) {
  return CATEGORY_PRESET_IMAGES[category] || '/presets/others.svg';
}

export const CAMPUS_LOCATIONS = [
  'Central Library (Digital Reference Hall & 1st Floor Stacks)',
  'CSE Lab 3 (Alan Turing Block, 2nd Floor)',
  'Mechanical Block (Ground Floor Workshop & CAD Lab)',
  'Main Canteen & Food Court',
  'Nescafe Junction & Amul Kiosk',
  'Admin Block & Principal Office',
  'Auditorium & Seminar Hall',
  'Boys Hostel Mess (Cauvery Block)',
  'Girls Hostel Quadrangle (Ganga Block)',
  'Sports Complex & Indoor Courts',
  'Biotech Block & Chemistry Lab 2',
  'College Main Gate & Two-Wheeler Parking Stand',
];

export const CUSTODY_LOCATIONS = [
  'Main Security Post (Gate 1 Guardhouse)',
  'Central Library Circulation & Help Desk',
  'Admin Block Lost & Found Counter',
  'Hostel Warden Office',
  'Department Office',
];

export function formatDateTime(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}
