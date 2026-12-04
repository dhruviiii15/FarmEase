import bcrypt from 'bcryptjs';
import { type Types } from 'mongoose';
import { connectDatabase } from '../config/db.ts';
import {
  Equipment,
  FarmingTask,
  Notification,
  RentalRequest,
  SavedEquipment,
  TaskApplication,
  User,
  type EquipmentCategory,
  type EquipmentStatus,
  type NotificationType,
  type RentalStatus,
  type TaskCategory,
  type TaskStatus,
  type UserRole,
} from '../models/index.ts';
import { parseIsoDateUtcMidnight } from '../utils/dates.ts';

const px = (id: string, file: string) =>
  `https://images.pexels.com/photos/${id}/${file}?auto=compress&cs=tinysrgb&h=650&w=940`;

const IMAGES = {
  tractors: [
    px('8586455', 'pexels-photo-8586455.jpeg'),
    px('11637408', 'pexels-photo-11637408.jpeg'),
    px('7457180', 'pexels-photo-7457180.jpeg'),
    px('32184712', 'pexels-photo-32184712.jpeg'),
  ],
  harvesters: [
    px('27037415', 'pexels-photo-27037415.jpeg'),
    px('27037548', 'pexels-photo-27037548.jpeg'),
    px('18431220', 'pexels-photo-18431220.jpeg'),
    px('14502034', 'pexels-photo-14502034.jpeg'),
  ],
  seedDrills: [
    px('34010626', 'pexels-photo-34010626.jpeg'),
    px('37201236', 'pexels-photo-37201236.jpeg'),
    px('37201247', 'pexels-photo-37201247.jpeg'),
  ],
  cultivators: [
    px('11996939', 'pexels-photo-11996939.jpeg'),
    px('40647858', 'pexels-photo-40647858.jpeg'),
    px('24260689', 'pexels-photo-24260689.jpeg'),
  ],
  irrigation: [
    px('34182297', 'pexels-photo-34182297.jpeg'),
    px('17765487', 'pexels-photo-17765487.jpeg'),
    px('34182300', 'pexels-photo-34182300.jpeg'),
    px('39382228', 'pexels-photo-39382228.jpeg'),
  ],
  otherTools: [
    px('40647854', 'pexels-photo-40647854.jpeg'),
    px('40647857', 'pexels-photo-40647857.jpeg'),
    px('36719738', 'pexels-photo-36719738.jpeg'),
  ],
};

export interface DemoSeedSummary {
  skipped: boolean;
  reason?: string;
  inserted: {
    users: number;
    equipment: number;
    tasks: number;
    taskApplications: number;
    rentals: number;
    savedEquipment: number;
    notifications: number;
  };
}

export function isDemoSeedAllowed(options: { manualCli?: boolean } = {}): boolean {
  const isProd = process.env.NODE_ENV === 'production';
  const explicitEnabled = process.env.ALLOW_DEMO_SEED === 'true';

  if (isProd) {
    // Never seed automatically in production; require explicit manual opt-in.
    return Boolean(options.manualCli && explicitEnabled);
  }

  return Boolean(options.manualCli || explicitEnabled);
}

interface SeedUserInput {
  seedKey: string;
  fullName: string;
  email: string;
  phone: string;
  location: string;
  farmName: string;
  bio: string;
  primaryRole: UserRole;
  roles: UserRole[];
  rating: number | null;
  reviewCount: number;
  joinedYear: number;
}

