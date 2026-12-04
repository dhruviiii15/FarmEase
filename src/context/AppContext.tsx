import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type {
  AvailabilityStatus,
  Equipment,
  EquipmentImage,
  FarmingTask,
  HealthStatus,
  MyTaskApplicationItem,
  Notification,
  RentalRequest,
  TaskStatus,
  UserProfile,
} from '@/types';
import {
  ApiError,
  api,
  getFriendlyErrorMessage,
  setUnauthorizedHandler,
} from '@/services/api';
import { addDaysIso } from '@/utils/date';

export type Role = 'farmer' | 'owner' | null;

export interface LoginInput {
  email: string;
  password: string;
}

export interface RegisterInput {
  fullName: string;
  email: string;
  phone: string;
  password: string;
  role: 'farmer' | 'owner';
  location?: string;
  farmName?: string;
}

export interface RentalRequestDraft {
  equipmentId: string;
  startDate: string;
  days: number;
  endDate?: string;
  message?: string;
}

export interface TaskDraft {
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
}

export interface EquipmentDraft {
  name: string;
  category: Equipment['category'];
  description: string;
  pricePerDay: number;
  location: string;
  availability: AvailabilityStatus;
  year: number;
  images: EquipmentImage[];
}

const GUEST_USER: UserProfile = {
  id: '',
  fullName: '',
  email: '',
  phone: '',
  location: '',
  farmName: '',
  bio: '',
  primaryRole: 'farmer',
  roles: ['farmer'],
  rating: null,
  reviewCount: 0,
  joinedYear: new Date().getFullYear(),
};

interface AppState {
  authLoading: boolean;
  dataLoading: boolean;
  backendStatus: HealthStatus | null;
  dataError: string | null;
  loggedIn: boolean;
  role: Role;
  user: UserProfile;
  userName: string;
  equipment: Equipment[];
  myEquipment: Equipment[];
  tasks: FarmingTask[];
  myPostedTasks: FarmingTask[];
  myTaskApplications: MyTaskApplicationItem[];
  rentalRequests: RentalRequest[];
  appliedTaskIds: string[];
  savedEquipment: Equipment[];
  savedEquipmentIds: string[];
  notifications: Notification[];
  unreadNotificationsCount: number;
  refreshAllData: () => Promise<void>;
  refreshEquipment: () => Promise<void>;
  refreshTasks: () => Promise<void>;
  refreshRentals: () => Promise<void>;
  login: (input: LoginInput) => Promise<UserProfile>;
  register: (input: RegisterInput) => Promise<UserProfile>;
  logout: () => Promise<void>;
  updateUserProfile: (updates: {
    fullName?: string;
    phone?: string;
    location?: string;
    farmName?: string;
    bio?: string;
    primaryRole?: 'farmer' | 'owner';
  }) => Promise<UserProfile>;
  enableOwnerAccess: (input?: {
    farmName?: string;
    phone?: string;
    location?: string;
    primaryRole?: 'farmer' | 'owner';
  }) => Promise<UserProfile>;
  switchPrimaryRole: (nextRole: 'farmer' | 'owner') => Promise<UserProfile>;
  requestRental: (draft: RentalRequestDraft) => Promise<RentalRequest>;
  approveRental: (id: string) => Promise<RentalRequest>;
  declineRental: (id: string) => Promise<RentalRequest>;
  cancelRental: (id: string) => Promise<RentalRequest>;
  requestRentalReturn: (id: string) => Promise<RentalRequest>;
  completeRental: (id: string) => Promise<RentalRequest>;
  applyToTask: (taskId: string, message?: string) => Promise<FarmingTask>;
  withdrawTaskApplication: (taskId: string, applicationId: string) => Promise<void>;
  createTask: (draft: TaskDraft) => Promise<FarmingTask>;
  updateTask: (
    id: string,
    updates: Partial<TaskDraft> & { status?: TaskStatus }
  ) => Promise<FarmingTask>;
  deleteTask: (id: string) => Promise<void>;
  toggleSaveEquipment: (equipmentId: string) => Promise<boolean>;
  addEquipment: (draft: EquipmentDraft) => Promise<Equipment>;
  updateEquipment: (id: string, updates: Partial<EquipmentDraft>) => Promise<Equipment>;
  deleteEquipment: (id: string) => Promise<void>;
  setEquipmentAvailability: (
    id: string,
    availability: AvailabilityStatus
  ) => Promise<Equipment>;
  markNotificationRead: (id: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
}

const AppContext = createContext<AppState | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [authLoading, setAuthLoading] = useState(true);
  const [dataLoading, setDataLoading] = useState(true);
  const [backendStatus, setBackendStatus] = useState<HealthStatus | null>(null);
  const [dataError, setDataError] = useState<string | null>(null);

