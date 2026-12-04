export type EquipmentCategory =
  | 'Tractors'
  | 'Harvesters'
  | 'Seed Drills'
  | 'Cultivators'
  | 'Irrigation'
  | 'Other Tools';

export type AvailabilityStatus = 'available' | 'rented' | 'maintenance';

export type RentalRequestStatus = 'pending' | 'approved' | 'declined' | 'completed';

export interface EquipmentOwner {
  id: string;
  name: string;
  location: string;
  phone: string;
  rating: number;
  reviews: number;
  joinedYear: number;
}

export interface Equipment {
  id: string;
  name: string;
  category: EquipmentCategory;
  description: string;
  pricePerDay: number;
  location: string;
  availability: AvailabilityStatus;
  images: string[];
  owner: EquipmentOwner;
  rating: number;
  reviews: number;
  year: number;
  postedDate: string;
  popular?: boolean;
}

export interface FarmingTask {
  id: string;
  title: string;
  description: string;
  location: string;
  workersNeeded: number;
  duration: string;
  wage: number;
  postedDate: string;
  contactName: string;
  contactPhone: string;
  category: 'Planting' | 'Harvesting' | 'Weeding' | 'Irrigation' | 'General Labor' | 'Livestock';
  applied?: boolean;
}

export interface RentalRequest {
  id: string;
  equipmentId: string;
  equipmentName: string;
  equipmentImage: string;
  renterName: string;
  renterPhone: string;
  startDate: string;
  days: number;
  totalPrice: number;
  status: RentalRequestStatus;
  message?: string;
}

export interface PostedTask {
  id: string;
  title: string;
  location: string;
  workersNeeded: number;
  applicants: number;
  duration: string;
  status: 'open' | 'filled' | 'closed';
  postedDate: string;
}

export interface Notification {
  id: string;
  title: string;
  body: string;
  time: string;
  type: 'rental' | 'task' | 'system';
  read: boolean;
}
