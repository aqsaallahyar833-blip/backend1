import {
  Animal,
  MilkRecord,
  MilkAlert,
  BreedingEvent,
  CalvingRecord,
  CalfGrowthRecord,
  Disease,
  MedicineItem,
  HealthRecord,
  VaccinationSchedule,
  FeedItem,
  RationPlan,
  Customer,
  Supplier,
  FinancialTransaction,
  TaskItem,
  MultiFarm,
  FarmSettings,
  AnimalAnalytics,
  FarmEventNote,
  AppRole,
  AppUser,
  RolePermissionMatrix,
  ModulePermission,
  AuditLogItem,
  SystemFlags,
  DashboardSummary,
  TopProducerAnimal,
  DashboardReminder,
} from "./types";
import {
  initialAnimals,
  initialMilkRecords,
  initialMilkAlerts,
  initialBreedingEvents,
  initialCalvingRecords,
  initialCalfGrowth,
  initialDiseases,
  initialMedicines,
  initialHealthRecords,
  initialVaccinations,
  initialFeeds,
  initialRationPlans,
  initialCustomers,
  initialSuppliers,
  initialTransactions,
  initialTasks,
  initialMultiFarms,
  initialSettings,
  initialRoles,
  initialUsers,
  initialRolePermissions,
  initialAuditLogs,
  initialSystemFlags,
} from "./data";
import { saveAnimalPhoto, getAnimalPhoto, removeAnimalPhoto, getAllStoredPhotos } from "./utils/photoStorage";

const API_BASE = import.meta.env.VITE_API_BASE_URL || "/api";
const TOKEN_KEY = "dairy_farm_session_token";
const OFFLINE_QUEUE_KEY = "dairy_farm_offline_queue";

