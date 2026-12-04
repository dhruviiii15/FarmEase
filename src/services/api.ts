import type {
  AvailabilityStatus,
  BookedRange,
  Equipment,
  EquipmentCategory,
  EquipmentImage,
  FarmingTask,
  HealthStatus,
  MyTaskApplicationItem,
  Notification,
  RentalRequest,
  RentalRequestStatus,
  TaskApplicationItem,
  TaskApplicationStatus,
  TaskStatus,
  UserProfile,
  UserRole,
} from '@/types';
import { formatRelativeTime } from '@/utils/date';

export class ApiError extends Error {
  status: number;
  code: string;
  details?: unknown;

  constructor(message: string, status: number, code = 'API_ERROR', details?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

type UnauthorizedHandler = () => void;
let unauthorizedHandler: UnauthorizedHandler | null = null;

export function setUnauthorizedHandler(handler: UnauthorizedHandler | null): void {
  unauthorizedHandler = handler;
}

export function getFriendlyErrorMessage(
  err: unknown,
  fallback = 'Something went wrong. Please try again.'
): string {
  if (err instanceof ApiError) {
    if (err.code === 'DATABASE_UNAVAILABLE') {
      return 'Database is currently unavailable. Configure a MongoDB Atlas connection to save or load live records.';
    }
    if (err.code === 'AUTH_UNCONFIGURED') {
      return 'Authentication service is not configured on the server yet.';
    }
    if (err.code === 'CLOUDINARY_UNCONFIGURED') {
      return 'Cloudinary image storage is not configured on the server yet.';
    }
    return err.message || fallback;
  }
  if (err instanceof Error && err.message) {
    return err.message;
  }
  return fallback;
}

interface RequestOptions extends Omit<RequestInit, 'body'> {
  body?: unknown;
  skipUnauthorizedCallback?: boolean;
}

async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { body, headers, skipUnauthorizedCallback, ...rest } = options;
  const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;

  const requestHeaders = new Headers(headers);
  if (!requestHeaders.has('X-Requested-With')) {
    requestHeaders.set('X-Requested-With', 'XMLHttpRequest');
  }
  if (!isFormData && body !== undefined && !requestHeaders.has('Content-Type')) {
    requestHeaders.set('Content-Type', 'application/json');
  }

  let response: Response;
  try {
    response = await fetch(path, {
      ...rest,
      credentials: 'include',
      headers: requestHeaders,
      body:
        body === undefined
          ? undefined
          : isFormData
            ? (body as FormData)
            : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(
      'Unable to reach the FarmEase server. Check your connection and try again.',
      0,
      'NETWORK_ERROR'
    );
  }

  const contentType = response.headers.get('content-type') || '';
  let payload: unknown = null;
  if (contentType.includes('application/json')) {
    try {
      payload = await response.json();
    } catch {
      payload = null;
    }
  }

  if (!response.ok) {
    const payloadObj =
      payload && typeof payload === 'object'
        ? (payload as {
            error?: string | { message?: string; code?: string; details?: unknown };
            message?: string;
            code?: string;
            details?: unknown;
          })
        : null;

    const rawErr = payloadObj?.error;
    const nestedErr = rawErr && typeof rawErr === 'object' ? rawErr : undefined;

    const message =
      (typeof rawErr === 'string' && rawErr.trim() ? rawErr : undefined) ||
      nestedErr?.message ||
      (typeof payloadObj?.message === 'string' && payloadObj.message.trim()
        ? payloadObj.message
        : undefined) ||
      (response.status === 503
        ? 'Service is temporarily unavailable.'
        : `Request failed (${response.status}).`);

    const code =
      (typeof payloadObj?.code === 'string' ? payloadObj.code : undefined) ||
      nestedErr?.code ||
      `HTTP_${response.status}`;

    const details =
      payloadObj?.details !== undefined ? payloadObj.details : nestedErr?.details;

    if (response.status === 401 && !skipUnauthorizedCallback && unauthorizedHandler) {
      unauthorizedHandler();
    }

    throw new ApiError(message, response.status, code, details);
  }

  return payload as T;
}

// --- Serializers from server payloads to frontend types ---

interface RawUser {
  id: string;
  fullName: string;
  email: string;
  phone?: string;
  location?: string;
  farmName?: string;
  bio?: string;
  primaryRole?: UserRole;
  roles?: UserRole[];
  rating?: number | null;
  reviewCount?: number;
  joinedYear?: number;
}

function mapUser(raw: RawUser): UserProfile {
  return {
    id: raw.id,
    fullName: raw.fullName ?? '',
    email: raw.email ?? '',
    phone: raw.phone ?? '',
    location: raw.location ?? '',
    farmName: raw.farmName ?? '',
    bio: raw.bio ?? '',
    primaryRole: raw.primaryRole ?? 'farmer',
    roles: Array.isArray(raw.roles) && raw.roles.length > 0 ? raw.roles : ['farmer'],
    rating: raw.rating ?? null,
    reviewCount: raw.reviewCount ?? 0,
    joinedYear: raw.joinedYear ?? new Date().getFullYear(),
  };
}

interface RawEquipmentImage {
  url: string;
  publicId?: string | null;
}

interface RawEquipment {
  id: string;
  name: string;
  category: EquipmentCategory;
  description: string;
  pricePerDay: number;
  location: string;
  availability: AvailabilityStatus;
  images: Array<RawEquipmentImage | string>;
  owner: {
    id: string;
    name?: string;
    location?: string;
    farmName?: string;
    phone?: string | null;
    rating?: number | null;
    reviews?: number;
    joinedYear?: number;
  };
  rating?: number | null;
  reviews?: number;
  year: number;
  postedDate: string;
  popular?: boolean;
  bookingVersion?: number;
  isBookedToday?: boolean;
  availableForRequestedDates?: boolean;
  bookedRanges?: BookedRange[];
}

export function mapEquipment(raw: RawEquipment): Equipment {
  const imageItems: EquipmentImage[] = (raw.images ?? []).map((img) =>
    typeof img === 'string'
      ? { url: img, publicId: null }
      : { url: img.url, publicId: img.publicId ?? null }
  );

  return {
    id: raw.id,
    name: raw.name,
    category: raw.category,
    description: raw.description,
    pricePerDay: raw.pricePerDay,
    location: raw.location,
    availability: raw.availability === 'maintenance' ? 'maintenance' : 'available',
    images: imageItems.map((i) => i.url),
    imageItems,
    owner: {
      id: raw.owner?.id ?? '',
      name: raw.owner?.name ?? 'Equipment Owner',
      location: raw.owner?.location ?? '',
      farmName: raw.owner?.farmName,
      phone: raw.owner?.phone ?? null,
      rating: raw.owner?.rating ?? null,
      reviews: raw.owner?.reviews ?? 0,
      joinedYear: raw.owner?.joinedYear ?? new Date().getFullYear(),
    },
    rating: raw.rating ?? null,
    reviews: raw.reviews ?? 0,
    year: raw.year,
    postedDate: raw.postedDate,
    popular: Boolean(raw.popular),
    bookingVersion: raw.bookingVersion,
    isBookedToday: raw.isBookedToday,
    availableForRequestedDates: raw.availableForRequestedDates,
    bookedRanges: raw.bookedRanges,
  };
}

interface RawTask {
  id: string;
  title: string;
  description: string;
  category: FarmingTask['category'];
  location: string;
  wage: number;
  workDate?: string;
  postedDate: string;
  duration: string;
  workersNeeded: number;
  ownerId?: string;
  status?: TaskStatus;
  applicantsCount?: number;
  applicants?: number;
  applied?: boolean;
  applicationStatus?: TaskApplicationStatus | null;
  canViewContact?: boolean;
  contactName?: string | null;
  contactPhone?: string | null;
}

export function mapTask(raw: RawTask): FarmingTask {
  return {
    id: raw.id,
    title: raw.title,
    description: raw.description,
    category: raw.category,
    location: raw.location,
    wage: raw.wage,
    workDate: raw.workDate,
    postedDate: raw.postedDate,
    duration: raw.duration,
    workersNeeded: raw.workersNeeded,
    ownerId: raw.ownerId,
    status: raw.status ?? 'open',
    applicants: raw.applicantsCount ?? raw.applicants ?? 0,
    applied: Boolean(raw.applied),
    applicationStatus: raw.applicationStatus ?? null,
    canViewContact: raw.canViewContact,
    contactName: raw.contactName ?? null,
    contactPhone: raw.contactPhone ?? null,
  };
}

interface RawRental {
  id: string;
  equipmentId: string;
  equipmentName?: string | null;
  equipmentCategory?: string | null;
  equipmentLocation?: string | null;
  equipmentImage?: string | null;
  equipmentAvailability?: AvailabilityStatus | null;
  renterId: string;
  renterName?: string | null;
  renterPhone?: string | null;
  ownerId: string;
  ownerName?: string | null;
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

function mapRental(raw: RawRental): RentalRequest {
  return {
    id: raw.id,
    equipmentId: raw.equipmentId,
    equipmentName: raw.equipmentName ?? 'Equipment listing',
    equipmentCategory: raw.equipmentCategory ?? null,
    equipmentLocation: raw.equipmentLocation ?? null,
    equipmentImage: raw.equipmentImage ?? '',
    equipmentAvailability: raw.equipmentAvailability ?? null,
    renterId: raw.renterId,
    renterName: raw.renterName ?? 'Farmer',
    renterPhone: raw.renterPhone ?? '',
    ownerId: raw.ownerId,
    ownerName: raw.ownerName ?? 'Owner',
    ownerPhone: raw.ownerPhone ?? null,
    startDate: raw.startDate,
    endDate: raw.endDate,
    days: raw.days,
    dailyRateSnapshot: raw.dailyRateSnapshot,
    totalPrice: raw.totalPrice,
    status: raw.status,
    message: raw.message,
    returnRequestedByRenterAt: raw.returnRequestedByRenterAt ?? null,
    approvedAt: raw.approvedAt ?? null,
    declinedAt: raw.declinedAt ?? null,
    cancelledAt: raw.cancelledAt ?? null,
    completedAt: raw.completedAt ?? null,
  };
}

interface RawNotification {
  id: string;
  title: string;
  body: string;
  type: 'rental' | 'task' | 'system';
  read: boolean;
  relatedModel?: string | null;
  relatedId?: string | null;
  createdAt?: string;
}

function mapNotification(raw: RawNotification): Notification {
  return {
    id: raw.id,
    title: raw.title,
    body: raw.body,
    type: raw.type ?? 'system',
    read: Boolean(raw.read),
    relatedModel: raw.relatedModel ?? null,
    relatedId: raw.relatedId ?? null,
    createdAt: raw.createdAt,
    time: formatRelativeTime(raw.createdAt),
  };
}

// --- API endpoints ---

export const api = {
  health: () => apiRequest<HealthStatus>('/api/health', { skipUnauthorizedCallback: true }),

  auth: {
    me: async (): Promise<UserProfile> => {
      const data = await apiRequest<{ user: RawUser }>('/api/auth/me', {
        skipUnauthorizedCallback: true,
      });
      return mapUser(data.user);
    },
    login: async (input: { email: string; password: string }): Promise<UserProfile> => {
      const data = await apiRequest<{ user: RawUser }>('/api/auth/login', {
        method: 'POST',
        body: input,
        skipUnauthorizedCallback: true,
      });
      return mapUser(data.user);
    },
    register: async (input: {
      fullName: string;
      email: string;
      phone: string;
      password: string;
      role: 'farmer' | 'owner';
      location?: string;
      farmName?: string;
    }): Promise<UserProfile> => {
      const data = await apiRequest<{ user: RawUser }>('/api/auth/register', {
        method: 'POST',
        body: {
          fullName: input.fullName,
          email: input.email,
          phone: input.phone,
          password: input.password,
          primaryRole: input.role,
          location: input.location,
          farmName: input.farmName,
        },
        skipUnauthorizedCallback: true,
      });
      return mapUser(data.user);
    },
    logout: () =>
      apiRequest<{ ok: boolean; message: string }>('/api/auth/logout', {
        method: 'POST',
        skipUnauthorizedCallback: true,
      }),
    forgotPassword: (email: string) =>
      apiRequest<{ ok: boolean; message: string }>('/api/auth/forgot-password', {
        method: 'POST',
        body: { email },
        skipUnauthorizedCallback: true,
      }),
    resetPassword: (input: { token: string; newPassword: string }) =>
      apiRequest<{ ok: boolean; message: string }>('/api/auth/reset-password', {
        method: 'POST',
        body: input,
        skipUnauthorizedCallback: true,
      }),
  },

  profile: {
    get: async (): Promise<UserProfile> => {
      const data = await apiRequest<{ user: RawUser }>('/api/profile');
      return mapUser(data.user);
    },
    update: async (updates: {
      fullName?: string;
      phone?: string;
      location?: string;
      farmName?: string;
      bio?: string;
      primaryRole?: 'farmer' | 'owner';
    }): Promise<UserProfile> => {
      const data = await apiRequest<{ user: RawUser }>('/api/profile', {
        method: 'PATCH',
        body: updates,
      });
      return mapUser(data.user);
    },
    enableOwner: async (input?: {
      farmName?: string;
      phone?: string;
      location?: string;
      primaryRole?: 'farmer' | 'owner';
    }): Promise<UserProfile> => {
      const data = await apiRequest<{ user: RawUser }>('/api/profile/enable-owner', {
        method: 'POST',
        body: input ?? {},
      });
      return mapUser(data.user);
    },
    switchPrimaryRole: async (primaryRole: 'farmer' | 'owner'): Promise<UserProfile> => {
      const data = await apiRequest<{ user: RawUser }>('/api/profile/primary-role', {
        method: 'PATCH',
        body: { primaryRole },
      });
      return mapUser(data.user);
    },
  },

  uploads: {
    uploadEquipmentImages: async (files: File[]): Promise<EquipmentImage[]> => {
      const formData = new FormData();
      for (const file of files) {
        formData.append('images', file);
      }
      const data = await apiRequest<{ images: EquipmentImage[] }>(
        '/api/uploads/equipment-images',
        {
          method: 'POST',
          body: formData,
        }
      );
      return data.images;
    },
    deleteEquipmentImage: (input: { publicId: string; equipmentId?: string }) =>
      apiRequest<{ ok: boolean; publicId: string }>('/api/uploads/equipment-images', {
        method: 'DELETE',
        body: input,
      }),
  },

  equipment: {
    list: async (params?: {
      search?: string;
      category?: string;
      location?: string;
      availability?: string;
      startDate?: string;
      endDate?: string;
      availableOnly?: boolean;
      page?: number;
      limit?: number;
    }): Promise<{ items: Equipment[]; total: number; page: number; totalPages: number }> => {
      const qs = new URLSearchParams();
      if (params?.search) qs.set('search', params.search);
      if (params?.category && params.category !== 'All') qs.set('category', params.category);
      if (params?.location) qs.set('location', params.location);
      if (params?.availability && params.availability !== 'all') qs.set('availability', params.availability);
      if (params?.startDate && params?.endDate) {
        qs.set('startDate', params.startDate);
        qs.set('endDate', params.endDate);
      }
      if (params?.availableOnly) qs.set('availableOnly', 'true');
      if (params?.page) qs.set('page', String(params.page));
      qs.set('limit', String(params?.limit ?? 50));

      const data = await apiRequest<{
        items: RawEquipment[];
        total: number;
        page: number;
        totalPages: number;
      }>(`/api/equipment?${qs.toString()}`, { skipUnauthorizedCallback: true });

      return {
        items: data.items.map(mapEquipment),
        total: data.total,
        page: data.page,
        totalPages: data.totalPages,
      };
    },
    mine: async (): Promise<Equipment[]> => {
      const data = await apiRequest<{ items: RawEquipment[] }>('/api/equipment/mine?limit=50');
      return data.items.map(mapEquipment);
    },
    getById: async (id: string): Promise<Equipment> => {
      const data = await apiRequest<{ equipment: RawEquipment }>(`/api/equipment/${id}`, {
        skipUnauthorizedCallback: true,
      });
      return mapEquipment(data.equipment);
    },
    bookedRanges: (id: string) =>
      apiRequest<{
        equipmentId: string;
        availability: AvailabilityStatus;
        bookedRanges: BookedRange[];
      }>(`/api/equipment/${id}/booked-ranges`, { skipUnauthorizedCallback: true }),
    create: async (input: {
      name: string;
      category: EquipmentCategory;
      description: string;
      pricePerDay: number;
      location: string;
      availability: AvailabilityStatus;
      year: number;
      images: EquipmentImage[];
    }): Promise<Equipment> => {
      const data = await apiRequest<{ equipment: RawEquipment }>('/api/equipment', {
        method: 'POST',
        body: input,
      });
      return mapEquipment(data.equipment);
    },
    update: async (
      id: string,
      updates: Partial<{
        name: string;
        category: EquipmentCategory;
        description: string;
        pricePerDay: number;
        location: string;
        availability: AvailabilityStatus;
        year: number;
        images: EquipmentImage[];
      }>
    ): Promise<Equipment> => {
      const data = await apiRequest<{ equipment: RawEquipment }>(`/api/equipment/${id}`, {
        method: 'PATCH',
        body: updates,
      });
      return mapEquipment(data.equipment);
    },
    remove: (id: string) =>
      apiRequest<{ ok: boolean }>(`/api/equipment/${id}`, {
        method: 'DELETE',
      }),
  },

  tasks: {
    list: async (params?: {
      search?: string;
      category?: string;
      status?: string;
      mine?: boolean;
      limit?: number;
    }): Promise<{ items: FarmingTask[]; total: number }> => {
      const qs = new URLSearchParams();
      if (params?.search) qs.set('search', params.search);
      if (params?.category && params.category !== 'All') qs.set('category', params.category);
      if (params?.status && params.status !== 'all') qs.set('status', params.status);
      if (params?.mine) qs.set('mine', 'true');
      qs.set('limit', String(params?.limit ?? 50));

      const data = await apiRequest<{ items: RawTask[]; total: number }>(
        `/api/tasks?${qs.toString()}`,
        { skipUnauthorizedCallback: true }
      );
      return {
        items: data.items.map(mapTask),
        total: data.total,
      };
    },
    mine: async (): Promise<FarmingTask[]> => {
      const data = await apiRequest<{ items: RawTask[] }>('/api/tasks/mine?limit=50');
      return data.items.map(mapTask);
    },
    myApplications: async (): Promise<MyTaskApplicationItem[]> => {
      const data = await apiRequest<{
        items: Array<{
          id: string;
          status: TaskApplicationStatus;
          message: string;
          appliedAt: string;
          task: RawTask;
        }>;
      }>('/api/tasks/applications/mine?limit=50');
      return data.items.map((item) => ({
        id: item.id,
        status: item.status,
        message: item.message,
        appliedAt: item.appliedAt,
        task: mapTask(item.task),
      }));
    },
    create: async (input: {
      title: string;
      description: string;
      category: FarmingTask['category'];
      location: string;
      wage: number;
      workDate: string;
      duration: string;
      workersNeeded: number;
      contactName: string;
      contactPhone: string;
    }): Promise<FarmingTask> => {
      const data = await apiRequest<{ task: RawTask }>('/api/tasks', {
        method: 'POST',
        body: input,
      });
      return mapTask(data.task);
    },
    update: async (
      id: string,
      updates: Partial<{
        title: string;
        description: string;
        category: FarmingTask['category'];
        location: string;
        wage: number;
        workDate: string;
        duration: string;
        workersNeeded: number;
        contactName: string;
        contactPhone: string;
        status: TaskStatus;
      }>
    ): Promise<FarmingTask> => {
      const data = await apiRequest<{ task: RawTask }>(`/api/tasks/${id}`, {
        method: 'PATCH',
        body: updates,
      });
      return mapTask(data.task);
    },
    remove: (id: string) =>
      apiRequest<{ ok: boolean }>(`/api/tasks/${id}`, {
        method: 'DELETE',
      }),
    apply: async (taskId: string, message?: string): Promise<FarmingTask> => {
      const data = await apiRequest<{ task: RawTask }>(`/api/tasks/${taskId}/apply`, {
        method: 'POST',
        body: message ? { message } : {},
      });
      return mapTask(data.task);
    },
    getApplications: async (taskId: string): Promise<TaskApplicationItem[]> => {
      const data = await apiRequest<{
        items: Array<{
          id: string;
          taskId: string;
          status: TaskApplicationStatus;
          message: string;
          createdAt: string;
          applicant: {
            _id?: string;
            id?: string;
            fullName: string;
            phone?: string;
            location?: string;
            farmName?: string;
            bio?: string;
            rating?: number | null;
            reviewCount?: number;
          } | null;
        }>;
      }>(`/api/tasks/${taskId}/applications`);
      return data.items.map((item) => ({
        id: item.id,
        taskId: item.taskId,
        status: item.status,
        message: item.message,
        createdAt: item.createdAt,
        applicant: item.applicant
          ? {
              id: item.applicant.id ?? String(item.applicant._id ?? ''),
              fullName: item.applicant.fullName,
              phone: item.applicant.phone,
              location: item.applicant.location,
              farmName: item.applicant.farmName,
              bio: item.applicant.bio,
              rating: item.applicant.rating ?? null,
              reviewCount: item.applicant.reviewCount ?? 0,
            }
          : null,
      }));
    },
    updateApplicationStatus: (
      taskId: string,
      applicationId: string,
      status: 'accepted' | 'rejected' | 'withdrawn'
    ) =>
      apiRequest<{
        application: {
          id: string;
          taskId: string;
          applicantId: string;
          status: TaskApplicationStatus;
          message: string;
          updatedAt: string;
        };
      }>(`/api/tasks/${taskId}/applications/${applicationId}`, {
        method: 'PATCH',
        body: { status },
      }),
  },

  rentals: {
    mine: async (params?: { role?: 'renter' | 'owner' | 'all'; status?: string }): Promise<RentalRequest[]> => {
      const qs = new URLSearchParams();
      if (params?.role) qs.set('role', params.role);
      if (params?.status) qs.set('status', params.status);
      qs.set('limit', '50');
      const data = await apiRequest<{ items: RawRental[] }>(`/api/rentals/mine?${qs.toString()}`);
      return data.items.map(mapRental);
    },
    create: async (input: {
      equipmentId: string;
      startDate: string;
      endDate: string;
      message?: string;
    }): Promise<RentalRequest> => {
      const data = await apiRequest<{ rental: RawRental }>('/api/rentals', {
        method: 'POST',
        body: input,
      });
      return mapRental(data.rental);
    },
    approve: async (id: string): Promise<RentalRequest> => {
      const data = await apiRequest<{ rental: RawRental }>(`/api/rentals/${id}/approve`, {
        method: 'PATCH',
      });
      return mapRental(data.rental);
    },
    decline: async (id: string): Promise<RentalRequest> => {
      const data = await apiRequest<{ rental: RawRental }>(`/api/rentals/${id}/decline`, {
        method: 'PATCH',
      });
      return mapRental(data.rental);
    },
    cancel: async (id: string): Promise<RentalRequest> => {
      const data = await apiRequest<{ rental: RawRental }>(`/api/rentals/${id}/cancel`, {
        method: 'PATCH',
      });
      return mapRental(data.rental);
    },
    requestReturn: async (id: string): Promise<RentalRequest> => {
      const data = await apiRequest<{ rental: RawRental }>(`/api/rentals/${id}/request-return`, {
        method: 'PATCH',
      });
      return mapRental(data.rental);
    },
    complete: async (id: string): Promise<RentalRequest> => {
      const data = await apiRequest<{ rental: RawRental }>(`/api/rentals/${id}/complete`, {
        method: 'PATCH',
      });
      return mapRental(data.rental);
    },
  },

  savedEquipment: {
    list: async (): Promise<Equipment[]> => {
      const data = await apiRequest<{
        items: Array<{
          savedId: string;
          savedAt: string;
          equipment: RawEquipment;
        }>;
      }>('/api/saved-equipment?limit=50');
      return data.items.map((entry) => mapEquipment(entry.equipment));
    },
    save: (equipmentId: string) =>
      apiRequest<{ saved: { id: string; equipmentId: string; createdAt: string } }>(
        '/api/saved-equipment',
        {
          method: 'POST',
          body: { equipmentId },
        }
      ),
    unsave: (equipmentId: string) =>
      apiRequest<{ ok: boolean; equipmentId: string }>(
        `/api/saved-equipment/${equipmentId}`,
        {
          method: 'DELETE',
        }
      ),
  },

  notifications: {
    list: async (): Promise<{ items: Notification[]; unreadCount: number }> => {
      const data = await apiRequest<{ items: RawNotification[]; unreadCount: number }>(
        '/api/notifications?limit=30'
      );
      return {
        items: data.items.map(mapNotification),
        unreadCount: data.unreadCount,
      };
    },
    markRead: async (id: string): Promise<Notification> => {
      const data = await apiRequest<{ notification: RawNotification }>(
        `/api/notifications/${id}/read`,
        { method: 'PATCH' }
      );
      return mapNotification(data.notification);
    },
    markAllRead: () =>
      apiRequest<{ ok: boolean; modifiedCount: number }>('/api/notifications/read-all', {
        method: 'PATCH',
      }),
  },
};