const DEMO_USERS: SeedUserInput[] = [
  {
    seedKey: 'demo:user:farmer-me',
    fullName: 'Alex Morgan',
    email: 'farmer@farmease.example',
    phone: '+1 (217) 555-0100',
    location: 'Springfield, IL',
    farmName: 'Morgan Family Acres',
    bio: 'Growing winter wheat, soybeans, and seasonal forage across 180 acres in central Illinois.',
    primaryRole: 'farmer',
    roles: ['farmer'],
    rating: null,
    reviewCount: 0,
    joinedYear: 2023,
  },
  {
    seedKey: 'demo:user:own-1',
    fullName: 'Ray Kowalski',
    email: 'owner@farmease.example',
    phone: '+1 (217) 555-0134',
    location: 'Springfield, IL',
    farmName: 'Kowalski Ag Equipment',
    bio: 'Maintaining reliable tractors, tillage implements, and seasonal harvesting gear for local farms.',
    primaryRole: 'owner',
    roles: ['farmer', 'owner'],
    rating: 4.8,
    reviewCount: 32,
    joinedYear: 2022,
  },
  {
    seedKey: 'demo:user:own-2',
    fullName: 'Marla Jensen',
    email: 'marla.jensen@farmease.example',
    phone: '+1 (515) 555-0182',
    location: 'Ames, IA',
    farmName: 'Jensen Grain & Harvesting',
    bio: 'Offering combine harvesters and grain carts across central Iowa.',
    primaryRole: 'owner',
    roles: ['farmer', 'owner'],
    rating: 4.7,
    reviewCount: 19,
    joinedYear: 2023,
  },
  {
    seedKey: 'demo:user:own-3',
    fullName: 'Owen Brandt',
    email: 'owen.brandt@farmease.example',
    phone: '+1 (785) 555-0117',
    location: 'Salina, KS',
    farmName: 'Brandt Precision Seeding',
    bio: 'No-till drills and row planters kept field-ready.',
    primaryRole: 'owner',
    roles: ['farmer', 'owner'],
    rating: 4.6,
    reviewCount: 12,
    joinedYear: 2023,
  },
  {
    seedKey: 'demo:user:own-4',
    fullName: 'Sofia Delgado',
    email: 'sofia.delgado@farmease.example',
    phone: '+1 (559) 555-0163',
    location: 'Fresno, CA',
    farmName: 'Delgado Valley Ag',
    bio: 'High-efficiency disc harrows and soil preparation implements.',
    primaryRole: 'owner',
    roles: ['farmer', 'owner'],
    rating: 4.9,
    reviewCount: 41,
    joinedYear: 2021,
  },
  {
    seedKey: 'demo:user:own-5',
    fullName: 'Hank Whitfield',
    email: 'hank.whitfield@farmease.example',
    phone: '+1 (806) 555-0148',
    location: 'Lubbock, TX',
    farmName: 'High Plains Irrigation Co.',
    bio: 'Portable sprinkler kits and field water management gear.',
    primaryRole: 'owner',
    roles: ['farmer', 'owner'],
    rating: 4.5,
    reviewCount: 27,
    joinedYear: 2022,
  },
  {
    seedKey: 'demo:user:own-6',
    fullName: 'Grace Nakamura',
    email: 'grace.nakamura@farmease.example',
    phone: '+1 (919) 555-0193',
    location: 'Raleigh, NC',
    farmName: 'Piedmont Orchard Works',
    bio: 'Compact utility tractors suited for orchards and specialty crops.',
    primaryRole: 'owner',
    roles: ['farmer', 'owner'],
    rating: 4.8,
    reviewCount: 22,
    joinedYear: 2024,
  },
  {
    seedKey: 'demo:user:own-7',
    fullName: 'Peter Olson',
    email: 'peter.olson@farmease.example',
    phone: '+1 (608) 555-0129',
    location: 'Madison, WI',
    farmName: 'Badger Forage Services',
    bio: 'Silage and forage harvesting equipment for dairy farms.',
    primaryRole: 'owner',
    roles: ['farmer', 'owner'],
    rating: 4.7,
    reviewCount: 16,
    joinedYear: 2023,
  },
  {
    seedKey: 'demo:user:own-8',
    fullName: 'Lena Vasquez',
    email: 'lena.vasquez@farmease.example',
    phone: '+1 (928) 555-0175',
    location: 'Yuma, AZ',
    farmName: 'Sunbelt Drip Systems',
    bio: 'Drip irrigation kits and filtration hardware.',
    primaryRole: 'owner',
    roles: ['farmer', 'owner'],
    rating: 4.6,
    reviewCount: 13,
    joinedYear: 2024,
  },
  {
    seedKey: 'demo:user:own-9',
    fullName: 'Dale Hutchins',
    email: 'dale.hutchins@farmease.example',
    phone: '+1 (501) 555-0156',
    location: 'Little Rock, AR',
    farmName: 'Delta Tillage Rentals',
    bio: 'Rotary tillers and seedbed finishers.',
    primaryRole: 'owner',
    roles: ['farmer', 'owner'],
    rating: 4.4,
    reviewCount: 9,
    joinedYear: 2024,
  },
  {
    seedKey: 'demo:user:own-10',
    fullName: 'June Castillo',
    email: 'june.castillo@farmease.example',
    phone: '+1 (541) 555-0121',
    location: 'Bend, OR',
    farmName: 'High Desert Ranch Gear',
    bio: 'Fencing augers, post drivers, and utility attachments.',
    primaryRole: 'owner',
    roles: ['farmer', 'owner'],
    rating: 4.7,
    reviewCount: 11,
    joinedYear: 2023,
  },
  {
    seedKey: 'demo:user:renter-2',
    fullName: 'Ivy Coleman',
    email: 'ivy.coleman@farmease.example',
    phone: '+1 (309) 555-0185',
    location: 'Peoria, IL',
    farmName: 'Coleman Hay & Cattle',
    bio: 'Hay grower and livestock caretaker.',
    primaryRole: 'farmer',
    roles: ['farmer'],
    rating: null,
    reviewCount: 0,
    joinedYear: 2024,
  },
  {
    seedKey: 'demo:user:renter-3',
    fullName: 'Tom Becker',
    email: 'tom.becker@farmease.example',
    phone: '+1 (712) 555-0111',
    location: 'Ames, IA',
    farmName: 'Becker Row Crops',
    bio: 'Corn and soybean grower.',
    primaryRole: 'farmer',
    roles: ['farmer'],
    rating: null,
    reviewCount: 0,
    joinedYear: 2024,
  },
  {
    seedKey: 'demo:user:task-1',
    fullName: 'Elliot Gray',
    email: 'elliot.gray@farmease.example',
    phone: '+1 (316) 555-0147',
    location: 'Wichita, KS',
    farmName: 'Gray Prairie Wheat',
    bio: 'Winter wheat grower in south-central Kansas.',
    primaryRole: 'farmer',
    roles: ['farmer'],
    rating: null,
    reviewCount: 0,
    joinedYear: 2023,
  },
  {
    seedKey: 'demo:user:task-2',
    fullName: 'Ruth Calloway',
    email: 'ruth.calloway@farmease.example',
    phone: '+1 (515) 555-0172',
    location: 'Ames, IA',
    farmName: 'Calloway Family Farm',
    bio: 'Family corn and soybean acreage.',
    primaryRole: 'farmer',
    roles: ['farmer'],
    rating: null,
    reviewCount: 0,
    joinedYear: 2024,
  },
  {
    seedKey: 'demo:user:task-3',
    fullName: 'Marco Bellini',
    email: 'marco.bellini@farmease.example',
    phone: '+1 (805) 555-0128',
    location: 'Paso Robles, CA',
    farmName: 'Bellini Ridge Vineyards',
    bio: 'Family-operated hillside vineyard.',
    primaryRole: 'farmer',
    roles: ['farmer'],
    rating: null,
    reviewCount: 0,
    joinedYear: 2022,
  },
  {
    seedKey: 'demo:user:task-4',
    fullName: 'Priya Raman',
    email: 'priya.raman@farmease.example',
    phone: '+1 (928) 555-0159',
    location: 'Yuma, AZ',
    farmName: 'Raman Produce Co.',
    bio: 'Specialty row vegetables and drip-irrigated beds.',
    primaryRole: 'farmer',
    roles: ['farmer'],
    rating: null,
    reviewCount: 0,
    joinedYear: 2023,
  },
  {
    seedKey: 'demo:user:task-5',
    fullName: 'Ana Reyes',
    email: 'ana.reyes@farmease.example',
    phone: '+1 (831) 555-0136',
    location: 'Salinas, CA',
    farmName: 'Reyes Organic Greens',
    bio: 'Certified organic carrots and leafy greens.',
    primaryRole: 'farmer',
    roles: ['farmer'],
    rating: null,
    reviewCount: 0,
    joinedYear: 2023,
  },
  {
    seedKey: 'demo:user:task-6',
    fullName: 'Wade Trumbull',
    email: 'wade.trumbull@farmease.example',
    phone: '+1 (541) 555-0118',
    location: 'Bend, OR',
    farmName: 'Trumbull Grazing',
    bio: 'Rotational pasture and beef cattle operation.',
    primaryRole: 'farmer',
    roles: ['farmer'],
    rating: null,
    reviewCount: 0,
    joinedYear: 2022,
  },
];

