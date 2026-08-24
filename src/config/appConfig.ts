import { SystemSettings } from '../types';

export const defaultSettings: SystemSettings = {
  appName: 'FauzanCare Pharmacy Management System',
  pharmacyName: 'FauzanCare Central Pharmacy & Healthcare Mart',
  pharmacyAddress: 'Suite 10-12, Healthcare Commercial Plaza, Victoria Island, Lagos, Nigeria',
  pharmacyPhone: '+234 800 633 42273',
  pharmacyEmail: 'contact@fauzancare-pms.ng',
  currencySymbol: '₦',
  currencyCode: 'NGN',
  taxRate: 7.5, // Nigerian VAT 7.5%
  expiryAlertDays: 60,
  receiptFooter: 'Thank you for choosing FauzanCare Pharmacy! Your health is our highest priority. All medicinal products are dispensed under strict regulatory quality assurance. Keep in a cool, dry place.',
  reorderAlertsEnabled: true,
};

export const formatCurrency = (amount: number, symbol: string = defaultSettings.currencySymbol): string => {
  const formatted = Math.abs(amount).toLocaleString('en-NG', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return amount < 0 ? `-${symbol}${formatted}` : `${symbol}${formatted}`;
};

export const formatDate = (dateString?: string | Date): string => {
  if (!dateString) return '-';
  const d = new Date(dateString);
  if (isNaN(d.getTime())) return '-';
  return d.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

export const formatDateTime = (dateString?: string | Date): string => {
  if (!dateString) return '-';
  const d = new Date(dateString);
  if (isNaN(d.getTime())) return '-';
  return d.toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const medicineCategories = [
  'Antibiotics',
  'Analgesics & Pain Relief',
  'Cardiovascular & Hypertension',
  'Antidiabetics & Endocrine',
  'Antimalarials',
  'Antihistamines & Allergy',
  'Gastrointestinal & Antacids',
  'Respiratory & Bronchodilators',
  'Vitamins & Dietary Supplements',
  'Dermatological & Topicals',
  'Ophthalmics & Otics',
  'Central Nervous System',
  'Infant & Pediatric Care',
  'Medical Devices & Diagnostics',
];

export const dosageForms = [
  'Tablet',
  'Capsule',
  'Syrup',
  'Suspension',
  'Injection',
  'Ointment',
  'Cream',
  'Gel',
  'Drops',
  'Inhaler',
  'Suppository',
  'Powder / Sachet',
  'IV Infusion',
];

export const expenseCategories = [
  'Utilities (Power / Diesel / Water)',
  'Rent & Facility Lease',
  'Staff Wages & Allowances',
  'Packaging & Printing Supplies',
  'Regulatory & Pharmacy Licensure Fees',
  'Logistics & Courier Delivery',
  'Equipment Maintenance & Calibration',
  'Cleaning & Biohazard Sanitation',
  'Marketing & Medical Detailing',
  'Miscellaneous & Petty Cash',
];

