import type { EquipmentCategory } from '@/types';

/** Real, license-free agricultural photography (Pexels). */
const px = (id: string, file: string) =>
  `https://images.pexels.com/photos/${id}/${file}?auto=compress&cs=tinysrgb&h=650&w=940`;

export const IMG = {
  hero: px('37634578', 'pexels-photo-37634578.jpeg'),
  heroAlt: 'A tractor plowing through a vast, freshly tilled agricultural field',
  aboutField: px('37314899', 'pexels-photo-37314899.jpeg'),
  workersTeam: px('11678438', 'pexels-photo-11678438.jpeg'),
  seedlings: px('37201245', 'pexels-photo-37201245.jpeg'),
  tractorHarvest: px('27054126', 'pexels-photo-27054126.jpeg'),
  riceField: px('32975154', 'pexels-photo-32975154.jpeg'),
  tillage: px('13017271', 'pexels-photo-13017271.jpeg'),
};

export const CATEGORY_IMAGES: Record<EquipmentCategory, string> = {
  Tractors: px('8586455', 'pexels-photo-8586455.jpeg'),
  Harvesters: px('27037415', 'pexels-photo-27037415.jpeg'),
  'Seed Drills': px('34010626', 'pexels-photo-34010626.jpeg'),
  Cultivators: px('11996939', 'pexels-photo-11996939.jpeg'),
  Irrigation: px('34182297', 'pexels-photo-34182297.jpeg'),
  'Other Tools': px('40647854', 'pexels-photo-40647854.jpeg'),
};

export const ADDITIONAL_EQUIPMENT_IMAGES: Record<string, string[]> = {
  Tractors: [
    px('11637408', 'pexels-photo-11637408.jpeg'),
    px('7457180', 'pexels-photo-7457180.jpeg'),
    px('32184712', 'pexels-photo-32184712.jpeg'),
  ],
  Harvesters: [
    px('27037548', 'pexels-photo-27037548.jpeg'),
    px('18431220', 'pexels-photo-18431220.jpeg'),
    px('14502034', 'pexels-photo-14502034.jpeg'),
  ],
  'Seed Drills': [
    px('37201236', 'pexels-photo-37201236.jpeg'),
    px('37201247', 'pexels-photo-37201247.jpeg'),
    px('37201246', 'pexels-photo-37201246.jpeg'),
  ],
  Cultivators: [
    px('40647858', 'pexels-photo-40647858.jpeg'),
    px('24260689', 'pexels-photo-24260689.jpeg'),
    px('28375744', 'pexels-photo-28375744.jpeg'),
  ],
  Irrigation: [
    px('17765487', 'pexels-photo-17765487.jpeg'),
    px('34182300', 'pexels-photo-34182300.jpeg'),
    px('39382228', 'pexels-photo-39382228.jpeg'),
  ],
  'Other Tools': [
    px('40647857', 'pexels-photo-40647857.jpeg'),
    px('36719738', 'pexels-photo-36719738.jpeg'),
    px('35317825', 'pexels-photo-35317825.jpeg'),
  ],
};

export const OWNER_AVATARS = [
  px('4986291', 'pexels-photo-4986291.jpeg'),
  px('4993172', 'pexels-photo-4993172.jpeg'),
  px('7142196', 'pexels-photo-7142196.jpeg'),
  px('6000844', 'pexels-photo-6000844.jpeg'),
  px('4986333', 'pexels-photo-4986333.jpeg'),
  px('156058', 'pexels-photo-156058.jpeg'),
];