interface SeedEquipmentInput {
  seedKey: string;
  name: string;
  category: EquipmentCategory;
  description: string;
  pricePerDay: number;
  location: string;
  availability: EquipmentStatus;
  images: string[];
  ownerKey: string;
  rating: number | null;
  reviewCount: number;
  year: number;
  postedDate: string;
  popular: boolean;
}

const DEMO_EQUIPMENT: SeedEquipmentInput[] = [
  {
    seedKey: 'demo:eq:eq-001',
    name: 'John Deere 5055E Utility Tractor',
    category: 'Tractors',
    description:
      'A dependable 55 HP utility tractor ideal for plowing, tilling and hauling. Power steering, dual clutch and a comfortable operator station make long field days easier.',
    pricePerDay: 85,
    location: 'Springfield, IL',
    availability: 'available',
    images: [IMAGES.tractors[0], IMAGES.tractors[1], IMAGES.tractors[2]],
    ownerKey: 'demo:user:own-1',
    rating: 4.9,
    reviewCount: 21,
    year: 2021,
    postedDate: '2026-11-12',
    popular: true,
  },
  {
    seedKey: 'demo:eq:eq-002',
    name: 'Case IH Axial-Flow 4088 Harvester',
    category: 'Harvesters',
    description:
      'High-capacity combine harvester with 4WD and residue management. Perfect for wheat, soybean and rice harvests on medium to large farms.',
    pricePerDay: 210,
    location: 'Ames, IA',
    availability: 'available',
    images: [IMAGES.harvesters[0], IMAGES.harvesters[1], IMAGES.harvesters[2]],
    ownerKey: 'demo:user:own-2',
    rating: 4.8,
    reviewCount: 15,
    year: 2019,
    postedDate: '2026-11-20',
    popular: true,
  },
  {
    seedKey: 'demo:eq:eq-003',
    name: 'Great Plains 3S-3000 Seed Drill',
    category: 'Seed Drills',
    description:
      '15-foot no-till seed drill with 7.5" spacing. Ensures precise seed placement and consistent germination while protecting soil structure.',
    pricePerDay: 65,
    location: 'Salina, KS',
    availability: 'available',
    images: [IMAGES.seedDrills[0], IMAGES.seedDrills[1], IMAGES.seedDrills[2]],
    ownerKey: 'demo:user:own-3',
    rating: 4.5,
    reviewCount: 9,
    year: 2020,
    postedDate: '2026-11-25',
    popular: true,
  },
  {
    seedKey: 'demo:eq:eq-004',
    name: 'Lemken Rubin 9/300 Cultivator',
    category: 'Cultivators',
    description:
      'Mounted disc harrow with 3 m working width. Mixes crop residue thoroughly and leaves a fine, level seedbed in a single pass.',
    pricePerDay: 55,
    location: 'Fresno, CA',
    availability: 'available',
    images: [IMAGES.cultivators[0], IMAGES.cultivators[1], IMAGES.cultivators[2]],
    ownerKey: 'demo:user:own-4',
    rating: 4.7,
    reviewCount: 18,
    year: 2022,
    postedDate: '2026-11-08',
    popular: false,
  },
  {
    seedKey: 'demo:eq:eq-005',
    name: 'Valley 5000 Center-Pivot Sprinkler Set',
    category: 'Irrigation',
    description:
      'Portable sprinkler irrigation kit covering up to 10 acres. Includes 6-inch main line couplings, pressure regulators and a mobile control panel.',
    pricePerDay: 40,
    location: 'Lubbock, TX',
    availability: 'available',
    images: [IMAGES.irrigation[0], IMAGES.irrigation[1], IMAGES.irrigation[2]],
    ownerKey: 'demo:user:own-5',
    rating: 4.4,
    reviewCount: 11,
    year: 2018,
    postedDate: '2026-11-15',
    popular: true,
  },
  {
    seedKey: 'demo:eq:eq-006',
    name: 'Kubota B2601 Compact Tractor',
    category: 'Tractors',
    description:
      'Compact 26 HP tractor with a front loader, perfect for small farms, orchards and greenhouses. Easy to transport on a standard trailer.',
    pricePerDay: 60,
    location: 'Raleigh, NC',
    availability: 'available',
    images: [IMAGES.tractors[0], IMAGES.tractors[3]],
    ownerKey: 'demo:user:own-6',
    rating: 4.9,
    reviewCount: 14,
    year: 2023,
    postedDate: '2026-11-28',
    popular: false,
  },
  {
    seedKey: 'demo:eq:eq-007',
    name: 'Claas Jaguar 870 Forage Harvester',
    category: 'Harvesters',
    description:
      'Self-propelled forage harvester for corn and grass silage. Delivers up to 35 tons per hour with excellent chop quality.',
    pricePerDay: 265,
    location: 'Madison, WI',
    availability: 'available',
    images: [IMAGES.harvesters[0], IMAGES.harvesters[2], IMAGES.harvesters[3]],
    ownerKey: 'demo:user:own-7',
    rating: 4.6,
    reviewCount: 8,
    year: 2020,
    postedDate: '2026-11-30',
    popular: false,
  },
  {
    seedKey: 'demo:eq:eq-008',
    name: 'Drip Irrigation Kit — 5 Acre',
    category: 'Irrigation',
    description:
      'Complete drip line system with filter station, pressure pumps and emitters. Cuts water use by up to 60% compared with flood irrigation.',
    pricePerDay: 30,
    location: 'Yuma, AZ',
    availability: 'maintenance',
    images: [IMAGES.irrigation[0], IMAGES.irrigation[3]],
    ownerKey: 'demo:user:own-8',
    rating: 4.3,
    reviewCount: 6,
    year: 2021,
    postedDate: '2026-10-22',
    popular: false,
  },
  {
    seedKey: 'demo:eq:eq-009',
    name: 'Rotavator 6-Feet Rotary Tiller',
    category: 'Cultivators',
    description:
      'Heavy-duty rotary tiller for seedbed preparation. Multi-speed gearbox suits both wet paddy and dry land conditions.',
    pricePerDay: 45,
    location: 'Little Rock, AR',
    availability: 'available',
    images: [IMAGES.cultivators[0], IMAGES.cultivators[1]],
    ownerKey: 'demo:user:own-9',
    rating: 4.2,
    reviewCount: 5,
    year: 2019,
    postedDate: '2026-12-01',
    popular: false,
  },
  {
    seedKey: 'demo:eq:eq-010',
    name: 'Post-Hole Digger & Auger Set',
    category: 'Other Tools',
    description:
      'Tractor-mounted post-hole digger with 9" and 15" augers. Great for fencing, tree planting and vineyard trellis work.',
    pricePerDay: 25,
    location: 'Bend, OR',
    availability: 'available',
    images: [IMAGES.otherTools[0], IMAGES.otherTools[1], IMAGES.otherTools[2]],
    ownerKey: 'demo:user:own-10',
    rating: 4.5,
    reviewCount: 7,
    year: 2022,
    postedDate: '2026-11-18',
    popular: false,
  },
  {
    seedKey: 'demo:eq:eq-011',
    name: 'New Holland T4.75 PowerStar Loader',
    category: 'Tractors',
    description:
      '75 HP loader tractor with quick-attach bucket and pallet forks. Ideal for hay handling, barn chores and heavy loader work.',
    pricePerDay: 110,
    location: 'Springfield, IL',
    availability: 'available',
    images: [IMAGES.tractors[1], IMAGES.tractors[0]],
    ownerKey: 'demo:user:own-1',
    rating: 4.8,
    reviewCount: 12,
    year: 2022,
    postedDate: '2026-11-26',
    popular: false,
  },
  {
    seedKey: 'demo:eq:eq-012',
    name: 'Kuhn Krause Landsman Soil Finisher',
    category: 'Cultivators',
    description:
      '20-foot secondary tillage finisher combining disc gangs, field cultivator shanks and a rolling basket for one-pass seedbed prep.',
    pricePerDay: 90,
    location: 'Springfield, IL',
    availability: 'maintenance',
    images: [IMAGES.cultivators[1], IMAGES.cultivators[0]],
    ownerKey: 'demo:user:own-1',
    rating: 4.6,
    reviewCount: 8,
    year: 2020,
    postedDate: '2026-11-15',
    popular: false,
  },
];