  const [loggedIn, setLoggedIn] = useState(false);
  const [user, setUser] = useState<UserProfile>(GUEST_USER);

  const [equipment, setEquipment] = useState<Equipment[]>([]);
  const [myEquipment, setMyEquipment] = useState<Equipment[]>([]);
  const [tasks, setTasks] = useState<FarmingTask[]>([]);
  const [myPostedTasks, setMyPostedTasks] = useState<FarmingTask[]>([]);
  const [myTaskApplications, setMyTaskApplications] = useState<MyTaskApplicationItem[]>([]);
  const [rentalRequests, setRentalRequests] = useState<RentalRequest[]>([]);
  const [savedEquipment, setSavedEquipment] = useState<Equipment[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const clearPrivateState = useCallback(() => {
    setLoggedIn(false);
    setUser(GUEST_USER);
    setMyEquipment([]);
    setMyPostedTasks([]);
    setMyTaskApplications([]);
    setRentalRequests([]);
    setSavedEquipment([]);
    setNotifications([]);
    setUnreadCount(0);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      clearPrivateState();
    });
    return () => setUnauthorizedHandler(null);
  }, [clearPrivateState]);

  const loadPublicData = useCallback(async () => {
    const [eqRes, taskRes] = await Promise.allSettled([
      api.equipment.list({ limit: 50 }),
      api.tasks.list({ limit: 50 }),
    ]);

    let firstError: string | null = null;
    if (eqRes.status === 'fulfilled') {
      setEquipment(eqRes.value.items);
    } else {
      firstError = getFriendlyErrorMessage(eqRes.reason);
    }

    if (taskRes.status === 'fulfilled') {
      setTasks(taskRes.value.items);
    } else if (!firstError) {
      firstError = getFriendlyErrorMessage(taskRes.reason);
    }

    setDataError(firstError);
  }, []);

  const loadPrivateData = useCallback(async (profile: UserProfile) => {
    const isOwnerCapable =
      profile.roles.includes('owner') || profile.roles.includes('admin');

    const [
      rentalsRes,
      savedRes,
      notifRes,
      myTasksRes,
      myAppsRes,
      myEqRes,
    ] = await Promise.allSettled([
      api.rentals.mine({ role: 'all' }),
      api.savedEquipment.list(),
      api.notifications.list(),
      api.tasks.mine(),
      api.tasks.myApplications(),
      isOwnerCapable ? api.equipment.mine() : Promise.resolve([] as Equipment[]),
    ]);

    if (rentalsRes.status === 'fulfilled') setRentalRequests(rentalsRes.value);
    if (savedRes.status === 'fulfilled') setSavedEquipment(savedRes.value);
    if (notifRes.status === 'fulfilled') {
      setNotifications(notifRes.value.items);
      setUnreadCount(notifRes.value.unreadCount);
    }
    if (myTasksRes.status === 'fulfilled') setMyPostedTasks(myTasksRes.value);
    if (myAppsRes.status === 'fulfilled') setMyTaskApplications(myAppsRes.value);
    if (myEqRes.status === 'fulfilled') setMyEquipment(myEqRes.value);
  }, []);

  const bootstrap = useCallback(async () => {
    setAuthLoading(true);
    setDataLoading(true);

    try {
      const [healthRes, meRes] = await Promise.allSettled([
        api.health(),
        api.auth.me(),
      ]);

      if (healthRes.status === 'fulfilled') {
        setBackendStatus(healthRes.value);
      }

      if (meRes.status === 'fulfilled') {
        const activeUser = meRes.value;
        setUser(activeUser);
        setLoggedIn(true);
        await Promise.all([loadPublicData(), loadPrivateData(activeUser)]);
      } else {
        if (meRes.reason instanceof ApiError && meRes.reason.status !== 401) {
          setDataError(getFriendlyErrorMessage(meRes.reason));
        }
        clearPrivateState();
        await loadPublicData();
      }
    } finally {
      setAuthLoading(false);
      setDataLoading(false);
    }
  }, [clearPrivateState, loadPrivateData, loadPublicData]);

  useEffect(() => {
    void bootstrap();
  }, [bootstrap]);

  const refreshAllData = useCallback(async () => {
    setDataLoading(true);
    try {
      const health = await api.health().catch(() => null);
      if (health) setBackendStatus(health);
      await loadPublicData();
      if (loggedIn && user.id) {
        await loadPrivateData(user);
      }
    } finally {
      setDataLoading(false);
    }
  }, [loadPrivateData, loadPublicData, loggedIn, user]);

  const refreshEquipment = useCallback(async () => {
    const res = await api.equipment.list({ limit: 50 });
    setEquipment(res.items);
    if (loggedIn && (user.roles.includes('owner') || user.roles.includes('admin'))) {
      const mine = await api.equipment.mine();
      setMyEquipment(mine);
    }
  }, [loggedIn, user.roles]);

  const refreshTasks = useCallback(async () => {
    const res = await api.tasks.list({ limit: 50 });
    setTasks(res.items);
    if (loggedIn) {
      const [mine, apps] = await Promise.all([
        api.tasks.mine(),
        api.tasks.myApplications(),
      ]);
      setMyPostedTasks(mine);
      setMyTaskApplications(apps);
    }
  }, [loggedIn]);

  const refreshRentals = useCallback(async () => {
    if (!loggedIn) return;
    const [rentals, notifRes] = await Promise.all([
      api.rentals.mine({ role: 'all' }),
      api.notifications.list(),
    ]);
    setRentalRequests(rentals);
    setNotifications(notifRes.items);
    setUnreadCount(notifRes.unreadCount);
  }, [loggedIn]);

  const role: Role = loggedIn
    ? user.primaryRole === 'owner'
      ? 'owner'
      : 'farmer'
    : null;

  const appliedTaskIds = useMemo(() => {
    const ids = new Set<string>();
    for (const t of tasks) {
      if (t.applied) ids.add(t.id);
    }
    for (const app of myTaskApplications) {
      if (app.status === 'applied' || app.status === 'accepted') {
        ids.add(app.task.id);
      }
    }
    return Array.from(ids);
  }, [tasks, myTaskApplications]);

  const savedEquipmentIds = useMemo(
    () => savedEquipment.map((item) => item.id),
    [savedEquipment]
  );

  const value = useMemo<AppState>(
    () => ({
      authLoading,
      dataLoading,
      backendStatus,
      dataError,
      loggedIn,
      role,
      user,
      userName: user.fullName.split(' ')[0] || user.fullName,
      equipment,
      myEquipment,
      tasks,
      myPostedTasks,
      myTaskApplications,
      rentalRequests,
      appliedTaskIds,
      savedEquipment,
      savedEquipmentIds,
      notifications,
      unreadNotificationsCount: unreadCount,

      refreshAllData,
      refreshEquipment,
      refreshTasks,
      refreshRentals,

      login: async (input) => {
        const loggedUser = await api.auth.login(input);
        setUser(loggedUser);
        setLoggedIn(true);
        setDataError(null);
        await Promise.all([loadPublicData(), loadPrivateData(loggedUser)]);
        return loggedUser;
      },

      register: async (input) => {
        const registeredUser = await api.auth.register(input);
        setUser(registeredUser);
        setLoggedIn(true);
        setDataError(null);
        await Promise.all([loadPublicData(), loadPrivateData(registeredUser)]);
        return registeredUser;
      },

      logout: async () => {
        try {
          await api.auth.logout();
        } finally {
          clearPrivateState();
          await loadPublicData().catch(() => undefined);
        }
      },

      updateUserProfile: async (updates) => {
        const updated = await api.profile.update(updates);
        setUser(updated);
        await Promise.all([
          loadPublicData(),
          updated.roles.includes('owner') || updated.roles.includes('admin')
            ? api.equipment.mine().then(setMyEquipment)
            : Promise.resolve(),
        ]);
        return updated;
      },

      enableOwnerAccess: async (input) => {
        const updated = await api.profile.enableOwner(input);
        setUser(updated);
        await loadPrivateData(updated);
        return updated;
      },

      switchPrimaryRole: async (nextRole) => {
        const updated = await api.profile.switchPrimaryRole(nextRole);
        setUser(updated);
        return updated;
      },

      requestRental: async ({ equipmentId, startDate, days, endDate, message }) => {
        const computedEndDate = endDate || addDaysIso(startDate, days);
        const created = await api.rentals.create({
          equipmentId,
          startDate,
          endDate: computedEndDate,
          message,
        });
        setRentalRequests((prev) => [created, ...prev]);
        return created;
      },

      approveRental: async (id) => {
        const updated = await api.rentals.approve(id);
        setRentalRequests((prev) => prev.map((r) => (r.id === id ? updated : r)));
        await refreshEquipment();
        return updated;
      },

      declineRental: async (id) => {
        const updated = await api.rentals.decline(id);
        setRentalRequests((prev) => prev.map((r) => (r.id === id ? updated : r)));
        return updated;
      },

      cancelRental: async (id) => {
        const updated = await api.rentals.cancel(id);
        setRentalRequests((prev) => prev.map((r) => (r.id === id ? updated : r)));
        await refreshEquipment();
        return updated;
      },

      requestRentalReturn: async (id) => {
        const updated = await api.rentals.requestReturn(id);
        setRentalRequests((prev) => prev.map((r) => (r.id === id ? updated : r)));
        return updated;
      },

      completeRental: async (id) => {
        const updated = await api.rentals.complete(id);
        setRentalRequests((prev) => prev.map((r) => (r.id === id ? updated : r)));
        await refreshEquipment();
        return updated;
      },

      applyToTask: async (taskId, message) => {
        const updatedTask = await api.tasks.apply(taskId, message);
        setTasks((prev) => prev.map((t) => (t.id === taskId ? updatedTask : t)));
        await api.tasks.myApplications().then(setMyTaskApplications).catch(() => undefined);
        return updatedTask;
      },

      withdrawTaskApplication: async (taskId, applicationId) => {
        await api.tasks.updateApplicationStatus(taskId, applicationId, 'withdrawn');
        await refreshTasks();
      },

      createTask: async (draft) => {
        const created = await api.tasks.create(draft);
        setTasks((prev) => [created, ...prev]);
        setMyPostedTasks((prev) => [created, ...prev]);
        return created;
      },

      updateTask: async (id, updates) => {
        const updated = await api.tasks.update(id, updates);
        setTasks((prev) => prev.map((t) => (t.id === id ? updated : t)));
        setMyPostedTasks((prev) => prev.map((t) => (t.id === id ? updated : t)));
        return updated;
      },

      deleteTask: async (id) => {
        await api.tasks.remove(id);
        setTasks((prev) => prev.filter((t) => t.id !== id));
        setMyPostedTasks((prev) => prev.filter((t) => t.id !== id));
      },

      toggleSaveEquipment: async (equipmentId) => {
        const currentlySaved = savedEquipmentIds.includes(equipmentId);
        if (currentlySaved) {
          try {
            await api.savedEquipment.unsave(equipmentId);
          } catch (err) {
            if (!(err instanceof ApiError && err.status === 404)) {
              throw err;
            }
          }
          setSavedEquipment((prev) => prev.filter((e) => e.id !== equipmentId));
          return false;
        }
        try {
          await api.savedEquipment.save(equipmentId);
        } catch (err) {
          if (err instanceof ApiError && err.code === 'ALREADY_SAVED') {
            await api.savedEquipment.list().then(setSavedEquipment);
            return true;
          }
          throw err;
        }
        const found = equipment.find((e) => e.id === equipmentId);
        if (found) {
          setSavedEquipment((prev) => [found, ...prev.filter((e) => e.id !== equipmentId)]);
        } else {
          await api.savedEquipment.list().then(setSavedEquipment);
        }
        return true;
      },

      addEquipment: async (draft) => {
        const created = await api.equipment.create(draft);
        setEquipment((prev) => [created, ...prev]);
        setMyEquipment((prev) => [created, ...prev]);
        return created;
      },

      updateEquipment: async (id, updates) => {
        const updated = await api.equipment.update(id, updates);
        setEquipment((prev) => prev.map((item) => (item.id === id ? updated : item)));
        setMyEquipment((prev) => prev.map((item) => (item.id === id ? updated : item)));
        return updated;
      },

      deleteEquipment: async (id) => {
        await api.equipment.remove(id);
        setEquipment((prev) => prev.filter((e) => e.id !== id));
        setMyEquipment((prev) => prev.filter((e) => e.id !== id));
        setSavedEquipment((prev) => prev.filter((e) => e.id !== id));
      },

      setEquipmentAvailability: async (id, availability) => {
        const updated = await api.equipment.update(id, { availability });
        setEquipment((prev) => prev.map((item) => (item.id === id ? updated : item)));
        setMyEquipment((prev) => prev.map((item) => (item.id === id ? updated : item)));
        return updated;
      },

      markNotificationRead: async (id) => {
        const target = notifications.find((n) => n.id === id);
        if (!target || target.read) return;
        const updated = await api.notifications.markRead(id);
        setNotifications((prev) => prev.map((n) => (n.id === id ? updated : n)));
        setUnreadCount((c) => Math.max(0, c - 1));
      },

      markAllNotificationsRead: async () => {
        await api.notifications.markAllRead();
        setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
        setUnreadCount(0);
      },
    }),
    [
      authLoading,
      dataLoading,
      backendStatus,
      dataError,
      loggedIn,
      role,
      user,
      equipment,
      myEquipment,
      tasks,
      myPostedTasks,
      myTaskApplications,
      rentalRequests,
      appliedTaskIds,
      savedEquipment,
      savedEquipmentIds,
      notifications,
      unreadCount,
      refreshAllData,
      refreshEquipment,
      refreshTasks,
      refreshRentals,
      loadPublicData,
      loadPrivateData,
      clearPrivateState,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppState {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
