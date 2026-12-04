import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import type { Equipment, FarmingTask, RentalRequestStatus } from '@/types';
import { EQUIPMENT, RENTAL_REQUESTS, TASKS } from '@/data/mockData';
import { OWNER_EQUIPMENT } from '@/data/mockData';

export type Role = 'farmer' | 'owner' | null;

interface RentalRequestDraft {
  equipmentId: string;
  startDate: string;
  days: number;
  message?: string;
}

interface AppState {
  loggedIn: boolean;
  role: Role;
  userName: string;
  equipment: Equipment[];
  tasks: FarmingTask[];
  rentalRequests: RentalRequest[];
  appliedTaskIds: string[];
  savedEquipmentIds: string[];
  login: (role: Exclude<Role, null>, name?: string) => void;
  logout: () => void;
  requestRental: (draft: RentalRequestDraft) => void;
  updateRentalStatus: (id: string, status: RentalRequestStatus) => void;
  applyToTask: (taskId: string) => void;
  toggleSaveEquipment: (equipmentId: string) => void;
  addEquipment: (item: Equipment) => void;
  deleteEquipment: (id: string) => void;
  setEquipmentAvailability: (id: string, availability: Equipment['availability']) => void;
}

const AppContext = createContext<AppState | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [loggedIn, setLoggedIn] = useState(false);
  const [role, setRole] = useState<Role>(null);
  const [userName, setUserName] = useState('Alex');
  const [equipment, setEquipment] = useState<Equipment[]>(EQUIPMENT);
  const [tasks, setTasks] = useState<FarmingTask[]>(TASKS);
  const [rentalRequests, setRentalRequests] = useState<RentalRequest[]>(RENTAL_REQUESTS);
  const [appliedTaskIds, setAppliedTaskIds] = useState<string[]>([]);
  const [savedEquipmentIds, setSavedEquipmentIds] = useState<string[]>([]);

  const value = useMemo<AppState>(
    () => ({
      loggedIn,
      role,
      userName,
      equipment,
      tasks,
      rentalRequests,
      appliedTaskIds,
      savedEquipmentIds,
      login: (r, name) => {
        setLoggedIn(true);
        setRole(r);
        if (name) setUserName(name);
      },
      logout: () => setLoggedIn(false),
      requestRental: ({ equipmentId, startDate, days, message }) => {
        const item = equipment.find((e) => e.id === equipmentId);
        if (!item) return;
        setRentalRequests((prev) => [
          {
            id: `req-${Date.now()}`,
            equipmentId,
            equipmentName: item.name,
            equipmentImage: item.images[0],
            renterName: userName,
            renterPhone: '+1 (217) 555-0100',
            startDate,
            days,
            totalPrice: item.pricePerDay * days,
            status: 'pending',
            message,
          },
          ...prev,
        ]);
        setEquipment((prev) =>
          prev.map((e) => (e.id === equipmentId ? { ...e, availability: 'rented' } : e))
        );
      },
      updateRentalStatus: (id, status) =>
        setRentalRequests((prev) =>
          prev.map((r) => (r.id === id ? { ...r, status } : r))
        ),
      applyToTask: (taskId) => setAppliedTaskIds((prev) => [...prev, taskId]),
      toggleSaveEquipment: (equipmentId) =>
        setSavedEquipmentIds((prev) =>
          prev.includes(equipmentId)
            ? prev.filter((id) => id !== equipmentId)
            : [...prev, equipmentId]
        ),
      addEquipment: (item) => {
        setEquipment((prev) => [item, ...prev]);
        setUserName((n) => n);
      },
      deleteEquipment: (id) =>
        setEquipment((prev) => prev.filter((e) => e.id !== id)),
      setEquipmentAvailability: (id, availability) =>
        setEquipment((prev) =>
          prev.map((e) => (e.id === id ? { ...e, availability } : e))
        ),
    }),
    [
      loggedIn,
      role,
      userName,
      equipment,
      tasks,
      rentalRequests,
      appliedTaskIds,
      savedEquipmentIds,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppState {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}

export { OWNER_EQUIPMENT };