interface SeedTaskInput {
  seedKey: string;
  title: string;
  description: string;
  category: TaskCategory;
  location: string;
  wage: number;
  workDate: string;
  postedDate: string;
  duration: string;
  workersNeeded: number;
  contactName: string;
  contactPhone: string;
  ownerKey: string;
  status: TaskStatus;
  applicantsCount: number;
}

const DEMO_TASKS: SeedTaskInput[] = [
  {
    seedKey: 'demo:task:task-001',
    title: 'Wheat Harvest Crew Needed',
    description:
      'Looking for an experienced crew to harvest 80 acres of winter wheat. Combine operators preferred; meals and on-site lodging provided for the full week.',
    location: 'Wichita, KS',
    workersNeeded: 6,
    duration: '7 days',
    wage: 22,
    workDate: '2026-12-10',
    postedDate: '2026-12-02',
    contactName: 'Elliot Gray',
    contactPhone: '+1 (316) 555-0147',
    category: 'Harvesting',
    ownerKey: 'demo:user:task-1',
    status: 'open',
    applicantsCount: 0,
  },
  {
    seedKey: 'demo:task:task-002',
    title: 'Spring Planting Helpers',
    description:
      'Help plant corn and soybean seedlings across a 40-acre family farm. Tractor experience is a plus but not required — we will train on the job.',
    location: 'Ames, IA',
    workersNeeded: 4,
    duration: '10 days',
    wage: 19,
    workDate: '2026-12-15',
    postedDate: '2026-12-01',
    contactName: 'Ruth Calloway',
    contactPhone: '+1 (515) 555-0172',
    category: 'Planting',
    ownerKey: 'demo:user:task-2',
    status: 'open',
    applicantsCount: 0,
  },
  {
    seedKey: 'demo:task:task-003',
    title: 'Vineyard Pruning & Trellising',
    description:
      'Seasonal work pruning vines and repairing trellis wire on a 12-acre vineyard. Careful hand work with shears; tools provided.',
    location: 'Paso Robles, CA',
    workersNeeded: 8,
    duration: '14 days',
    wage: 21,
    workDate: '2026-12-12',
    postedDate: '2026-11-29',
    contactName: 'Marco Bellini',
    contactPhone: '+1 (805) 555-0128',
    category: 'General Labor',
    ownerKey: 'demo:user:task-3',
    status: 'open',
    applicantsCount: 0,
  },
  {
    seedKey: 'demo:task:task-004',
    title: 'Irrigation Line Installation',
    description:
      'Install and test drip irrigation lines across 25 acres of vegetable beds. Reading a layout plan helps; a crew lead will be on site.',
    location: 'Yuma, AZ',
    workersNeeded: 3,
    duration: '5 days',
    wage: 24,
    workDate: '2026-12-09',
    postedDate: '2026-11-27',
    contactName: 'Priya Raman',
    contactPhone: '+1 (928) 555-0159',
    category: 'Irrigation',
    ownerKey: 'demo:user:task-4',
    status: 'open',
    applicantsCount: 0,
  },
  {
    seedKey: 'demo:task:task-005',
    title: 'Vegetable Weeding Crew',
    description:
      'Hand-weeding and hoeing rows of organic carrots and lettuce. Flexible start dates; work four to six hours each morning.',
    location: 'Salinas, CA',
    workersNeeded: 5,
    duration: '12 days',
    wage: 18,
    workDate: '2026-12-14',
    postedDate: '2026-11-24',
    contactName: 'Ana Reyes',
    contactPhone: '+1 (831) 555-0136',
    category: 'Weeding',
    ownerKey: 'demo:user:task-5',
    status: 'open',
    applicantsCount: 0,
  },
  {
    seedKey: 'demo:task:task-006',
    title: 'Cattle Herding & Fence Repair',
    description:
      'Rotate cattle between summer pastures and repair storm-damaged fencing. Horseback or ATV experience preferred for the herding days.',
    location: 'Bend, OR',
    workersNeeded: 2,
    duration: '8 days',
    wage: 25,
    workDate: '2026-12-11',
    postedDate: '2026-11-21',
    contactName: 'Wade Trumbull',
    contactPhone: '+1 (541) 555-0118',
    category: 'Livestock',
    ownerKey: 'demo:user:task-6',
    status: 'open',
    applicantsCount: 0,
  },
  {
    seedKey: 'demo:task:task-007',
    title: 'Hay Baling & Stacking Crew',
    description:
      'Load, haul, and stack square alfalfa bales in the north barn before winter rain arrives. Tractor trailer operator on site.',
    location: 'Springfield, IL',
    workersNeeded: 3,
    duration: '6 days',
    wage: 21,
    workDate: '2026-12-08',
    postedDate: '2026-11-30',
    contactName: 'Alex Morgan',
    contactPhone: '+1 (217) 555-0100',
    category: 'Harvesting',
    ownerKey: 'demo:user:farmer-me',
    status: 'open',
    applicantsCount: 2,
  },
  {
    seedKey: 'demo:task:task-008',
    title: 'Fence Line Clearing & Bracing',
    description:
      'Clear overgrown brush along 600 yards of perimeter pasture fence and set treated corner posts. Post driver provided.',
    location: 'Springfield, IL',
    workersNeeded: 2,
    duration: '4 days',
    wage: 20,
    workDate: '2026-12-06',
    postedDate: '2026-11-22',
    contactName: 'Alex Morgan',
    contactPhone: '+1 (217) 555-0100',
    category: 'General Labor',
    ownerKey: 'demo:user:farmer-me',
    status: 'filled',
    applicantsCount: 2,
  },
];

