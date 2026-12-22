/** City ids; display names live in i18n under cities.*. */
export const CITIES = [
  'colombo',
  'gampaha',
  'negombo',
  'kandy',
  'galle',
  'matara',
  'kurunegala',
  'jaffna',
  'anuradhapura',
  'batticaloa',
  'ratnapura',
  'badulla',
  'online',
] as const;
export type CityId = (typeof CITIES)[number];
