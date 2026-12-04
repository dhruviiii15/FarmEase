import type { Equipment, FarmingTask, Notification, PostedTask } from '@/types';
import { CATEGORY_IMAGES, IMG } from '@/data/images';
import type { EquipmentOwner } from '@/types';

const me: EquipmentOwner = {
  id: 'own-me',
  name: 'Ray Kowalski',
  location: 'Springfield, IL',
  phone: '+1 (217) 555-0134',
  rating: 4.8,
  reviews: 32,
  joinedYear: 2022,
};

export const myActiveRentals = [
  {
    id: 'rent-001',
    equipmentName: 'Lemken Rubin 9/300 Cultivator',
    owner: 'Sofia Delgado',
    image: CATEGORY_IMAGES.Cultivators,
    startDate: '2026-12-04',
    endDate: '2026-12-08',
    days: 4,
    totalPrice: 220,
    location: 'Fresno, CA',
  },
  {
    id: 'rent-002',
    equipmentName: 'Post-Hole Digger & Auger Set',
    owner: 'June Castillo',
    image: CATEGORY_IMAGES['Other Tools'],
    startDate: '2026-12-10',
    endDate: '2026-12-13',
    days: 3,
    totalPrice: 75,
    location: 'Bend, OR',
  },
];

export const myPostedTasks: PostedTask[] = [
  {
    id: 'pt-001',
    title: 'Wheat Harvest Crew Needed',
    location: 'Springfield, IL',
    workersNeeded: 6,
    applicants: 4,
    duration: '7 days',
    status: 'open',
    postedDate: 'Dec 2',
  },
  {
    id: 'pt-002',
    title: 'Hay Baling & Stacking',
    location: 'Springfield, IL',
    workersNeeded: 2,
    applicants: 0,
    duration: '6 days',
    status: 'open',
    postedDate: 'Nov 30',
  },
  {
    id: 'pt-003',
    title: 'Fence Line Clearing',
    location: 'Springfield, IL',
    workersNeeded: 3,
    applicants: 3,
    duration: '4 days',
    status: 'filled',
    postedDate: 'Nov 22',
  },
];

export const myNotifications: Notification[] = [
  {
    id: 'ntf-1',
    title: 'Rental approved',
    body: 'Sofia Delgado approved your request for the Lemken Rubin cultivator (Dec 4–8).',
    time: '2 hours ago',
    type: 'rental',
    read: false,
  },
  {
    id: 'ntf-2',
    title: 'New applicants',
    body: '4 workers applied for your “Wheat Harvest Crew Needed” task.',
    time: '5 hours ago',
    type: 'task',
    read: false,
  },
  {
    id: 'ntf-3',
    title: 'Return reminder',
    body: 'The Post-Hole Digger & Auger Set is due back on Dec 13.',
    time: 'Yesterday',
    type: 'rental',
    read: false,
  },
  {
    id: 'ntf-4',
    title: 'New equipment near you',
    body: 'A Kubota B2601 compact tractor is now listed 12 miles away.',
    time: '2 days ago',
    type: 'system',
    read: true,
  },
];

export const ownerEquipmentSeed: Equipment[] = [
  {
    id: 'own-eq-1',
    name: 'Case IH Axial-Flow 4088 Harvester',
    category: 'Harvesters',
    description:
      'High-capacity combine harvester with 4WD and residue management. Perfect for wheat, soybean and rice harvests on medium to large farms.',
    pricePerDay: 210,
    location: 'Springfield, IL',
    availability: 'available',
    images: [CATEGORY_IMAGES.Harvesters],
    owner: me,
    rating: 4.8,
    reviews: 15,
    year: 2019,
    postedDate: '2026-11-20',
  },
  {
    id: 'own-eq-2',
    name: 'Great Plains 3S-3000 Seed Drill',
    category: 'Seed Drills',
    description:
      '15-foot no-till seed drill with 7.5" spacing. Ensures precise seed placement and consistent germination while protecting soil structure.',
    pricePerDay: 65,
    location: 'Springfield, IL',
    availability: 'available',
    images: [CATEGORY_IMAGES['Seed Drills']],
    owner: me,
    rating: 4.5,
    reviews: 9,
    year: 2020,
    postedDate: '2026-11-25',
  },
  {
    id: 'own-eq-3',
    name: 'Valley 5000 Center-Pivot Sprinkler Set',
    category: 'Irrigation',
    description:
      'Portable sprinkler irrigation kit covering up to 10 acres. Includes 6-inch main line couplings, pressure regulators and a mobile control panel.',
    pricePerDay: 40,
    location: 'Springfield, IL',
    availability: 'maintenance',
    images: [CATEGORY_IMAGES.Irrigation],
    owner: me,
    rating: 4.4,
    reviews: 11,
    year: 2018,
    postedDate: '2026-11-15',
  },
];

export const ownerNotifications: Notification[] = [
  {
    id: 'ontf-1',
    title: 'New rental request',
    body: 'Tom Becker requested the Case IH 4088 harvester for 4 days starting Dec 8.',
    time: '1 hour ago',
    type: 'rental',
    read: false,
  },
  {
    id: 'ontf-2',
    title: 'Rental completed',
    body: 'Marcus Lee returned the seed drill — please leave a review.',
    time: '3 days ago',
    type: 'rental',
    read: true,
  },
  {
    id: 'ontf-3',
    title: 'Maintenance reminder',
    body: 'Your sprinkler set has been listed under maintenance for 12 days.',
    time: '1 week ago',
    type: 'system',
    read: true,
  },
];

export const dashboardBannerImage = IMG.riceField;