interface SeedRentalInput {
  seedKey: string;
  equipmentKey: string;
  renterKey: string;
  ownerKey: string;
  startDate: string;
  endDate: string;
  days: number;
  dailyRateSnapshot: number;
  totalPrice: number;
  status: RentalStatus;
  message: string;
  approvedAt?: Date | null;
  declinedAt?: Date | null;
  returnRequestedByRenterAt?: Date | null;
  completedAt?: Date | null;
}

const DEMO_RENTALS: SeedRentalInput[] = [
  {
    seedKey: 'demo:rental:req-001',
    equipmentKey: 'demo:eq:eq-001',
    renterKey: 'demo:user:farmer-me',
    ownerKey: 'demo:user:own-1',
    startDate: '2026-12-09',
    endDate: '2026-12-12',
    days: 3,
    dailyRateSnapshot: 85,
    totalPrice: 255,
    status: 'pending',
    message: 'Need it for late-season cover crop prep on our north 30 acres.',
  },
  {
    seedKey: 'demo:rental:req-002',
    equipmentKey: 'demo:eq:eq-011',
    renterKey: 'demo:user:renter-2',
    ownerKey: 'demo:user:own-1',
    startDate: '2026-12-04',
    endDate: '2026-12-08',
    days: 4,
    dailyRateSnapshot: 110,
    totalPrice: 440,
    status: 'approved',
    message: 'Moving round bales into winter storage.',
    approvedAt: new Date('2026-12-03T14:00:00.000Z'),
  },
  {
    seedKey: 'demo:rental:req-003',
    equipmentKey: 'demo:eq:eq-004',
    renterKey: 'demo:user:farmer-me',
    ownerKey: 'demo:user:own-4',
    startDate: '2026-12-04',
    endDate: '2026-12-08',
    days: 4,
    dailyRateSnapshot: 55,
    totalPrice: 220,
    status: 'approved',
    message: 'Discing corn stalks before winter.',
    approvedAt: new Date('2026-12-03T16:30:00.000Z'),
  },
  {
    seedKey: 'demo:rental:req-004',
    equipmentKey: 'demo:eq:eq-003',
    renterKey: 'demo:user:farmer-me',
    ownerKey: 'demo:user:own-3',
    startDate: '2026-11-14',
    endDate: '2026-11-19',
    days: 5,
    dailyRateSnapshot: 65,
    totalPrice: 325,
    status: 'completed',
    message: 'Seeding winter cover wheat.',
    approvedAt: new Date('2026-11-12T10:00:00.000Z'),
    returnRequestedByRenterAt: new Date('2026-11-19T12:00:00.000Z'),
    completedAt: new Date('2026-11-19T16:00:00.000Z'),
  },
  {
    seedKey: 'demo:rental:req-005',
    equipmentKey: 'demo:eq:eq-005',
    renterKey: 'demo:user:farmer-me',
    ownerKey: 'demo:user:own-5',
    startDate: '2026-11-02',
    endDate: '2026-11-04',
    days: 2,
    dailyRateSnapshot: 40,
    totalPrice: 80,
    status: 'declined',
    message: 'Looking for weekend pickup if possible.',
    declinedAt: new Date('2026-11-01T11:00:00.000Z'),
  },
  {
    seedKey: 'demo:rental:req-006',
    equipmentKey: 'demo:eq:eq-012',
    renterKey: 'demo:user:renter-3',
    ownerKey: 'demo:user:own-1',
    startDate: '2026-12-12',
    endDate: '2026-12-15',
    days: 3,
    dailyRateSnapshot: 90,
    totalPrice: 270,
    status: 'pending',
    message: 'Can pick up early Saturday morning.',
  },
];