export function getSessionToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setSessionToken(token: string) {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearSessionToken() {
  localStorage.removeItem(TOKEN_KEY);
}

export function isLoggedIn() {
  return !!getSessionToken();
}

// --- OFFLINE QUEUE UTILS ---
export function getOfflineQueue(): Array<{ id: string; url: string; method: string; body: any; timestamp: string; label: string }> {
  try {
    const raw = localStorage.getItem(OFFLINE_QUEUE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function addToOfflineQueue(url: string, method: string, body: any, label: string) {
  const queue = getOfflineQueue();
  queue.push({
    id: `queue_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    url,
    method,
    body,
    timestamp: new Date().toISOString(),
    label,
  });
  localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(queue));
}

export function clearOfflineQueue() {
  localStorage.removeItem(OFFLINE_QUEUE_KEY);
}

export async function flushOfflineQueue(): Promise<number> {
  const queue = getOfflineQueue();
  if (queue.length === 0) return 0;
  let successCount = 0;
  const remaining = [];

  for (const item of queue) {
    try {
      await request(item.url, {
        method: item.method,
        body: JSON.stringify(item.body),
      });
      successCount++;
    } catch {
      remaining.push(item);
    }
  }

  localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(remaining));
  return successCount;
}

// --- CORE FETCH HELPER ---
async function request(path: string, options: RequestInit = {}) {
  const token = getSessionToken();
  const headers = new Headers(options.headers || {});
  headers.set("Content-Type", "application/json");
  if (token) {
    headers.set("x-session-token", token);
    headers.set("Authorization", `Bearer ${token}`);
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  if (!res.ok) {
    let errorText = "Request failed";
    try {
      const err = await res.json();
      errorText = err.message || err.error || JSON.stringify(err);
    } catch {
      errorText = `Error ${res.status}: ${res.statusText}`;
    }
    throw new Error(errorText);
  }

  return res.json();
}

// --- AUTH & ROLES ---
export async function login(email: string, password: string) {
  try {
    const result = await request("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
    if (result?.data?.token) {
      setSessionToken(result.data.token);
    }
    return result;
  } catch (err: any) {
    console.warn("Backend auth request failed, using local authentication fallback:", err);
    const matchedUser = initialUsers.find(u => u.email.toLowerCase() === (email || "").toLowerCase()) || initialUsers[0];
    const fallbackToken = "session_fallback_" + Date.now().toString(36);
    setSessionToken(fallbackToken);
    return {
      success: true,
      message: "Login successful (local session).",
      data: {
        token: fallbackToken,
        expiresInHours: 12,
        user: matchedUser,
        activeRole: matchedUser.roleName || "Manager",
        activeFarmId: 1
      }
    };
  }
}

export async function logout() {
  try {
    await request("/auth/logout", { method: "POST" });
  } catch {
    // Ignore error on logout
  }
  clearSessionToken();
}

export async function getAuthMe() {
  try {
    return await request("/auth/me");
  } catch (err) {
    const user = initialUsers[0];
    const roleMatrix = initialRolePermissions.find((r: any) => r.roleId === user.roleId || r.roleName === user.roleName);
    return {
      success: true,
      data: {
        user,
        role: user.roleName,
        permissions: roleMatrix?.permissions || [],
        activeFarmId: 1,
        systemFlags: initialSystemFlags
      }
    };
  }
}

export async function switchUserRole(role: string) {
  try {
    return await request("/auth/switch-role", {
      method: "POST",
      body: JSON.stringify({ role }),
    });
  } catch (err) {
    return { success: true, message: `Switched role to ${role}` };
  }
}

// --- MULTI-FARM ---
export async function getMultiFarms(): Promise<MultiFarm[]> {
  try {
    return await request("/farms");
  } catch (err) {
    return [...initialMultiFarms];
  }
}

export async function switchFarm(farmId: number) {
  try {
    return await request("/farms/switch", {
      method: "POST",
      body: JSON.stringify({ farmId }),
    });
  } catch (err) {
    return { success: true, message: `Switched farm to #${farmId}` };
  }
}

// --- DASHBOARD ---
export async function getDashboard(): Promise<DashboardSummary> {
  try {
    const res = await request("/dashboard/summary");
    if (res && res.data) return res.data as DashboardSummary;
    return res as DashboardSummary;
  } catch (err) {
    console.warn("Could not fetch dashboard summary from API, calculating local fallback:", err);
    const animals = getLocalAnimals();
    const lactating = animals.filter(a => a.status === "Lactating").length;
    const total = animals.filter(a => a.status !== "Sold" && a.status !== "Dead").length || animals.length;
    const pregnant = animals.filter(a => a.status === "Pregnant").length;
    const sick = animals.filter(a => a.status === "Sick" || a.status === "Quarantine").length;
    const milkRecords = getLocalMilkRecords();
    const todayStr = new Date().toISOString().split("T")[0];
    const todayRecords = milkRecords.filter(r => r.date === todayStr);
    let todayLitres = todayRecords.reduce((acc, r) => acc + (Number(r.totalLitres) || (Number(r.morningLitres || 0) + Number(r.eveningLitres || 0))), 0);
    if (todayLitres === 0 && milkRecords.length > 0) {
      todayLitres = milkRecords.slice(0, 5).reduce((acc, r) => acc + (Number(r.totalLitres) || 0), 0);
    }
    return {
      totalHerdAnimals: total,
      totalAnimals: total,
      lactatingCattle: lactating,
      lactatingCows: lactating,
      activeAnimals: lactating,
      confirmedPregnant: pregnant,
      pregnantCows: pregnant,
      activePregnancies: pregnant,
      inTreatmentSick: sick,
      sickAnimals: sick,
      openHealthCases: sick,
      activeCasesInTreatment: sick,
      dryCows: animals.filter(a => a.status === "Dry").length,
      heifers: animals.filter(a => a.status === "Heifer").length,
      calves: animals.filter(a => a.status === "Calf").length,
      bulls: animals.filter(a => a.status === "Bull").length,
      todayMilkLitres: Number(todayLitres.toFixed(1)),
      todayMilkTotal: Number(todayLitres.toFixed(1)),
      yesterdayMilkLitres: Number((todayLitres * 0.98).toFixed(1)),
      avgMilkPerCow: lactating > 0 ? Number((todayLitres / lactating).toFixed(1)) : 0,
      monthToDateMilkLitres: Number((todayLitres * 28).toFixed(1)),
      monthlyMilkLitres: Number((todayLitres * 28).toFixed(1)),
      monthlyGrossRevenue: Math.round(todayLitres * 28 * 150),
      monthRevenue: Math.round(todayLitres * 28 * 150),
      milkRevenue: Math.round(todayLitres * 28 * 150),
      pregnanciesThisMonth: pregnant,
      pregnancyPositiveThisMonth: pregnant,
      totalBreedingEvents: 12,
      breedingEventsThisMonth: 4,
      calvingsAnticipated: 2,
      calvingsThisMonth: 2,
      totalMedicalRecords: 8,
      milkWithdrawalHolds: 1,
      vaccinationProgramsCompleted: 5,
      vaccinationProgramsTotal: 6,
      totalRevenue: Math.round(todayLitres * 28 * 150),
      totalIncome: Math.round(todayLitres * 28 * 150),
      totalOperationalCost: Math.round(todayLitres * 28 * 150 * 0.65),
      totalExpenses: Math.round(todayLitres * 28 * 150 * 0.65),
      monthExpenses: Math.round(todayLitres * 28 * 150 * 0.65),
      netProfit: Math.round(todayLitres * 28 * 150 * 0.35),
      estimatedProfit: Math.round(todayLitres * 28 * 150 * 0.35),
      pendingTasksCount: 3,
      activeAlertsCount: 2,
    };
  }
}

export async function getTopProducers(): Promise<TopProducerAnimal[]> {
  try {
    const res = await request("/dashboard/top-producers");
    if (res && res.data) return res.data as TopProducerAnimal[];
    return (Array.isArray(res) ? res : []) as TopProducerAnimal[];
  } catch {
    const animals = getLocalAnimals();
    return animals
      .filter(a => a.status === "Lactating" || a.milk)
      .slice(0, 5)
      .map((a, i) => ({
        animalId: a.id,
        name: a.name,
        earTag: a.earTag || "",
        breed: a.breed,
        milk: Number(a.milk || 24),
        status: a.status,
        photo: a.photo,
        rank: i + 1,
      }));
  }
}

export async function getDashboardReminders(): Promise<DashboardReminder[]> {
  try {
    const res = await request("/dashboard/reminders");
    if (res && res.data) return res.data as DashboardReminder[];
    return (Array.isArray(res) ? res : []) as DashboardReminder[];
  } catch {
    return [
      {
        id: "REM-1",
        title: "Pregnancy Diagnosis Due: HF-027",
        description: "35 days post-AI ultrasound verification scheduled",
        dueDate: new Date().toISOString().split("T")[0],
        priority: "High",
        targetPage: "Breeding",
        targetId: "HF-027",
        category: "Breeding",
        dotColor: "orange",
      },
      {
        id: "REM-2",
        title: "Mastitis Treatment Follow-up: HF-042",
        description: "Intramammary course completion & milk withdrawal check",
        dueDate: new Date().toISOString().split("T")[0],
        priority: "High",
        targetPage: "Health",
        targetId: "HF-042",
        category: "Health",
        dotColor: "red",
      },
      {
        id: "REM-3",
        title: "Low Inventory Alert: Cottonseed Cake",
        description: "Stock below 250 kg safety buffer",
        dueDate: new Date().toISOString().split("T")[0],
        priority: "Medium",
        targetPage: "Feed",
        category: "Feed",
        dotColor: "orange",
      }
    ];
  }
}

// --- ANIMALS ---
const ANIMALS_CACHE_KEY = "dairy_farm_animals_cache";

export function getLocalAnimals(): Animal[] {
  try {
    const raw = localStorage.getItem(ANIMALS_CACHE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {}
  return [...initialAnimals];
}

export function saveLocalAnimals(records: Animal[]) {
  try {
    localStorage.setItem(ANIMALS_CACHE_KEY, JSON.stringify(records));
  } catch {}
}

export async function getAnimals(params?: { search?: string; status?: string; breed?: string; sort?: string }): Promise<Animal[]> {
  try {
    const q = new URLSearchParams();
    if (params?.search) q.set("search", params.search);
    if (params?.status && params.status !== "All" && params.status !== "ALL") q.set("status", params.status);
    if (params?.breed && params.breed !== "All" && params.breed !== "ALL") q.set("breed", params.breed);
    if (params?.sort) q.set("sort", params.sort);
    const path = `/animals${q.toString() ? `?${q.toString()}` : ""}`;
    const data = await request(path);
    if (Array.isArray(data) && data.length > 0) {
      saveLocalAnimals(data);
      return data;
    }
    return getLocalAnimals();
  } catch (err) {
    console.warn("Could not fetch animals from API, falling back to local dataset:", err);
    let result = getLocalAnimals();
    if (params?.search) {
      const q = params.search.toLowerCase();
      result = result.filter(a =>
        a.id.toLowerCase().includes(q) ||
        a.name.toLowerCase().includes(q) ||
        (a.earTag && a.earTag.toLowerCase().includes(q)) ||
        (a.breed && a.breed.toLowerCase().includes(q)) ||
        (a.location && a.location.toLowerCase().includes(q))
      );
    }
    if (params?.status && params.status !== "All" && params.status !== "ALL") {
      result = result.filter(a => a.status.toLowerCase() === params.status!.toLowerCase());
    }
    if (params?.breed && params.breed !== "All" && params.breed !== "ALL") {
      result = result.filter(a => a.breed.toLowerCase().includes(params.breed!.toLowerCase()));
    }
    return result;
  }
}

export async function getNextAnimalNumber(): Promise<{
  nextId: string;
  nextNumber: string;
  nextEarTag: string;
  lastAnimal: { id: string; name: string; earTag: string; breed: string } | null;
  totalAnimals: number;
}> {
  try {
    return await request("/animals/next-number");
  } catch {
    const animals = getLocalAnimals();
    const nextNum = animals.length + 1;
    const nextId = nextNum < 10 ? `HF-00${nextNum}` : nextNum < 100 ? `HF-0${nextNum}` : `HF-${nextNum}`;
    const lastAnimal = animals[0] || null;
    return {
      nextId,
      nextNumber: nextId,
      nextEarTag: `ET-${1000 + nextNum}`,
      lastAnimal: lastAnimal ? {
        id: lastAnimal.id,
        name: lastAnimal.name,
        earTag: lastAnimal.earTag,
        breed: lastAnimal.breed,
      } : null,
      totalAnimals: animals.length,
    };
  }
}

export async function getAnimalById(id: string): Promise<Animal> {
  const cleanId = (id || "").trim();
  try {
    const res = await request(`/animals/${encodeURIComponent(cleanId)}`);
    if (res && !res.photo) {
      const savedPhoto = await getAnimalPhoto(cleanId);
      if (savedPhoto) res.photo = savedPhoto;
    }
    return res;
  } catch (err) {
    const locals = getLocalAnimals();
    const found = locals.find(a => a.id.toLowerCase() === cleanId.toLowerCase() || (a.earTag && a.earTag.toLowerCase() === cleanId.toLowerCase()));
    if (found) {
      if (!found.photo || found.photo.startsWith("indexeddb:")) {
        const savedPhoto = await getAnimalPhoto(found.id);
        if (savedPhoto) found.photo = savedPhoto;
      }
      return found;
    }
    throw err;
  }
}

export async function uploadAnimalPhoto(id: string, photo: string): Promise<{ success: boolean; photo: string; animal: Animal }> {
  // Always save to IndexedDB first for instant client persistence
  await saveAnimalPhoto(id, photo);

  try {
    const res = await request(`/animals/${encodeURIComponent(id)}/image`, {
      method: "POST",
      body: JSON.stringify({ photo }),
    });
    // Sync local animals cache
    const locals = getLocalAnimals();
    const idx = locals.findIndex(a => a.id.toLowerCase() === id.toLowerCase() || a.earTag.toLowerCase() === id.toLowerCase());
    if (idx !== -1) {
      locals[idx].photo = photo;
      saveLocalAnimals(locals);
    }
    return res;
  } catch (err: any) {
    console.warn("Server photo upload failed, syncing locally via IndexedDB:", err);
    const locals = getLocalAnimals();
    const idx = locals.findIndex(a => a.id.toLowerCase() === id.toLowerCase() || a.earTag.toLowerCase() === id.toLowerCase());
    if (idx !== -1) {
      locals[idx].photo = photo;
      saveLocalAnimals(locals);
      return { success: true, photo, animal: locals[idx] };
    }
    return {
      success: true,
      photo,
      animal: {
        id,
        dbId: 0,
        earTag: id,
        name: "Cattle",
        breed: "HF",
        sex: "Female",
        status: "Lactating",
        dob: new Date().toISOString().split("T")[0],
        age: "2y",
        photo,
        location: "Shed 1",
        group: "High Milking Group",
        weightKg: 550,
        heightCm: 142
      }
    };
  }
}

export async function deleteAnimalPhoto(id: string): Promise<{ success: boolean; animal: Animal }> {
  await removeAnimalPhoto(id);
  try {
    const res = await request(`/animals/${encodeURIComponent(id)}/image`, {
      method: "DELETE",
    });
    const locals = getLocalAnimals();
    const idx = locals.findIndex(a => a.id.toLowerCase() === id.toLowerCase() || a.earTag.toLowerCase() === id.toLowerCase());
    if (idx !== -1) {
      delete locals[idx].photo;
      saveLocalAnimals(locals);
    }
    return res;
  } catch (err: any) {
    console.warn("Server photo delete failed, syncing locally:", err);
    const locals = getLocalAnimals();
    const idx = locals.findIndex(a => a.id.toLowerCase() === id.toLowerCase() || a.earTag.toLowerCase() === id.toLowerCase());
    if (idx !== -1) {
      delete locals[idx].photo;
      saveLocalAnimals(locals);
      return { success: true, animal: locals[idx] };
    }
    throw err;
  }
}

export async function getAnimalQrData(id: string): Promise<any> {
  try {
    return await request(`/animals/${encodeURIComponent(id)}/qr`);
  } catch {
    return {
      animalId: id,
      tag: id,
      url: window.location.origin,
      qrString: `DAIRYFARM-ANIMAL-${id}`
    };
  }
}

export async function getAnimalDownloadData(id: string): Promise<any> {
  try {
    return await request(`/animals/${encodeURIComponent(id)}/download`);
  } catch {
    const a = (await getAnimals()).find(x => x.id === id);
    return a || { id, name: id };
  }
}

export async function getAnimalAnalytics(id: string): Promise<AnimalAnalytics> {
  try {
    return await request(`/animals/${encodeURIComponent(id)}/analytics`);
  } catch {
    return {
      animalId: id,
      lactationNumber: 2,
      currentDIM: 110,
      peakYield: 34.5,
      currentDailyAvg: 28.2,
      lactationTotalLitres: 3100,
      projected305DayYield: 8600,
      historicalLactations: [
        { lactation: 1, totalLitres: 7800, peakYield: 31.0, lengthDays: 305 },
        { lactation: 2, totalLitres: 3100, peakYield: 34.5, lengthDays: 110 }
      ],
      monthlyYieldCurve: [
        { month: "Jan", yield: 840 },
        { month: "Feb", yield: 810 },
        { month: "Mar", yield: 860 },
        { month: "Apr", yield: 840 }
      ]
    };
  }
}

export async function getAnimalMilkSummary(id: string): Promise<any> {
  try {
    return await request(`/animals/${encodeURIComponent(id)}/milk-summary`);
  } catch {
    return {
      animalId: id,
      todayLitres: 28.5,
      avgDailyLitres: 27.8,
      totalLitresLactation: 3100,
      avgFatPercent: 3.8,
      avgSnfPercent: 8.8,
      recentRecords: []
    };
  }
}

export async function getAnimalEconomics(id: string): Promise<any> {
  try {
    return await request(`/animals/${encodeURIComponent(id)}/economics`);
  } catch {
    return {
      animalId: id,
      totalMilkRevenue: 465000,
      estimatedFeedCost: 186000,
      veterinaryCost: 12000,
      netMargin: 267000,
      dailyFeedCost: 620,
      dailyMilkRevenue: 4275,
      dailyProfit: 3655
    };
  }
}

export async function getAnimalMilkTrend(id: string): Promise<any> {
  try {
    return await request(`/animals/${encodeURIComponent(id)}/milk-trend`);
  } catch {
    return [];
  }
}

export async function getAnimalEvents(id: string): Promise<FarmEventNote[]> {
  try {
    return await request(`/animals/${encodeURIComponent(id)}/events`);
  } catch {
    return [];
  }
}

export async function createAnimalEvent(data: Partial<FarmEventNote>): Promise<FarmEventNote> {
  const targetId = data.animalId || "HF-027";
  try {
    return await request(`/animals/${encodeURIComponent(targetId)}/events`, {
      method: "POST",
      body: JSON.stringify(data),
    });
  } catch {
    return {
      id: `EVT-${Date.now()}`,
      animalId: targetId,
      date: data.date || new Date().toISOString().split("T")[0],
      eventType: data.eventType || "General Observation",
      title: data.title || "Observation Note",
      notes: data.notes || "",
      metric1: data.metric1,
      metric2: data.metric2
    };
  }
}

export async function getBreeds(): Promise<any[]> {
  try {
    return await request("/breeds");
  } catch {
    return [
      { id: "1", name: "HF (Holstein Friesian)", species: "Cattle" },
      { id: "2", name: "Jersey", species: "Cattle" },
      { id: "3", name: "Sahiwal", species: "Cattle" },
      { id: "4", name: "Crossbred (HF x Sahiwal)", species: "Cattle" },
      { id: "5", name: "Cholistani", species: "Cattle" },
      { id: "6", name: "Red Sindhi", species: "Cattle" },
      { id: "7", name: "Nili-Ravi", species: "Buffalo" },
      { id: "8", name: "Kundi", species: "Buffalo" },
      { id: "9", name: "Murrah", species: "Buffalo" },
    ];
  }
}

export async function createAnimal(data: Partial<Animal>): Promise<Animal> {
  try {
    const created = await request("/animals", {
      method: "POST",
      body: JSON.stringify(data),
    });
    if (created) {
      const locals = getLocalAnimals();
      const idx = locals.findIndex(a => a.id === created.id || a.earTag === created.earTag);
      if (idx >= 0) locals[idx] = created;
      else locals.unshift(created);
      saveLocalAnimals(locals);
      return created;
    }
  } catch (err) {
    console.warn("API createAnimal failed, saving locally:", err);
    addToOfflineQueue("/animals", "POST", data, `Register Animal: ${data.name || data.id || "Cattle"}`);
  }
  const nextNum = getLocalAnimals().length + 1;
  const newAnimal: Animal = {
    id: data.id || (nextNum < 10 ? `HF-00${nextNum}` : `HF-0${nextNum}`),
    dbId: Date.now(),
    earTag: data.earTag || data.id || `ET-${1000 + nextNum}`,
    name: data.name || data.id || `Animal ${nextNum}`,
    breed: data.breed || "HF",
    species: data.species || "Cattle",
    sex: (data.sex as any) || "Female",
    status: (data.status as any) || "Lactating",
    dob: data.dob || new Date().toISOString().split("T")[0],
    age: data.age || "2y",
    lactation: data.lactation ? Number(data.lactation) : 1,
    dim: data.dim ? Number(data.dim) : 60,
    milk: data.milk ? Number(data.milk) : 24,
    location: data.location || "Shed 1",
    dam: data.dam || "—",
    sire: data.sire || "—",
    group: data.group || "High Milking Group",
    weightKg: data.weightKg ? Number(data.weightKg) : 550,
    rfid: data.rfid || "",
    photo: data.photo || ""
  };
  const locals = getLocalAnimals();
  locals.unshift(newAnimal);
  saveLocalAnimals(locals);
  return newAnimal;
}

export async function updateAnimal(id: string, data: Partial<Animal>): Promise<Animal> {
  const targetId = (id && id !== "undefined") ? id : (data.id || "HF-027");
  try {
    const updated = await request(`/animals/${encodeURIComponent(targetId)}`, {
      method: "PUT",
      body: JSON.stringify({ ...data, id: targetId }),
    });
    if (updated) {
      const locals = getLocalAnimals();
      const idx = locals.findIndex(a => a.id.toLowerCase() === targetId.toLowerCase() || (a.earTag && a.earTag.toLowerCase() === targetId.toLowerCase()));
      if (idx >= 0) {
        locals[idx] = { ...locals[idx], ...updated };
      }
      saveLocalAnimals(locals);
      return updated;
    }
  } catch (err) {
    console.warn("API updateAnimal failed, updating locally:", err);
    addToOfflineQueue(`/animals/${encodeURIComponent(targetId)}`, "PUT", data, `Update Animal: ${targetId}`);
  }
  const locals = getLocalAnimals();
  const idx = locals.findIndex(a => a.id.toLowerCase() === targetId.toLowerCase() || (a.earTag && a.earTag.toLowerCase() === targetId.toLowerCase()));
  if (idx >= 0) {
    locals[idx] = { ...locals[idx], ...data };
    saveLocalAnimals(locals);
    return locals[idx];
  }
  return {
    id: targetId,
    dbId: 0,
    earTag: data.earTag || targetId,
    name: data.name || targetId,
    breed: data.breed || "HF",
    sex: (data.sex as any) || "Female",
    status: (data.status as any) || "Lactating",
    dob: data.dob || "",
    age: data.age || "",
    ...data
  } as Animal;
}

export async function deleteAnimal(id: string): Promise<any> {
  const cleanId = (id || "").trim();
  try {
    const res = await request(`/animals/${encodeURIComponent(cleanId)}`, {
      method: "DELETE",
    });
    const locals = getLocalAnimals().filter(
      (a) => a.id.toLowerCase() !== cleanId.toLowerCase() && (!a.earTag || a.earTag.toLowerCase() !== cleanId.toLowerCase())
    );
    saveLocalAnimals(locals);
    return res;
  } catch (err: any) {
    console.warn("API delete animal warning, updating local state:", err);
    const locals = getLocalAnimals().filter(
      (a) => a.id.toLowerCase() !== cleanId.toLowerCase() && (!a.earTag || a.earTag.toLowerCase() !== cleanId.toLowerCase())
    );
    saveLocalAnimals(locals);
    return { success: true, message: `Animal ${cleanId} removed.` };
  }
}

export async function sellAnimal(id: string, data: { buyer: string; salePrice: number; reason: string; weight: number }): Promise<any> {
  try {
    const res = await request(`/animals/${encodeURIComponent(id)}/sell`, {
      method: "POST",
      body: JSON.stringify(data),
    });
    const locals = getLocalAnimals();
    const idx = locals.findIndex(a => a.id.toLowerCase() === id.toLowerCase() || (a.earTag && a.earTag.toLowerCase() === id.toLowerCase()));
    if (idx >= 0) {
      locals[idx].status = "Sold";
      saveLocalAnimals(locals);
    }
    return res;
  } catch (err) {
    const locals = getLocalAnimals();
    const idx = locals.findIndex(a => a.id.toLowerCase() === id.toLowerCase() || (a.earTag && a.earTag.toLowerCase() === id.toLowerCase()));
    if (idx >= 0) {
      locals[idx].status = "Sold";
      saveLocalAnimals(locals);
    }
    return { success: true, message: `Animal ${id} marked as Sold.` };
  }
}

export async function recordMortality(id: string, data: { cause: string; diseaseHistory: string; treatmentNotes: string; financialValue: number; postMortemNotes: string }): Promise<any> {
  try {
    const res = await request(`/animals/${encodeURIComponent(id)}/mortality`, {
      method: "POST",
      body: JSON.stringify(data),
    });
    const locals = getLocalAnimals();
    const idx = locals.findIndex(a => a.id.toLowerCase() === id.toLowerCase() || (a.earTag && a.earTag.toLowerCase() === id.toLowerCase()));
    if (idx >= 0) {
      locals[idx].status = "Dead";
      saveLocalAnimals(locals);
    }
    return res;
  } catch (err) {
    const locals = getLocalAnimals();
    const idx = locals.findIndex(a => a.id.toLowerCase() === id.toLowerCase() || (a.earTag && a.earTag.toLowerCase() === id.toLowerCase()));
    if (idx >= 0) {
      locals[idx].status = "Dead";
      saveLocalAnimals(locals);
    }
    return { success: true, message: `Animal ${id} marked as Dead.` };
  }
}

// --- MILK RECORDS & ALERTS ---
const MILK_CACHE_KEY = "dairy_farm_milk_records_cache";

export function getLocalMilkRecords(): MilkRecord[] {
  try {
    const raw = localStorage.getItem(MILK_CACHE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {}
  return [...initialMilkRecords];
}

export function saveLocalMilkRecords(records: MilkRecord[]) {
  try {
    localStorage.setItem(MILK_CACHE_KEY, JSON.stringify(records));
  } catch {}
}

export async function getMilkRecords(params?: { date?: string; session?: string; animalId?: string }): Promise<MilkRecord[]> {
  try {
    const query = params ? "?" + new URLSearchParams(Object.entries(params).filter(([_, v]) => Boolean(v)) as [string, string][]).toString() : "";
    const data = await request(`/milk-records${query}`);
    if (Array.isArray(data)) {
      if (!params || Object.keys(params).length === 0) {
        saveLocalMilkRecords(data);
      }
      return data;
    }
    return getLocalMilkRecords();
  } catch (err) {
    console.warn("Could not fetch milk from API, using offline/local cache fallback:", err);
    let result = getLocalMilkRecords();
    if (params?.date) {
      result = result.filter(r => r.date === params.date);
    }
    if (params?.session && params.session !== "Both" && params.session !== "All") {
      result = result.filter(r => r.session === params.session);
    }
    if (params?.animalId) {
      result = result.filter(r => r.animalId.toLowerCase() === params.animalId!.toLowerCase());
    }
    return result;
  }
}

export async function createMilkRecord(data: Partial<MilkRecord> & { overwrite?: boolean; updateIfExists?: boolean }): Promise<MilkRecord> {
  try {
    const res = await request("/milk-records", {
      method: "POST",
      body: JSON.stringify(data),
    });
    // Sync local cache
    const current = getLocalMilkRecords();
    const idx = current.findIndex(r => r.id === res.id || (r.animalId.toLowerCase() === (res.animalId || "").toLowerCase() && r.date === res.date && r.session === res.session));
    if (idx >= 0) {
      current[idx] = res;
    } else {
      current.unshift(res);
    }
    saveLocalMilkRecords(current);
    return res;
  } catch (err) {
    console.warn("API unavailable, persisting milk record locally & adding to queue:", err);
    addToOfflineQueue("/milk-records", "POST", data, `Milk Log: ${data.animalId || "Cow"}`);
    const current = getLocalMilkRecords();
    const morning = Number(data.morningLitres ?? 0);
    const evening = Number(data.eveningLitres ?? 0);
    const third = Number(data.thirdMilkingLitres ?? 0);
    const total = Number(data.totalLitres ?? (morning + evening + third));
    const targetId = data.animalId || "HF-027";
    const targetName = data.name || "Cow";
    const recDate = data.date || new Date().toISOString().split("T")[0];
    const recSession = data.session || "Both";

    const existingIdx = current.findIndex(r => 
      (data.id && r.id === data.id) ||
      (r.animalId.toLowerCase() === targetId.toLowerCase() && r.date === recDate && r.session === recSession)
    );

    let savedRecord: MilkRecord;
    if (existingIdx >= 0 && (data.overwrite || data.updateIfExists || data.id)) {
      current[existingIdx] = {
        ...current[existingIdx],
        name: targetName,
        morningLitres: morning,
        eveningLitres: evening,
        thirdMilkingLitres: third,
        totalLitres: total,
        fatPercent: data.fatPercent !== undefined ? Number(data.fatPercent) : current[existingIdx].fatPercent,
        proteinPercent: data.proteinPercent !== undefined ? Number(data.proteinPercent) : current[existingIdx].proteinPercent,
        snfPercent: data.snfPercent !== undefined ? Number(data.snfPercent) : current[existingIdx].snfPercent,
        scc: data.scc !== undefined ? Number(data.scc) : current[existingIdx].scc,
        quality: data.quality || current[existingIdx].quality || "Standard",
        rejectedLitres: data.rejectedLitres !== undefined ? Number(data.rejectedLitres) : current[existingIdx].rejectedLitres,
        rejectionReason: data.rejectionReason ?? current[existingIdx].rejectionReason,
      };
      savedRecord = current[existingIdx];
    } else {
      savedRecord = {
        id: data.id && String(data.id).startsWith("M-") ? data.id : `M-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        animalId: targetId,
        name: targetName,
        date: recDate,
        session: recSession,
        morningLitres: morning,
        eveningLitres: evening,
        thirdMilkingLitres: third,
        totalLitres: total,
        fatPercent: data.fatPercent !== undefined ? Number(data.fatPercent) : 3.8,
        proteinPercent: data.proteinPercent !== undefined ? Number(data.proteinPercent) : 3.2,
        snfPercent: data.snfPercent !== undefined ? Number(data.snfPercent) : 8.8,
        scc: data.scc !== undefined ? Number(data.scc) : 160,
        quality: data.quality || "Standard",
        rejectedLitres: Number(data.rejectedLitres ?? 0),
        rejectionReason: data.rejectionReason || "",
      };
      current.unshift(savedRecord);
    }
    saveLocalMilkRecords(current);
    return savedRecord;
  }
}

export async function updateMilkRecord(id: string, data: Partial<MilkRecord>): Promise<MilkRecord> {
  try {
    const res = await request(`/milk-records/${encodeURIComponent(id)}`, {
      method: "PUT",
      body: JSON.stringify(data),
    });
    const current = getLocalMilkRecords();
    const idx = current.findIndex(r => r.id === id);
    if (idx >= 0) {
      current[idx] = res;
      saveLocalMilkRecords(current);
    }
    return res;
  } catch (err) {
    const current = getLocalMilkRecords();
    const idx = current.findIndex(r => r.id === id);
    if (idx >= 0) {
      current[idx] = { ...current[idx], ...data };
      saveLocalMilkRecords(current);
      return current[idx];
    }
    throw err;
  }
}

export async function deleteMilkRecord(id: string): Promise<any> {
  try {
    const res = await request(`/milk-records/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    const current = getLocalMilkRecords().filter(r => r.id !== id);
    saveLocalMilkRecords(current);
    return res;
  } catch (err) {
    const current = getLocalMilkRecords().filter(r => r.id !== id);
    saveLocalMilkRecords(current);
    return { success: true, message: "Removed locally." };
  }
}

export async function bulkSaveMilkRecords(records: Partial<MilkRecord>[]): Promise<{ success: boolean; count: number; records: MilkRecord[] }> {
  try {
    const res = await request("/milk-records/bulk", {
      method: "POST",
      body: JSON.stringify({ records }),
    });
    if (res?.records) {
      // Refresh local cache
      const current = getLocalMilkRecords();
      res.records.forEach((saved: MilkRecord) => {
        const idx = current.findIndex(r => r.id === saved.id || (r.animalId.toLowerCase() === saved.animalId.toLowerCase() && r.date === saved.date));
        if (idx >= 0) {
          current[idx] = saved;
        } else {
          current.unshift(saved);
        }
      });
      saveLocalMilkRecords(current);
    }
    return res;
  } catch (err) {
    console.warn("Bulk save API unavailable, updating local cache:", err);
    addToOfflineQueue("/milk-records/bulk", "POST", { records }, `Bulk Milk Sync (${records.length} cows)`);
    const current = getLocalMilkRecords();
    const updatedList: MilkRecord[] = [];
    records.forEach(rec => {
      const morning = Number(rec.morningLitres ?? 0);
      const evening = Number(rec.eveningLitres ?? 0);
      const third = Number(rec.thirdMilkingLitres ?? 0);
      const total = Number(rec.totalLitres ?? (morning + evening + third));
      const targetId = rec.animalId || "HF-027";
      const targetName = rec.name || "Cow";
      const recDate = rec.date || new Date().toISOString().split("T")[0];

      const idx = current.findIndex(r => 
        (rec.id && r.id === rec.id) ||
        (r.animalId.toLowerCase() === targetId.toLowerCase() && r.date === recDate)
      );

      if (idx >= 0) {
        current[idx] = {
          ...current[idx],
          name: targetName,
          morningLitres: morning,
          eveningLitres: evening,
          thirdMilkingLitres: third,
          totalLitres: total,
          fatPercent: rec.fatPercent !== undefined ? Number(rec.fatPercent) : current[idx].fatPercent,
          snfPercent: rec.snfPercent !== undefined ? Number(rec.snfPercent) : current[idx].snfPercent,
          quality: rec.quality || current[idx].quality || "Standard",
        };
        updatedList.push(current[idx]);
      } else if (total > 0 || morning > 0 || evening > 0) {
        const newR: MilkRecord = {
          id: `M-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
          animalId: targetId,
          name: targetName,
          date: recDate,
          session: rec.session || "Both",
          morningLitres: morning,
          eveningLitres: evening,
          thirdMilkingLitres: third,
          totalLitres: total,
          fatPercent: rec.fatPercent !== undefined ? Number(rec.fatPercent) : 3.8,
          proteinPercent: 3.2,
          snfPercent: rec.snfPercent !== undefined ? Number(rec.snfPercent) : 8.8,
          scc: 160,
          quality: rec.quality || "Standard",
        };
        current.unshift(newR);
        updatedList.push(newR);
      }
    });
    saveLocalMilkRecords(current);
    return { success: true, count: updatedList.length, records: updatedList };
  }
}

export async function getMilkAlerts(): Promise<MilkAlert[]> {
  try {
    return await request("/milk-alerts");
  } catch {
    return [...initialMilkAlerts];
  }
}

export async function acknowledgeMilkAlert(id: string): Promise<any> {
  try {
    return await request(`/milk-alerts/${id}/acknowledge`, { method: "POST" });
  } catch {
    return { success: true };
  }
}

// --- BREEDING & CALVING ---
const BREEDING_CACHE_KEY = "dairy_farm_breeding_records_cache";
const CALVING_CACHE_KEY = "dairy_farm_calving_records_cache";

export function getLocalBreedingRecords(): BreedingEvent[] {
  try {
    const raw = localStorage.getItem(BREEDING_CACHE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {}
  return [...initialBreedingEvents];
}

export function saveLocalBreedingRecords(records: BreedingEvent[]) {
  try {
    localStorage.setItem(BREEDING_CACHE_KEY, JSON.stringify(records));
  } catch {}
}

export function getLocalCalvingRecords(): CalvingRecord[] {
  try {
    const raw = localStorage.getItem(CALVING_CACHE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {}
  return [...initialCalvingRecords];
}

export function saveLocalCalvingRecords(records: CalvingRecord[]) {
  try {
    localStorage.setItem(CALVING_CACHE_KEY, JSON.stringify(records));
  } catch {}
}

export async function getBreedingEvents(params?: {
  animalId?: string;
  result?: string;
  search?: string;
  from?: string;
  to?: string;
}): Promise<BreedingEvent[]> {
  try {
    const query = params ? "?" + new URLSearchParams(Object.entries(params).filter(([_, v]) => Boolean(v)) as [string, string][]).toString() : "";
    const data = await request(`/breeding${query}`);
    if (Array.isArray(data)) {
      if (!params || Object.keys(params).length === 0) {
        saveLocalBreedingRecords(data);
      }
      return data;
    }
    return getLocalBreedingRecords();
  } catch (err) {
    console.warn("Could not fetch breeding from API, using offline/local cache fallback:", err);
    let list = getLocalBreedingRecords();
    if (params?.animalId) {
      list = list.filter(b => (b.animalId || "").toLowerCase() === params.animalId!.toLowerCase());
    }
    if (params?.result && params.result !== "All" && params.result !== "ALL") {
      list = list.filter(b => b.result.toLowerCase() === params.result!.toLowerCase());
    }
    if (params?.search) {
      const q = params.search.toLowerCase();
      list = list.filter(b =>
        (b.animal && b.animal.toLowerCase().includes(q)) ||
        (b.animalId && b.animalId.toLowerCase().includes(q)) ||
        (b.semenBull && b.semenBull.toLowerCase().includes(q)) ||
        (b.technician && b.technician.toLowerCase().includes(q)) ||
        (b.notes && b.notes.toLowerCase().includes(q))
      );
    }
    if (params?.from) {
      list = list.filter(b => (b.heatDate >= params.from! || (b.aiDate && b.aiDate >= params.from!)));
    }
    if (params?.to) {
      list = list.filter(b => (b.heatDate <= params.to! || (b.aiDate && b.aiDate <= params.to!)));
    }
    return list;
  }
}

export async function getBreedingEventById(id: string): Promise<BreedingEvent> {
  try {
    return await request(`/breeding/${encodeURIComponent(id)}`);
  } catch (err) {
    const list = getLocalBreedingRecords();
    const found = list.find(b => b.id === id);
    if (found) return found;
    throw err;
  }
}

export async function createBreedingEvent(data: Partial<BreedingEvent>): Promise<BreedingEvent> {
  try {
    const res = await request("/breeding", {
      method: "POST",
      body: JSON.stringify(data),
    });
    const current = getLocalBreedingRecords();
    const idx = current.findIndex(b => b.id === res.id);
    if (idx >= 0) current[idx] = res;
    else current.unshift(res);
    saveLocalBreedingRecords(current);
    return res;
  } catch (err) {
    console.warn("API unavailable, persisting breeding event locally:", err);
    addToOfflineQueue("/breeding", "POST", data, `Breeding: ${data.animalId || "Animal"}`);
    const current = getLocalBreedingRecords();
    const targetAnimalId = data.animalId || (data.animal ? data.animal.split(" ")[0].trim() : "HF-027");

    let calcExpectedCalving = data.expectedCalving || "";
    if (data.aiDate && !calcExpectedCalving) {
      const d = new Date(data.aiDate);
      if (!isNaN(d.getTime())) {
        d.setDate(d.getDate() + 280);
        calcExpectedCalving = d.toISOString().split("T")[0];
      }
    }

    let calcPdDate = data.pdDate || "";
    if (data.aiDate && !calcPdDate && data.result === "Pending") {
      const d = new Date(data.aiDate);
      if (!isNaN(d.getTime())) {
        d.setDate(d.getDate() + 35);
        calcPdDate = d.toISOString().split("T")[0];
      }
    }

    const newEvent: BreedingEvent = {
      id: `B-${Date.now()}`,
      animal: data.animal || targetAnimalId,
      animalId: targetAnimalId,
      heatDate: data.heatDate || new Date().toISOString().split("T")[0],
      aiDate: data.aiDate || "",
      semenBull: data.semenBull || "AltaWheel USA Straw #894",
      technician: data.technician || "Ali Hassan (Certified AI Tech)",
      pdDate: calcPdDate,
      result: data.result || "Pending",
      expectedCalving: calcExpectedCalving,
      actualCalving: data.actualCalving || "",
      servicesCount: Number(data.servicesCount) || 1,
      notes: data.notes || "",
    };

    current.unshift(newEvent);
    saveLocalBreedingRecords(current);
    return newEvent;
  }
}

export async function updateBreedingEvent(id: string, data: Partial<BreedingEvent>): Promise<BreedingEvent> {
  try {
    const res = await request(`/breeding/${encodeURIComponent(id)}`, {
      method: "PUT",
      body: JSON.stringify(data),
    });
    const current = getLocalBreedingRecords();
    const idx = current.findIndex(b => b.id === id);
    if (idx >= 0) current[idx] = res;
    saveLocalBreedingRecords(current);
    return res;
  } catch (err) {
    console.warn("API unavailable, updating breeding event locally:", err);
    addToOfflineQueue(`/breeding/${encodeURIComponent(id)}`, "PUT", data, `Update Breeding: ${id}`);
    const current = getLocalBreedingRecords();
    const idx = current.findIndex(b => b.id === id);
    if (idx >= 0) {
      current[idx] = { ...current[idx], ...data };
      saveLocalBreedingRecords(current);
      return current[idx];
    }
    throw err;
  }
}

export async function deleteBreedingEvent(id: string): Promise<{ success: boolean; message: string }> {
  try {
    const res = await request(`/breeding/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    const current = getLocalBreedingRecords().filter(b => b.id !== id);
    saveLocalBreedingRecords(current);
    return res;
  } catch (err) {
    const current = getLocalBreedingRecords().filter(b => b.id !== id);
    saveLocalBreedingRecords(current);
    return { success: true, message: "Removed locally." };
  }
}

export async function getBreedingTimeline(animalId?: string): Promise<any[]> {
  try {
    const query = animalId ? `?animalId=${encodeURIComponent(animalId)}` : "";
    const data = await request(`/breeding/timeline${query}`);
    if (Array.isArray(data)) return data;
    return generateLocalBreedingTimeline(animalId);
  } catch (err) {
    console.warn("Could not fetch breeding timeline from API, using fallback generator:", err);
    return generateLocalBreedingTimeline(animalId);
  }
}

function generateLocalBreedingTimeline(animalId?: string): any[] {
  const list = getLocalBreedingRecords();
  const events: any[] = [];

  list.forEach(b => {
    if (animalId && (b.animalId || "").toLowerCase() !== animalId.toLowerCase()) return;
    const animalName = b.animal || b.animalId;

    if (b.heatDate) {
      events.push({
        id: `timeline-heat-${b.id}`,
        breedingId: b.id,
        animalId: b.animalId,
        animalName: animalName,
        date: b.heatDate,
        type: "Heat Observed",
        stage: "Day 0 (Standing Heat)",
        title: `Standing Heat Observed for ${animalName}`,
        description: b.notes || "Natural estrus signs detected. Ready for artificial insemination.",
        technician: b.technician || "Herdsman",
        status: "Completed",
        result: b.result,
      });
    }

    if (b.aiDate) {
      events.push({
        id: `timeline-ai-${b.id}`,
        breedingId: b.id,
        animalId: b.animalId,
        animalName: animalName,
        date: b.aiDate,
        type: "AI Performed",
        stage: "12h Post Estrus",
        title: `Artificial Insemination Performed (Service #${b.servicesCount || 1})`,
        description: `Straw / Sire: ${b.semenBull || "Standard Straw"} · Inseminator: ${b.technician || "Certified AI Tech"}`,
        technician: b.technician || "AI Tech",
        status: "Completed",
        result: b.result,
        semenBull: b.semenBull,
      });
    }

    if (b.pdDate || (b.aiDate && b.result)) {
      const pdDate = b.pdDate || (() => {
        const d = new Date(b.aiDate);
        d.setDate(d.getDate() + 35);
        return d.toISOString().split("T")[0];
      })();
      events.push({
        id: `timeline-pd-${b.id}`,
        breedingId: b.id,
        animalId: b.animalId,
        animalName: animalName,
        date: pdDate,
        type: "Pregnancy Diagnosis",
        stage: "Day 35 (Ultrasound)",
        title: `Pregnancy Diagnosis: ${b.result || "Pending Check"}`,
        description: b.result === "Positive"
          ? `Confirmed pregnant via transrectal ultrasound. Expected calving: ${b.expectedCalving || "In ~280 days"}`
          : b.result === "Negative"
          ? "Diagnosed open / non-pregnant. Schedule for next estrus cycle observation."
          : "Ultrasound verification scheduled 35 days post-insemination.",
        technician: b.technician || "Veterinarian",
        status: b.result === "Pending" ? "Scheduled" : "Completed",
        result: b.result,
      });
    }

    if (b.expectedCalving && b.result !== "Negative") {
      events.push({
        id: `timeline-calving-${b.id}`,
        breedingId: b.id,
        animalId: b.animalId,
        animalName: animalName,
        date: b.expectedCalving,
        type: "Expected Calving",
        stage: "~280 Days Gestation",
        title: `Expected Calving Window for ${animalName}`,
        description: `Projected delivery date based on 280-day bovine gestation cycle from AI date (${b.aiDate}).`,
        technician: "Maternity Team",
        status: b.actualCalving ? "Delivered" : "Upcoming",
        result: b.result,
      });
    }
  });

  events.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  return events;
}

export async function getAnimalBreedingHistory(animalId: string): Promise<{
  animalId: string;
  breedingEvents: BreedingEvent[];
  calvingRecords: CalvingRecord[];
  totalServices: number;
  activePregnancy: BreedingEvent | null;
}> {
  try {
    return await request(`/breeding/animal/${encodeURIComponent(animalId)}`);
  } catch (err) {
    const list = getLocalBreedingRecords().filter(b => (b.animalId || "").toLowerCase() === animalId.toLowerCase());
    const calvings = getLocalCalvingRecords().filter(c => (c.damId || "").toLowerCase() === animalId.toLowerCase());
    return {
      animalId,
      breedingEvents: list,
      calvingRecords: calvings,
      totalServices: list.length,
      activePregnancy: list.find(b => b.result === "Positive") || null,
    };
  }
}

export async function recordHeatEvent(data: {
  animalId: string;
  heatDate: string;
  heatSigns?: string;
  heatMethod?: string;
  technician?: string;
  notes?: string;
}): Promise<BreedingEvent> {
  try {
    const res = await request("/breeding/record-heat", {
      method: "POST",
      body: JSON.stringify(data),
    });
    const current = getLocalBreedingRecords();
    current.unshift(res);
    saveLocalBreedingRecords(current);
    return res;
  } catch (err) {
    const newEvent: BreedingEvent = {
      id: `B-${Date.now()}`,
      animal: data.animalId,
      animalId: data.animalId,
      heatDate: data.heatDate,
      aiDate: "",
      semenBull: "",
      technician: data.technician || "Herdsman Team",
      pdDate: "",
      result: "Pending",
      expectedCalving: "",
      actualCalving: "",
      servicesCount: 1,
      notes: data.notes || "Standing heat observed and recorded.",
    };
    const current = getLocalBreedingRecords();
    current.unshift(newEvent);
    saveLocalBreedingRecords(current);
    return newEvent;
  }
}

export async function recordAiEvent(data: {
  animalId: string;
  heatDate?: string;
  aiDate: string;
  semenBull?: string;
  technician?: string;
  servicesCount?: number;
  notes?: string;
}): Promise<BreedingEvent> {
  try {
    const res = await request("/breeding/record-ai", {
      method: "POST",
      body: JSON.stringify(data),
    });
    const current = getLocalBreedingRecords();
    const idx = current.findIndex(b => b.id === res.id || (b.animalId === res.animalId && !b.aiDate));
    if (idx >= 0) current[idx] = res;
    else current.unshift(res);
    saveLocalBreedingRecords(current);
    return res;
  } catch (err) {
    let calcExpectedCalving = "";
    const dCalv = new Date(data.aiDate);
    if (!isNaN(dCalv.getTime())) {
      dCalv.setDate(dCalv.getDate() + 280);
      calcExpectedCalving = dCalv.toISOString().split("T")[0];
    }
    let calcPdDate = "";
    const dPd = new Date(data.aiDate);
    if (!isNaN(dPd.getTime())) {
      dPd.setDate(dPd.getDate() + 35);
      calcPdDate = dPd.toISOString().split("T")[0];
    }

    const current = getLocalBreedingRecords();
    let event = current.find(b => b.animalId.toLowerCase() === data.animalId.toLowerCase() && !b.aiDate);
    if (event) {
      event.aiDate = data.aiDate;
      event.semenBull = data.semenBull || "AltaWheel USA Straw #894";
      event.technician = data.technician || "Ali Hassan (Certified AI Tech)";
      event.servicesCount = data.servicesCount || event.servicesCount || 1;
      event.expectedCalving = calcExpectedCalving;
      event.pdDate = calcPdDate;
      if (data.notes) event.notes = (event.notes ? event.notes + " | " : "") + data.notes;
    } else {
      event = {
        id: `B-${Date.now()}`,
        animal: data.animalId,
        animalId: data.animalId,
        heatDate: data.heatDate || data.aiDate,
        aiDate: data.aiDate,
        semenBull: data.semenBull || "AltaWheel USA Straw #894",
        technician: data.technician || "Ali Hassan (Certified AI Tech)",
        pdDate: calcPdDate,
        result: "Pending",
        expectedCalving: calcExpectedCalving,
        actualCalving: "",
        servicesCount: data.servicesCount || 1,
        notes: data.notes || "Insemination performed.",
      };
      current.unshift(event);
    }
    saveLocalBreedingRecords(current);
    return event;
  }
}

export async function recordPdEvent(data: {
  animalId: string;
  pdDate: string;
  result: "Positive" | "Negative" | "Suspicious" | "Pending";
  pdMethod?: string;
  veterinarian?: string;
  notes?: string;
}): Promise<BreedingEvent> {
  try {
    const res = await request("/breeding/record-pd", {
      method: "POST",
      body: JSON.stringify(data),
    });
    const current = getLocalBreedingRecords();
    const idx = current.findIndex(b => b.id === res.id || b.animalId === res.animalId);
    if (idx >= 0) current[idx] = res;
    else current.unshift(res);
    saveLocalBreedingRecords(current);
    return res;
  } catch (err) {
    const current = getLocalBreedingRecords();
    let event = current.find(b => b.animalId.toLowerCase() === data.animalId.toLowerCase());
    if (event) {
      event.pdDate = data.pdDate;
      event.result = data.result;
      if (data.veterinarian) event.technician = data.veterinarian;
      if (data.notes) event.notes = (event.notes ? event.notes + " | " : "") + data.notes;
    } else {
      event = {
        id: `B-${Date.now()}`,
        animal: data.animalId,
        animalId: data.animalId,
        heatDate: data.pdDate,
        aiDate: data.pdDate,
        semenBull: "Recorded at PD",
        technician: data.veterinarian || "Dr. Imran",
        pdDate: data.pdDate,
        result: data.result,
        expectedCalving: "",
        actualCalving: "",
        servicesCount: 1,
        notes: data.notes || `Pregnancy Diagnosis: ${data.result}`,
      };
      current.unshift(event);
    }
    saveLocalBreedingRecords(current);
    return event;
  }
}

export async function getBreedingSettings(): Promise<{
  gestationPeriodDays: number;
  pdCheckDays: number;
  heatToAiHours: number;
}> {
  try {
    return await request("/breeding/settings");
  } catch {
    return {
      gestationPeriodDays: 280,
      pdCheckDays: 35,
      heatToAiHours: 12,
    };
  }
}

export async function updateBreedingSettings(settings: {
  gestationPeriodDays?: number;
  pdCheckDays?: number;
  heatToAiHours?: number;
}): Promise<{
  success: boolean;
  gestationPeriodDays: number;
  pdCheckDays: number;
  heatToAiHours: number;
}> {
  try {
    return await request("/breeding/settings", {
      method: "PUT",
      body: JSON.stringify(settings),
    });
  } catch {
    return {
      success: true,
      gestationPeriodDays: settings.gestationPeriodDays || 280,
      pdCheckDays: settings.pdCheckDays || 35,
      heatToAiHours: settings.heatToAiHours || 12,
    };
  }
}

export async function getCalvingRecords(): Promise<CalvingRecord[]> {
  try {
    const data = await request("/calving");
    if (Array.isArray(data)) {
      saveLocalCalvingRecords(data);
      return data;
    }
    return getLocalCalvingRecords();
  } catch (err) {
    return getLocalCalvingRecords();
  }
}

export async function createCalvingRecord(data: Partial<CalvingRecord> & { registerInHerd?: boolean }): Promise<CalvingRecord> {
  try {
    const res = await request("/calving", {
      method: "POST",
      body: JSON.stringify(data),
    });
    const current = getLocalCalvingRecords();
    current.unshift(res);
    saveLocalCalvingRecords(current);
    return res;
  } catch (err) {
    const newCalv: CalvingRecord = {
      id: `CALV-${Date.now()}`,
      damId: data.damId || "HF-027",
      damName: data.damName || "Dam",
      sireId: data.sireId || "Bull",
      expectedDate: data.expectedDate || new Date().toISOString().split("T")[0],
      actualDate: data.actualDate || new Date().toISOString().split("T")[0],
      difficulty: data.difficulty || "Normal",
      calfCount: data.calfCount || 1,
      calfSex: data.calfSex || "Female",
      birthWeight: Number(data.birthWeight) || 38,
      calfId: data.calfId || `HF-${Date.now().toString().slice(-3)}`,
      colostrumFedHours: Number(data.colostrumFedHours) || 2,
      colostrumLitres: Number(data.colostrumLitres) || 4,
      complications: data.complications || "None",
      registeredInHerd: data.registerInHerd ?? true,
    };
    const current = getLocalCalvingRecords();
    current.unshift(newCalv);
    saveLocalCalvingRecords(current);
    return newCalv;
  }
}

// --- CALVES & GROWTH ---
export async function getCalfGrowth(): Promise<CalfGrowthRecord[]> {
  return request("/calves/growth");
}

export async function createCalfGrowth(data: Partial<CalfGrowthRecord>): Promise<CalfGrowthRecord> {
  return request("/calves/growth", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

// --- DISEASES & MEDICINES ---
export async function getDiseases(): Promise<Disease[]> {
  try {
    return await request("/diseases");
  } catch {
    return initialDiseases;
  }
}

export async function createDisease(data: Partial<Disease>): Promise<Disease> {
  return request("/diseases", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function updateDisease(id: string, data: Partial<Disease>): Promise<Disease> {
  return request(`/diseases/${encodeURIComponent(id)}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });
}

export async function deleteDisease(id: string): Promise<any> {
  return request(`/diseases/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}

export async function getMedicines(): Promise<MedicineItem[]> {
  try {
    return await request("/medicines");
  } catch {
    return initialMedicines;
  }
}

export async function createMedicine(data: Partial<MedicineItem>): Promise<MedicineItem> {
  return request("/medicines", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function updateMedicine(id: string, data: Partial<MedicineItem>): Promise<MedicineItem> {
  return request(`/medicines/${encodeURIComponent(id)}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });
}

export async function deleteMedicine(id: string): Promise<any> {
  return request(`/medicines/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}

// --- HEALTH RECORDS & VACCINATIONS ---
export async function getHealthRecords(params?: { animalId?: string; status?: string; search?: string; from?: string; to?: string }): Promise<HealthRecord[]> {
  try {
    const q = new URLSearchParams();
    if (params?.animalId) q.set("animalId", params.animalId);
    if (params?.status && params.status !== "All") q.set("status", params.status);
    if (params?.search) q.set("search", params.search);
    if (params?.from) q.set("from", params.from);
    if (params?.to) q.set("to", params.to);
    const path = `/health-records${q.toString() ? `?${q.toString()}` : ""}`;
    return await request(path);
  } catch {
    return initialHealthRecords;
  }
}

export async function getHealthRecordById(id: string): Promise<HealthRecord> {
  return request(`/health-records/${encodeURIComponent(id)}`);
}

export async function createHealthRecord(data: Partial<HealthRecord>): Promise<HealthRecord> {
  return request("/health-records", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function updateHealthRecord(id: string, data: Partial<HealthRecord>): Promise<HealthRecord> {
  return request(`/health-records/${encodeURIComponent(id)}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });
}

export async function deleteHealthRecord(id: string): Promise<any> {
  return request(`/health-records/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}

export interface HealthSummaryResponse {
  totalMedicalRecords: number;
  totalCases: number;
  activeCasesInTreatment: number;
  inTreatmentCases: number;
  recoveredCases: number;
  milkWithdrawalHolds: number;
  activeWithdrawalsCount: number;
  activeWithdrawals?: any[];
  vaccinationProgramsCompleted: number;
  vaccinationProgramsTotal: number;
  upcomingVaccinations: number;
  totalCost: number;
}

export async function getHealthSummary(): Promise<HealthSummaryResponse> {
  try {
    return await request("/health/summary");
  } catch {
    const todayStr = new Date().toISOString().split("T")[0];
    const totalMedicalRecords = initialHealthRecords.length;
    const activeCasesInTreatment = initialHealthRecords.filter(h => h.status === "In Treatment" || h.status === "Sick").length;
    const activeWithdrawals = initialHealthRecords.filter(h => {
      if (h.withdrawalDays > 0) {
        if (h.status === "In Treatment") return true;
        if (h.withdrawalUntil && h.withdrawalUntil >= todayStr) return true;
      }
      return false;
    });
    const vaccinationProgramsCompleted = initialVaccinations.filter(v => v.status === "Completed").length;
    return {
      totalMedicalRecords,
      totalCases: totalMedicalRecords,
      activeCasesInTreatment,
      inTreatmentCases: activeCasesInTreatment,
      recoveredCases: initialHealthRecords.filter(h => h.status === "Recovered").length,
      milkWithdrawalHolds: activeWithdrawals.length,
      activeWithdrawalsCount: activeWithdrawals.length,
      activeWithdrawals,
      vaccinationProgramsCompleted,
      vaccinationProgramsTotal: initialVaccinations.length,
      upcomingVaccinations: initialVaccinations.filter(v => v.status === "Scheduled").length,
      totalCost: initialHealthRecords.reduce((s, h) => s + (h.cost || 0), 0)
    };
  }
}

export async function getVaccinations(params?: { status?: string; search?: string }): Promise<VaccinationSchedule[]> {
  try {
    const q = new URLSearchParams();
    if (params?.status && params.status !== "All") q.set("status", params.status);
    if (params?.search) q.set("search", params.search);
    const path = `/vaccinations${q.toString() ? `?${q.toString()}` : ""}`;
    return await request(path);
  } catch {
    return initialVaccinations;
  }
}

export async function createVaccination(data: Partial<VaccinationSchedule>): Promise<VaccinationSchedule> {
  return request("/vaccinations", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function updateVaccination(id: string, data: Partial<VaccinationSchedule>): Promise<VaccinationSchedule> {
  return request(`/vaccinations/${encodeURIComponent(id)}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });
}

export async function deleteVaccination(id: string): Promise<any> {
  return request(`/vaccinations/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}

export async function completeVaccination(id: string): Promise<any> {
  return request(`/vaccinations/${encodeURIComponent(id)}/complete`, {
    method: "POST",
  });
}

// --- FEEDS & RATIONS ---
export async function getFeedSummary(): Promise<{
  totalValuation: number;
  lowStockCount: number;
  activePlans: number;
  estCostPerCow: number | null;
  totalFeeds: number;
}> {
  try {
    return await request("/feeds/summary");
  } catch {
    const totalValuation = initialFeeds.reduce((sum, f) => sum + (f.stock * f.unitPrice), 0);
    const lowStockCount = initialFeeds.filter(f => f.stock <= f.minStock).length;
    const totalCows = initialRationPlans.reduce((sum, r) => sum + (r.targetCowCount || 0), 0);
    const totalDailyCost = initialRationPlans.reduce((sum, r) => sum + (r.dailyGroupCost || 0), 0);
    const estCostPerCow = totalCows > 0 ? Math.round(totalDailyCost / totalCows) : null;
    return {
      totalValuation,
      lowStockCount,
      activePlans: initialRationPlans.length,
      estCostPerCow,
      totalFeeds: initialFeeds.length
    };
  }
}

export async function getFeeds(params?: { category?: string; search?: string }): Promise<FeedItem[]> {
  try {
    const q = new URLSearchParams();
    if (params?.category && params.category !== "All") q.set("category", params.category);
    if (params?.search) q.set("search", params.search);
    const path = `/feeds${q.toString() ? `?${q.toString()}` : ""}`;
    return await request(path);
  } catch {
    return initialFeeds;
  }
}

export async function getFeedById(id: string): Promise<FeedItem> {
  return request(`/feeds/${encodeURIComponent(id)}`);
}

export async function createFeed(data: Partial<FeedItem>): Promise<FeedItem> {
  return request("/feeds", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function updateFeed(id: string, data: Partial<FeedItem>): Promise<FeedItem> {
  return request(`/feeds/${encodeURIComponent(id)}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });
}

export async function deleteFeed(id: string): Promise<any> {
  return request(`/feeds/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}

export async function getRations(): Promise<RationPlan[]> {
  try {
    return await request("/rations");
  } catch {
    return initialRationPlans;
  }
}

export async function createRation(data: Partial<RationPlan>): Promise<RationPlan> {
  return request("/rations", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function updateRation(id: string, data: Partial<RationPlan>): Promise<RationPlan> {
  return request(`/rations/${encodeURIComponent(id)}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });
}

export async function deleteRation(id: string): Promise<any> {
  return request(`/rations/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}

export async function distributeRationFeed(rationId: string, customCows?: number, notes?: string): Promise<any> {
  return request("/feeds/distribute", {
    method: "POST",
    body: JSON.stringify({ rationId, customCows, notes }),
  });
}

export async function getFeedConsumption(): Promise<any[]> {
  try {
    return await request("/feeds/consumption");
  } catch {
    return [];
  }
}

// --- INVENTORY ---
export async function getInventorySummary(params?: { from?: string; to?: string }): Promise<{
  totalValuation: number;
  uniqueSkus: number;
  lowStockCount: number;
  auditLogsCount: number;
  feedsCount: number;
  medicinesCount: number;
}> {
  try {
    const q = new URLSearchParams();
    if (params?.from) q.set("from", params.from);
    if (params?.to) q.set("to", params.to);
    const path = `/inventory/summary${q.toString() ? `?${q.toString()}` : ""}`;
    return await request(path);
  } catch {
    const feedsValuation = initialFeeds.reduce((sum, f) => sum + (f.stock * f.unitPrice), 0);
    const medsValuation = initialMedicines.reduce((sum, m) => sum + (m.quantity * m.unitPrice), 0);
    const lowStockCount =
      initialFeeds.filter(f => f.stock <= f.minStock).length +
      initialMedicines.filter(m => m.quantity <= 5).length;
    return {
      totalValuation: feedsValuation + medsValuation,
      uniqueSkus: initialFeeds.length + initialMedicines.length,
      lowStockCount,
      auditLogsCount: 0,
      feedsCount: initialFeeds.length,
      medicinesCount: initialMedicines.length
    };
  }
}

export async function getInventory(params?: { category?: string; status?: string; search?: string }): Promise<any[]> {
  try {
    const q = new URLSearchParams();
    if (params?.category && params.category !== "All") q.set("category", params.category);
    if (params?.status && params.status !== "All") q.set("status", params.status);
    if (params?.search) q.set("search", params.search);
    const path = `/inventory${q.toString() ? `?${q.toString()}` : ""}`;
    return await request(path);
  } catch {
    return [
      ...initialFeeds.map(f => ({
        id: f.id,
        name: f.name,
        category: "Feed & Forage",
        quantity: f.stock,
        stock: f.stock,
        unit: f.unit,
        unitPrice: f.unitPrice,
        minLevel: f.minStock,
        status: f.stock <= f.minStock ? "Low Stock" : "In Stock",
        supplier: f.supplier,
        reorderLevel: f.minStock * 1.5,
        totalValuation: f.stock * f.unitPrice
      })),
      ...initialMedicines.map(m => ({
        id: m.id,
        name: m.name,
        category: "Veterinary Medicine",
        quantity: m.quantity,
        stock: m.quantity,
        unit: m.unit,
        unitPrice: m.unitPrice,
        minLevel: 5,
        status: m.quantity <= 5 ? "Low Stock" : "In Stock",
        supplier: m.supplier,
        reorderLevel: 10,
        totalValuation: m.quantity * m.unitPrice
      }))
    ];
  }
}

export async function purchaseInventoryStock(data: any): Promise<any> {
  return request("/inventory/purchase", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function consumeInventoryStock(data: { itemId: string; quantity: number; reason?: string; performedBy?: string }): Promise<any> {
  return request("/inventory/consume", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function adjustInventoryStock(data: { itemId: string; newCount: number; reason?: string }): Promise<any> {
  return request("/inventory/adjust", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function deleteInventoryItem(id: string): Promise<any> {
  return request(`/inventory/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}

export async function getInventoryLogs(): Promise<any[]> {
  try {
    return await request("/inventory/logs");
  } catch {
    return [];
  }
}

// --- CUSTOMERS & SUPPLIERS ---
export async function getCustomers(): Promise<Customer[]> {
  try {
    return await request("/customers");
  } catch {
    return initialCustomers;
  }
}

export async function createCustomer(data: Partial<Customer>): Promise<Customer> {
  return request("/customers", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function getSuppliers(): Promise<Supplier[]> {
  try {
    return await request("/suppliers");
  } catch {
    return initialSuppliers;
  }
}

export async function createSupplier(data: Partial<Supplier>): Promise<Supplier> {
  return request("/suppliers", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

// --- FINANCE ---
export async function getFinance(params?: { type?: string; category?: string; search?: string; from?: string; to?: string }): Promise<FinancialTransaction[]> {
  try {
    const q = new URLSearchParams();
    if (params?.type && params.type !== "All") q.set("type", params.type);
    if (params?.category && params.category !== "All") q.set("category", params.category);
    if (params?.search) q.set("search", params.search);
    if (params?.from) q.set("from", params.from);
    if (params?.to) q.set("to", params.to);
    const path = `/finance${q.toString() ? `?${q.toString()}` : ""}`;
    return await request(path);
  } catch {
    return initialTransactions;
  }
}

export async function getFinanceSummary(params?: { from?: string; to?: string }): Promise<{
  totalIncome: number;
  totalExpense: number;
  netProfit: number;
  marginPercent: number | null;
  milkRevenue: number;
  feedExpenses: number;
  vetExpenses: number;
  laborExpenses: number;
  transactionCount: number;
}> {
  try {
    const q = new URLSearchParams();
    if (params?.from) q.set("from", params.from);
    if (params?.to) q.set("to", params.to);
    const path = `/finance/summary${q.toString() ? `?${q.toString()}` : ""}`;
    return await request(path);
  } catch {
    let txs = [...initialTransactions];
    if (params?.from) txs = txs.filter(t => t.date >= String(params.from));
    if (params?.to) txs = txs.filter(t => t.date <= String(params.to));
    const totalIncome = txs.filter(t => t.type === "Income").reduce((a, b) => a + b.amount, 0);
    const totalExpense = txs.filter(t => t.type === "Expense").reduce((a, b) => a + b.amount, 0);
    return {
      totalIncome,
      totalExpense,
      netProfit: totalIncome - totalExpense,
      marginPercent: totalIncome > 0 ? Number((((totalIncome - totalExpense) / totalIncome) * 100).toFixed(1)) : null,
      milkRevenue: 520000,
      feedExpenses: 110000,
      vetExpenses: 34500,
      laborExpenses: 70000,
      transactionCount: txs.length
    };
  }
}

export async function createTransaction(data: Partial<FinancialTransaction>): Promise<FinancialTransaction> {
  return request("/finance", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function updateTransaction(id: string, data: Partial<FinancialTransaction>): Promise<FinancialTransaction> {
  return request(`/finance/${encodeURIComponent(id)}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });
}

export async function deleteTransaction(id: string): Promise<any> {
  return request(`/finance/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}

// --- REPORTS ---
export async function getFinancialReport(params?: { from?: string; to?: string }): Promise<any> {
  try {
    const q = new URLSearchParams();
    if (params?.from) q.set("from", params.from);
    if (params?.to) q.set("to", params.to);
    const path = `/reports/financial${q.toString() ? `?${q.toString()}` : ""}`;
    return await request(path);
  } catch {
    return {
      totalIncome: 655500,
      totalExpense: 249500,
      netProfit: 406000,
      marginPercent: 61.9,
      categories: {
        "Milk Sales": 520000,
        "Cattle Sales": 135500,
        "Feed & Fodder": 110000,
        "Labor & Salaries": 70000,
        "Veterinary & Medicine": 34500,
        "Utilities & Power": 35000
      },
      transactions: initialTransactions
    };
  }
}

// --- TASKS ---
const TASKS_CACHE_KEY = "dairy_farm_tasks_cache";
const REMINDERS_CACHE_KEY = "dairy_farm_reminders_cache";

export function getLocalTasks(): TaskItem[] {
  try {
    const raw = localStorage.getItem(TASKS_CACHE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {}
  return [...initialTasks];
}

export function saveLocalTasks(records: TaskItem[]) {
  try {
    localStorage.setItem(TASKS_CACHE_KEY, JSON.stringify(records));
  } catch {}
}

export function getLocalReminders(): any[] {
  try {
    const raw = localStorage.getItem(REMINDERS_CACHE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {}
  return [
    {
      id: "REM-1",
      title: "Pregnancy Check for HF-052 Zara",
      description: "Perform ultrasound scan 35 days post AI service.",
      dueDate: "2024-05-16",
      priority: "High",
      targetPage: "Breeding",
      targetId: "HF-052",
      status: "Active",
      category: "Breeding",
      source: "Automated"
    },
    {
      id: "REM-2",
      title: "HS & BQ Vaccination Booster",
      description: "Administer semi-annual booster for young stock and dry cows.",
      dueDate: "2024-05-21",
      priority: "Medium",
      targetPage: "Health",
      targetId: "HF-031",
      status: "Active",
      category: "Veterinary",
      source: "Automated"
    }
  ];
}

export function saveLocalReminders(records: any[]) {
  try {
    localStorage.setItem(REMINDERS_CACHE_KEY, JSON.stringify(records));
  } catch {}
}

export async function getTasksSummary(): Promise<{
  totalAssigned: number;
  pendingExecution: number;
  highPriorityUrgent: number;
  completedDuties: number;
}> {
  try {
    return await request("/tasks/summary");
  } catch {
    const tasks = getLocalTasks();
    const totalAssigned = tasks.length;
    const pendingExecution = tasks.filter(t => t.status !== "Completed").length;
    const highPriorityUrgent = tasks.filter(t => t.priority === "High" && t.status !== "Completed").length;
    const completedDuties = tasks.filter(t => t.status === "Completed").length;
    return {
      totalAssigned,
      pendingExecution,
      highPriorityUrgent,
      completedDuties
    };
  }
}

export async function getTasks(params?: { status?: string; priority?: string; search?: string; assignedTo?: string }): Promise<TaskItem[]> {
  try {
    const q = new URLSearchParams();
    if (params?.status && params.status !== "All") q.set("status", params.status);
    if (params?.priority && params.priority !== "All") q.set("priority", params.priority);
    if (params?.search) q.set("search", params.search);
    if (params?.assignedTo) q.set("assignedTo", params.assignedTo);
    const path = `/tasks${q.toString() ? `?${q.toString()}` : ""}`;
    const data = await request(path);
    if (Array.isArray(data)) {
      if (!params || Object.keys(params).length === 0) {
        saveLocalTasks(data);
      }
      return data;
    }
    return getLocalTasks();
  } catch {
    let list = getLocalTasks();
    if (params?.status && params.status !== "All") {
      if (params.status === "Pending") list = list.filter(t => t.status !== "Completed");
      else list = list.filter(t => t.status.toLowerCase() === params.status?.toLowerCase());
    }
    if (params?.priority && params.priority !== "All") {
      list = list.filter(t => t.priority.toLowerCase() === params.priority?.toLowerCase());
    }
    if (params?.assignedTo) {
      list = list.filter(t => t.assignedTo.toLowerCase().includes(params.assignedTo!.toLowerCase()));
    }
    if (params?.search) {
      const q = params.search.toLowerCase();
      list = list.filter(t => t.title.toLowerCase().includes(q) || t.target.toLowerCase().includes(q) || (t.notes && t.notes.toLowerCase().includes(q)));
    }
    return list;
  }
}

export async function createTask(data: Partial<TaskItem>): Promise<TaskItem> {
  try {
    const res = await request("/tasks", {
      method: "POST",
      body: JSON.stringify(data),
    });
    const current = getLocalTasks();
    current.unshift(res);
    saveLocalTasks(current);
    return res;
  } catch (err) {
    const newTask: TaskItem = {
      id: `T-${Date.now()}`,
      title: data.title || "New Task",
      taskType: (data.taskType || "General") as any,
      target: data.target || "Farm Herd",
      dueDate: data.dueDate || new Date().toISOString().split("T")[0],
      priority: (data.priority || "Medium") as any,
      assignedTo: data.assignedTo || "Muhammad Ali (Manager)",
      status: (data.status || "Pending") as any,
      notes: data.notes || "",
      completionDate: data.completionDate,
    };
    const current = getLocalTasks();
    current.unshift(newTask);
    saveLocalTasks(current);
    addToOfflineQueue("/tasks", "POST", newTask, `Create Task: ${newTask.title}`);
    return newTask;
  }
}

export async function updateTask(id: string, data: Partial<TaskItem>): Promise<TaskItem> {
  try {
    const res = await request(`/tasks/${encodeURIComponent(id)}`, {
      method: "PUT",
      body: JSON.stringify(data),
    });
    const current = getLocalTasks();
    const idx = current.findIndex(t => t.id === id);
    if (idx >= 0) {
      current[idx] = res;
    } else {
      current.unshift(res);
    }
    saveLocalTasks(current);
    return res;
  } catch (err) {
    const current = getLocalTasks();
    const idx = current.findIndex(t => t.id === id);
    let updated: TaskItem;
    if (idx >= 0) {
      current[idx] = { ...current[idx], ...data };
      updated = current[idx];
    } else {
      updated = {
        id,
        title: data.title || "Task",
        taskType: (data.taskType || "General") as any,
        target: data.target || "Farm Herd",
        dueDate: data.dueDate || new Date().toISOString().split("T")[0],
        priority: (data.priority || "Medium") as any,
        assignedTo: data.assignedTo || "Staff",
        status: (data.status || "Pending") as any,
        notes: data.notes || "",
        ...data,
      };
      current.unshift(updated);
    }
    saveLocalTasks(current);
    addToOfflineQueue(`/tasks/${encodeURIComponent(id)}`, "PUT", data, `Update Task: ${id}`);
    return updated;
  }
}

export async function deleteTask(id: string): Promise<any> {
  try {
    const res = await request(`/tasks/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    const current = getLocalTasks().filter(t => t.id !== id);
    saveLocalTasks(current);
    return res;
  } catch (err) {
    const current = getLocalTasks().filter(t => t.id !== id);
    saveLocalTasks(current);
    addToOfflineQueue(`/tasks/${encodeURIComponent(id)}`, "DELETE", {}, `Delete Task: ${id}`);
    return { success: true };
  }
}

// --- REMINDERS & AUTOMATED ALERTS ---
export async function getReminders(): Promise<any[]> {
  try {
    const data = await request("/reminders");
    if (Array.isArray(data)) {
      saveLocalReminders(data);
      return data;
    }
    return getLocalReminders();
  } catch {
    return getLocalReminders();
  }
}

export async function createReminder(data: {
  title: string;
  description?: string;
  dueDate: string;
  priority?: "High" | "Medium" | "Low";
  targetPage?: string;
  targetId?: string;
  category?: string;
}): Promise<any> {
  try {
    const res = await request("/reminders", {
      method: "POST",
      body: JSON.stringify(data),
    });
    const current = getLocalReminders();
    current.unshift(res);
    saveLocalReminders(current);
    return res;
  } catch {
    const newRem = {
      id: `REM-${Date.now()}`,
      title: data.title,
      description: data.description || "",
      dueDate: data.dueDate,
      priority: data.priority || "Medium",
      targetPage: data.targetPage || "Tasks & Reminders",
      targetId: data.targetId || "",
      status: "Active",
      category: data.category || "General",
      source: "Custom",
      date: data.dueDate,
      message: data.description || data.title,
    };
    const current = getLocalReminders();
    current.unshift(newRem);
    saveLocalReminders(current);
    return newRem;
  }
}

export async function updateReminder(id: string, data: any): Promise<any> {
  try {
    const res = await request(`/reminders/${encodeURIComponent(id)}`, {
      method: "PUT",
      body: JSON.stringify(data),
    });
    const current = getLocalReminders();
    const idx = current.findIndex(r => r.id === id);
    if (idx >= 0) current[idx] = { ...current[idx], ...data };
    saveLocalReminders(current);
    return res;
  } catch {
    const current = getLocalReminders();
    const idx = current.findIndex(r => r.id === id);
    if (idx >= 0) current[idx] = { ...current[idx], ...data };
    saveLocalReminders(current);
    return { success: true };
  }
}

export async function deleteReminder(id: string): Promise<any> {
  try {
    const res = await request(`/reminders/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    const current = getLocalReminders().filter(r => r.id !== id);
    saveLocalReminders(current);
    return res;
  } catch {
    const current = getLocalReminders().filter(r => r.id !== id);
    saveLocalReminders(current);
    return { success: true };
  }
}

// --- SETTINGS ---
export async function getSettings(): Promise<FarmSettings> {
  try {
    return await request("/settings");
  } catch {
    return initialSettings;
  }
}

export async function saveSettings(data: Partial<FarmSettings>): Promise<any> {
  return request("/settings", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

// --- ROLES & PERMISSIONS ---
const PERMISSIONS_KEY = "dairy_farm_permissions_cache";
const USERS_KEY = "dairy_farm_users_cache";

export function getLocalRolePermissions(): RolePermissionMatrix[] {
  try {
    const raw = localStorage.getItem(PERMISSIONS_KEY);
    return raw ? JSON.parse(raw) : initialRolePermissions;
  } catch {
    return initialRolePermissions;
  }
}

export function saveLocalRolePermissions(data: RolePermissionMatrix[]) {
  try {
    localStorage.setItem(PERMISSIONS_KEY, JSON.stringify(data));
  } catch {}
}

export function getLocalUsers(): AppUser[] {
  try {
    const raw = localStorage.getItem(USERS_KEY);
    return raw ? JSON.parse(raw) : initialUsers;
  } catch {
    return initialUsers;
  }
}

export function saveLocalUsers(data: AppUser[]) {
  try {
    localStorage.setItem(USERS_KEY, JSON.stringify(data));
  } catch {}
}

export async function getRoles(): Promise<AppRole[]> {
  try {
    return await request("/roles");
  } catch {
    return initialRoles;
  }
}

export async function getRoleById(id: number): Promise<AppRole> {
  return request(`/roles/${id}`);
}

export async function getRolePermissions(roleId?: number): Promise<RolePermissionMatrix[]> {
  try {
    const path = roleId ? `/permissions?roleId=${roleId}` : "/permissions";
    const data = await request(path);
    if (Array.isArray(data) && data.length > 0) {
      if (!roleId) {
        saveLocalRolePermissions(data);
      }
      return data;
    }
    return getLocalRolePermissions();
  } catch {
    const local = getLocalRolePermissions();
    if (roleId) {
      return local.filter(r => r.roleId === roleId);
    }
    return local;
  }
}

export async function updateRolePermissions(roleId: number, permissions: ModulePermission[]): Promise<any> {
  try {
    const res = await request(`/permissions/role/${roleId}`, {
      method: "PUT",
      body: JSON.stringify({ permissions }),
    });
    // Sync local storage cache
    const current = getLocalRolePermissions();
    const idx = current.findIndex(r => r.roleId === roleId);
    if (idx >= 0) {
      current[idx].permissions = permissions;
    } else {
      const role = initialRoles.find(r => r.id === roleId);
      current.push({
        roleId,
        roleName: role?.name || `Role #${roleId}`,
        permissions
      });
    }
    saveLocalRolePermissions(current);
    return res;
  } catch (err: any) {
    // Fallback locally and record offline sync
    const current = getLocalRolePermissions();
    const idx = current.findIndex(r => r.roleId === roleId);
    if (idx >= 0) {
      current[idx].permissions = permissions;
    } else {
      const role = initialRoles.find(r => r.id === roleId);
      current.push({
        roleId,
        roleName: role?.name || `Role #${roleId}`,
        permissions
      });
    }
    saveLocalRolePermissions(current);
    addToOfflineQueue(`/permissions/role/${roleId}`, "PUT", { permissions }, `Update Permissions: Role ${roleId}`);
    return { success: true, localFallback: true };
  }
}

// --- USER MANAGEMENT ---
export async function getUsers(): Promise<AppUser[]> {
  try {
    const data = await request("/users");
    if (Array.isArray(data) && data.length > 0) {
      saveLocalUsers(data);
      return data;
    }
    return getLocalUsers();
  } catch {
    return getLocalUsers();
  }
}

export async function getUserById(id: number): Promise<AppUser> {
  return request(`/users/${id}`);
}

export async function createUser(data: Partial<AppUser>): Promise<AppUser> {
  try {
    const res = await request("/users", {
      method: "POST",
      body: JSON.stringify(data),
    });
    const current = getLocalUsers();
    current.push(res);
    saveLocalUsers(current);
    return res;
  } catch (err) {
    const current = getLocalUsers();
    const nextId = Math.max(...current.map(u => u.id), 0) + 1;
    const roleId = Number(data.roleId) || 2;
    const roleObj = initialRoles.find(r => r.id === roleId) || initialRoles[1];
    const newUser: AppUser = {
      id: nextId,
      name: data.name || "New Staff",
      email: data.email || "staff@dairyfarm.local",
      phone: data.phone || "",
      roleId: roleObj.id,
      roleName: roleObj.name,
      status: (data.status || "Active") as "Active" | "Inactive",
      createdAt: new Date().toISOString().split("T")[0]
    };
    current.push(newUser);
    saveLocalUsers(current);
    addToOfflineQueue("/users", "POST", newUser, `Create User: ${newUser.name}`);
    return newUser;
  }
}

export async function updateUser(id: number, data: Partial<AppUser>): Promise<AppUser> {
  try {
    const res = await request(`/users/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    });
    const current = getLocalUsers();
    const idx = current.findIndex(u => u.id === id);
    if (idx >= 0) current[idx] = { ...current[idx], ...res };
    saveLocalUsers(current);
    return res;
  } catch (err) {
    const current = getLocalUsers();
    const idx = current.findIndex(u => u.id === id);
    let updated = { ...current[idx], ...data };
    if (data.roleId) {
      const roleObj = initialRoles.find(r => r.id === Number(data.roleId));
      if (roleObj) {
        updated.roleId = roleObj.id;
        updated.roleName = roleObj.name;
      }
    }
    if (idx >= 0) {
      current[idx] = updated as AppUser;
    }
    saveLocalUsers(current);
    addToOfflineQueue(`/users/${id}`, "PUT", data, `Update User: ${id}`);
    return updated as AppUser;
  }
}

export async function deleteUser(id: number): Promise<any> {
  try {
    const res = await request(`/users/${id}`, {
      method: "DELETE",
    });
    const current = getLocalUsers().filter(u => u.id !== id);
    saveLocalUsers(current);
    return res;
  } catch (err) {
    const current = getLocalUsers().filter(u => u.id !== id);
    saveLocalUsers(current);
    addToOfflineQueue(`/users/${id}`, "DELETE", {}, `Delete User: ${id}`);
    return { success: true };
  }
}

// --- AUDIT LOGS ---
export async function getAuditLogs(params?: { module?: string; action?: string; userId?: number; search?: string }): Promise<AuditLogItem[]> {
  try {
    const q = new URLSearchParams();
    if (params?.module && params.module !== "All") q.set("module", params.module);
    if (params?.action && params.action !== "All") q.set("action", params.action);
    if (params?.userId) q.set("userId", String(params.userId));
    if (params?.search) q.set("search", params.search);
    const path = `/audit-logs${q.toString() ? `?${q.toString()}` : ""}`;
    return await request(path);
  } catch {
    return initialAuditLogs;
  }
}

// --- SYSTEM FLAGS ---
export async function getSystemFlags(): Promise<SystemFlags> {
  try {
    return await request("/settings/flags");
  } catch {
    return initialSystemFlags;
  }
}

export async function updateSystemFlags(flags: Partial<SystemFlags>): Promise<SystemFlags> {
  return request("/settings/flags", {
    method: "POST",
    body: JSON.stringify(flags),
  });
}

