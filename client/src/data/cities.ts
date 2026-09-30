export const MAJOR_CITIES = [
  'Pune',
  'Mumbai',
  'Delhi',
  'Bangalore',
  'Hyderabad',
  'Chennai',
  'Kolkata',
  'Ahmedabad',
  'Jaipur',
  'Surat',
  'Lucknow',
  'Nagpur',
  'Indore',
  'Bhopal',
  'Chandigarh',
  'Kochi',
  'Coimbatore',
  'Vizag',
  'Patna',
  'Varanasi',
] as const;

export type MajorCity = (typeof MAJOR_CITIES)[number];