interface SeedNotificationInput {
  seedKey: string;
  userKey: string;
  title: string;
  body: string;
  type: NotificationType;
  read: boolean;
}

const DEMO_NOTIFICATIONS: SeedNotificationInput[] = [
  {
    seedKey: 'demo:notif:ntf-1',
    userKey: 'demo:user:farmer-me',
    title: 'Rental approved',
    body: 'Sofia Delgado approved your request for the Lemken Rubin cultivator (Dec 4–8).',
    type: 'rental',
    read: false,
  },
  {
    seedKey: 'demo:notif:ntf-2',
    userKey: 'demo:user:farmer-me',
    title: 'New applicants',
    body: '2 workers applied for your “Hay Baling & Stacking Crew” task.',
    type: 'task',
    read: false,
  },
  {
    seedKey: 'demo:notif:ntf-3',
    userKey: 'demo:user:farmer-me',
    title: 'Equipment near you',
    body: 'A Kubota B2601 compact tractor is now listed nearby.',
    type: 'system',
    read: true,
  },
  {
    seedKey: 'demo:notif:ontf-1',
    userKey: 'demo:user:own-1',
    title: 'New rental request',
    body: 'Alex Morgan requested your John Deere 5055E Utility Tractor for 3 days.',
    type: 'rental',
    read: false,
  },
  {
    seedKey: 'demo:notif:ontf-2',
    userKey: 'demo:user:own-1',
    title: 'New rental request',
    body: 'Tom Becker requested your Kuhn Krause Landsman Soil Finisher for 3 days.',
    type: 'rental',
    read: false,
  },
  {
    seedKey: 'demo:notif:ontf-3',
    userKey: 'demo:user:own-1',
    title: 'Maintenance reminder',
    body: 'Your Kuhn Krause Soil Finisher is currently marked under maintenance.',
    type: 'system',
    read: true,
  },
];

