export type EquipmentCategory =
  | 'Tractors'
  | 'Harvesters'
  | 'Seed Drills'
  | 'Cultivators'
  | 'Irrigation'
  | 'Other Tools';

export type AvailabilityStatus = 'available' | 'maintenance';

export type RentalRequestStatus =
  | 'pending'
  | 'approved'
  | 'declined'
  | 'cancelled'
  | 'completed';

export type TaskStatus = 'open' | 'filled' | 'closed';

export type TaskApplicationStatus = 'applied' | 'accepted' | 'rejected' | 'withdrawn';

export type UserRole = 'farmer' | 'owner' | 'admin';

export interface UserProfile {
  id: string;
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

export interface EquipmentImage {
  url: string;
  publicId?: string | null;
}

export interface BookedRange {
  startDate: string;
  endDate: string;
}

export interface EquipmentOwner {
  id: string;
  name: string;
  location: string;
  farmName?: string;
  phone?: string | null;
  rating: number | null;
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
  imageItems: EquipmentImage[];
  owner: EquipmentOwner;
  rating: number | null;
  reviews: number;
  year: number;
  postedDate: string;
  popular?: boolean;
  bookingVersion?: number;
  isBookedToday?: boolean;
  availableForRequestedDates?: boolean;
  bookedRanges?: BookedRange[];
}

export interface FarmingTask {
  id: string;
  title: string;
  description: string;
  location: string;
  workersNeeded: number;
  duration: string;
  wage: number;
  workDate?: string;
  postedDate: string;
  contactName: string | null;
  contactPhone: string | null;
  canViewContact?: boolean;
  category:
    | 'Planting'
    | 'Harvesting'
    | 'Weeding'
    | 'Irrigation'
    | 'General Labor'
    | 'Livestock';
  ownerId?: string;
  status?: TaskStatus;
  applicants?: number;
  applied?: boolean;
  applicationStatus?: TaskApplicationStatus | null;
}

export interface TaskApplicantSummary {
  id: string;
  fullName: string;
  phone?: string;
  location?: string;
  farmName?: string;
  bio?: string;
  rating: number | null;
  reviewCount: number;
}

export interface TaskApplicationItem {
  id: string;
  taskId: string;
  status: TaskApplicationStatus;
  message: string;
  createdAt: string;
  applicant: TaskApplicantSummary | null;
}

export interface MyTaskApplicationItem {
  id: string;
  status: TaskApplicationStatus;
  message: string;
  appliedAt: string;
  task: FarmingTask;
}

export interface RentalRequest {
  id: string;
  equipmentId: string;
  equipmentName: string;
  equipmentCategory?: string | null;
  equipmentLocation?: string | null;
  equipmentImage: string;
  equipmentAvailability?: AvailabilityStatus | null;
  renterId: string;
  renterName: string;
  renterPhone: string;
  ownerId: string;
  ownerName: string;
  ownerPhone?: string | null;
  startDate: string;
  endDate: string;
  days: number;
  dailyRateSnapshot?: number;
  totalPrice: number;
  status: RentalRequestStatus;
  message?: string;
  returnRequestedByRenterAt?: string | null;
  approvedAt?: string | null;
  declinedAt?: string | null;
  cancelledAt?: string | null;
  completedAt?: string | null;
}

export interface Notification {
  id: string;
  title: string;
  body: string;
  time: string;
  type: 'rental' | 'task' | 'system';
  read: boolean;
  relatedModel?: string | null;
  relatedId?: string | null;
  createdAt?: string;
}

export interface HealthStatus {
  ok: boolean;
  service: string;
  environment: string;
  timezone: string;
  todayIst: string;
  database: string;
  databaseWarning?: string;
  cloudinary: 'configured' | 'unconfigured';
}