export async function runDemoSeed(
  options: { manualCli?: boolean } = {}
): Promise<DemoSeedSummary> {
  const summary: DemoSeedSummary = {
    skipped: false,
    inserted: {
      users: 0,
      equipment: 0,
      tasks: 0,
      taskApplications: 0,
      rentals: 0,
      savedEquipment: 0,
      notifications: 0,
    },
  };

  if (!isDemoSeedAllowed(options)) {
    summary.skipped = true;
    summary.reason =
      'Demo seeding is disabled in production unless ALLOW_DEMO_SEED=true is explicitly set.';
    console.warn(`[FarmEase Seed] Skipped: ${summary.reason}`);
    return summary;
  }

  const conn = await connectDatabase();
  if (!conn) {
    summary.skipped = true;
    summary.reason = 'Database is not connected or MONGODB_URI is not configured.';
    console.warn(`[FarmEase Seed] Skipped: ${summary.reason}`);
    return summary;
  }

  const demoPasswordHash = await bcrypt.hash('DemoFarm@123', 12);

  // 1. Users (idempotent via seedKey + $setOnInsert)
  const userIdsByKey = new Map<string, Types.ObjectId>();
  for (const user of DEMO_USERS) {
    const existingByEmail = await User.findOne({ email: user.email }).select('_id seedKey').lean();
    if (existingByEmail && !existingByEmail.seedKey) {
      userIdsByKey.set(user.seedKey, existingByEmail._id as Types.ObjectId);
      continue;
    }

    const result = await User.updateOne(
      { seedKey: user.seedKey },
      {
        $setOnInsert: {
          seedKey: user.seedKey,
          fullName: user.fullName,
          email: user.email,
          passwordHash: demoPasswordHash,
          phone: user.phone,
          location: user.location,
          farmName: user.farmName,
          bio: user.bio,
          primaryRole: user.primaryRole,
          roles: user.roles,
          rating: user.rating,
          reviewCount: user.reviewCount,
          joinedYear: user.joinedYear,
        },
      },
      { upsert: true }
    );
    summary.inserted.users += result.upsertedCount;

    const doc = await User.findOne({ seedKey: user.seedKey }).select('_id').lean();
    if (doc) {
      userIdsByKey.set(user.seedKey, doc._id as Types.ObjectId);
    }
  }

  // 2. Equipment (idempotent via seedKey + $setOnInsert)
  const equipmentIdsByKey = new Map<string, Types.ObjectId>();
  for (const eq of DEMO_EQUIPMENT) {
    const ownerId = userIdsByKey.get(eq.ownerKey);
    if (!ownerId) continue;

    const result = await Equipment.updateOne(
      { seedKey: eq.seedKey },
      {
        $setOnInsert: {
          seedKey: eq.seedKey,
          name: eq.name,
          category: eq.category,
          description: eq.description,
          pricePerDay: eq.pricePerDay,
          location: eq.location,
          availability: eq.availability,
          images: eq.images.map((url) => ({ url, publicId: null })),
          owner: ownerId,
          rating: eq.rating,
          reviewCount: eq.reviewCount,
          year: eq.year,
          postedDate: eq.postedDate,
          popular: eq.popular,
          bookingVersion: 0,
        },
      },
      { upsert: true }
    );
    summary.inserted.equipment += result.upsertedCount;

    const doc = await Equipment.findOne({ seedKey: eq.seedKey }).select('_id').lean();
    if (doc) {
      equipmentIdsByKey.set(eq.seedKey, doc._id as Types.ObjectId);
    }
  }

  // 3. Farming Tasks (idempotent via seedKey + $setOnInsert)
  const taskIdsByKey = new Map<string, Types.ObjectId>();
  for (const task of DEMO_TASKS) {
    const ownerId = userIdsByKey.get(task.ownerKey);
    if (!ownerId) continue;

    const result = await FarmingTask.updateOne(
      { seedKey: task.seedKey },
      {
        $setOnInsert: {
          seedKey: task.seedKey,
          title: task.title,
          description: task.description,
          category: task.category,
          location: task.location,
          wage: task.wage,
          workDate: task.workDate,
          postedDate: task.postedDate,
          duration: task.duration,
          workersNeeded: task.workersNeeded,
          contactName: task.contactName,
          contactPhone: task.contactPhone,
          owner: ownerId,
          status: task.status,
          applicantsCount: task.applicantsCount,
        },
      },
      { upsert: true }
    );
    summary.inserted.tasks += result.upsertedCount;

    const doc = await FarmingTask.findOne({ seedKey: task.seedKey }).select('_id').lean();
    if (doc) {
      taskIdsByKey.set(task.seedKey, doc._id as Types.ObjectId);
    }
  }

  // 4. Task Applications (idempotent via seedKey + $setOnInsert; honors unique { task, applicant })
  const applicationSeeds = [
    {
      seedKey: 'demo:taskapp:task-007:renter-2',
      taskKey: 'demo:task:task-007',
      applicantKey: 'demo:user:renter-2',
      message: 'Experienced stacking square bales and driving wagons.',
      status: 'applied' as const,
    },
    {
      seedKey: 'demo:taskapp:task-007:renter-3',
      taskKey: 'demo:task:task-007',
      applicantKey: 'demo:user:renter-3',
      message: 'Available all 6 days with early morning starts.',
      status: 'applied' as const,
    },
    {
      seedKey: 'demo:taskapp:task-008:renter-2',
      taskKey: 'demo:task:task-008',
      applicantKey: 'demo:user:renter-2',
      message: 'Have my own work gloves and chainsaw certification.',
      status: 'accepted' as const,
    },
    {
      seedKey: 'demo:taskapp:task-008:renter-3',
      taskKey: 'demo:task:task-008',
      applicantKey: 'demo:user:renter-3',
      message: 'Happy to help set corner posts and stretch wire.',
      status: 'accepted' as const,
    },
  ];

  for (const appSeed of applicationSeeds) {
    const taskId = taskIdsByKey.get(appSeed.taskKey);
    const applicantId = userIdsByKey.get(appSeed.applicantKey);
    if (!taskId || !applicantId) continue;

    const existingPair = await TaskApplication.findOne({
      task: taskId,
      applicant: applicantId,
    })
      .select('_id')
      .lean();
    if (existingPair) continue;

    const result = await TaskApplication.updateOne(
      { seedKey: appSeed.seedKey },
      {
        $setOnInsert: {
          seedKey: appSeed.seedKey,
          task: taskId,
          applicant: applicantId,
          message: appSeed.message,
          status: appSeed.status,
        },
      },
      { upsert: true }
    );
    summary.inserted.taskApplications += result.upsertedCount;
  }

  // 5. Rental Requests (idempotent via seedKey + $setOnInsert)
  for (const rental of DEMO_RENTALS) {
    const equipmentId = equipmentIdsByKey.get(rental.equipmentKey);
    const renterId = userIdsByKey.get(rental.renterKey);
    const ownerId = userIdsByKey.get(rental.ownerKey);
    if (!equipmentId || !renterId || !ownerId) continue;

    const result = await RentalRequest.updateOne(
      { seedKey: rental.seedKey },
      {
        $setOnInsert: {
          seedKey: rental.seedKey,
          equipment: equipmentId,
          renter: renterId,
          owner: ownerId,
          startDate: rental.startDate,
          endDate: rental.endDate,
          startDateUtc: parseIsoDateUtcMidnight(rental.startDate),
          endDateExclusiveUtc: parseIsoDateUtcMidnight(rental.endDate),
          days: rental.days,
          dailyRateSnapshot: rental.dailyRateSnapshot,
          totalPrice: rental.totalPrice,
          status: rental.status,
          message: rental.message,
          bookingVersion: 0,
          approvedAt: rental.approvedAt ?? null,
          declinedAt: rental.declinedAt ?? null,
          cancelledAt: null,
          cancelledBy: null,
          returnRequestedByRenterAt: rental.returnRequestedByRenterAt ?? null,
          completedAt: rental.completedAt ?? null,
          completedByAdminOverride: false,
        },
      },
      { upsert: true }
    );
    summary.inserted.rentals += result.upsertedCount;
  }

  // 6. Saved Equipment (idempotent via seedKey + $setOnInsert; honors unique { user, equipment })
  const savedSeeds = [
    {
      seedKey: 'demo:saved:farmer-me:eq-001',
      userKey: 'demo:user:farmer-me',
      equipmentKey: 'demo:eq:eq-001',
    },
    {
      seedKey: 'demo:saved:farmer-me:eq-002',
      userKey: 'demo:user:farmer-me',
      equipmentKey: 'demo:eq:eq-002',
    },
  ];

  for (const saved of savedSeeds) {
    const userId = userIdsByKey.get(saved.userKey);
    const equipmentId = equipmentIdsByKey.get(saved.equipmentKey);
    if (!userId || !equipmentId) continue;

    const existingPair = await SavedEquipment.findOne({
      user: userId,
      equipment: equipmentId,
    })
      .select('_id')
      .lean();
    if (existingPair) continue;

    const result = await SavedEquipment.updateOne(
      { seedKey: saved.seedKey },
      {
        $setOnInsert: {
          seedKey: saved.seedKey,
          user: userId,
          equipment: equipmentId,
        },
      },
      { upsert: true }
    );
    summary.inserted.savedEquipment += result.upsertedCount;
  }

  // 7. Notifications (idempotent via seedKey + $setOnInsert)
  for (const notif of DEMO_NOTIFICATIONS) {
    const userId = userIdsByKey.get(notif.userKey);
    if (!userId) continue;

    const result = await Notification.updateOne(
      { seedKey: notif.seedKey },
      {
        $setOnInsert: {
          seedKey: notif.seedKey,
          user: userId,
          title: notif.title,
          body: notif.body,
          type: notif.type,
          read: notif.read,
          relatedModel: null,
          relatedId: null,
        },
      },
      { upsert: true }
    );
    summary.inserted.notifications += result.upsertedCount;
  }

  return summary;
}
