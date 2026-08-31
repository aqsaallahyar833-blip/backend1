import {
  Animal,
  MilkRecord,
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
  NotificationItem,
  MultiFarm,
  UserRoleProfile,
  FarmSettings,
  MilkAlert,
  AppRole,
  AppUser,
  RolePermissionMatrix,
  ModulePermission,
  PermissionModule,
  AuditLogItem,
  SystemFlags
} from "./types";

export const initialAnimals: Animal[] = [
  {
    id: "COW-001",
    dbId: 1,
    earTag: "COW-001",
    rfid: "982000412384910",
    name: "Bella",
    breed: "Holstein Friesian",
    sex: "Female",
    dob: "2021-03-15",
    age: "3y 5m",
    colorMarkings: "Black and white patched",
    source: "Homebred",
    status: "Lactating",
    group: "High Milking Group",
    location: "Shed 1 - Free Stall Lactating Parlor",
    dam: "COW-098",
    sire: "BULL-APOLLO",
    lactation: 2,
    dim: 115,
    milk: 31.5,
    weightKg: 580,
    heightCm: 145,
    remarks: "Top herd producer, calm temperament, high milking speed.",
    farmId: 1
  },
  {
    id: "COW-002",
    dbId: 2,
    earTag: "COW-002",
    rfid: "982000412384911",
    name: "Daisy",
    breed: "Jersey",
    sex: "Female",
    dob: "2021-06-20",
    age: "3y 2m",
    colorMarkings: "Fawn / Light brown",
    source: "Purchased",
    purchaseDate: "2023-01-10",
    purchasePrice: 280000,
    status: "Lactating",
    group: "High Milking Group",
    location: "Shed 1 - Free Stall Lactating Parlor",
    dam: "JER-DAM-41",
    sire: "JER-SIRE-BOLT",
    lactation: 2,
    dim: 85,
    milk: 26.0,
    weightKg: 460,
    heightCm: 132,
    remarks: "High fat content (4.8%), excellent feed conversion efficiency.",
    farmId: 1
  },
  {
    id: "COW-003",
    dbId: 3,
    earTag: "COW-003",
    rfid: "982000412384912",
    name: "Luna",
    breed: "Sahiwal",
    sex: "Female",
    dob: "2020-11-10",
    age: "3y 9m",
    colorMarkings: "Reddish Dun",
    source: "Homebred",
    status: "Pregnant",
    group: "Medium Milking Group",
    location: "Shed 2 - Dry & Maternity Barn",
    dam: "SAH-M12",
    sire: "SAH-BULL-RUSTAM",
    lactation: 3,
    dim: 210,
    milk: 18.5,
    weightKg: 510,
    heightCm: 138,
    remarks: "Confirmed pregnant 45 days post AI. Heat-tolerant native breed.",
    farmId: 1
  },
  {
    id: "COW-004",
    dbId: 4,
    earTag: "COW-004",
    rfid: "982000412384913",
    name: "Rosie",
    breed: "Holstein Friesian",
    sex: "Female",
    dob: "2019-08-04",
    age: "5y 0m",
    colorMarkings: "Predominantly white with black spots",
    source: "Homebred",
    status: "Dry",
    group: "Dry Group",
    location: "Shed 2 - Dry & Maternity Barn",
    dam: "COW-055",
    sire: "BULL-TITAN",
    lactation: 4,
    dim: 0,
    milk: 0,
    weightKg: 620,
    heightCm: 148,
    remarks: "Dry period started. Due to calve in approximately 40 days.",
    farmId: 1
  },
  {
    id: "COW-005",
    dbId: 5,
    earTag: "COW-005",
    rfid: "982000412384914",
    name: "Molly",
    breed: "Crossbred (HF x Sahiwal)",
    sex: "Female",
    dob: "2022-01-18",
    age: "2y 7m",
    colorMarkings: "Black with brown patches",
    source: "Homebred",
    status: "Sick",
    group: "Quarantine / Hospital",
    location: "Shed 5 - Sire / Quarantine Unit",
    dam: "COW-003",
    sire: "BULL-APOLLO",
    lactation: 1,
    dim: 42,
    milk: 14.0,
    weightKg: 490,
    heightCm: 140,
    remarks: "Under clinical mastitis treatment. Milk withheld from bulk tank.",
    farmId: 1
  }
];

export function getLocalDateString(offsetDays = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function generateInitialMilkRecords(): MilkRecord[] {
  const records: MilkRecord[] = [];
  const cows = [
    { id: "COW-001", name: "Bella", morning: 16.5, evening: 15.0, fat: 3.8, protein: 3.2, snf: 8.6 },
    { id: "COW-002", name: "Daisy", morning: 13.5, evening: 12.5, fat: 4.8, protein: 3.6, snf: 9.0 },
    { id: "COW-003", name: "Luna", morning: 9.5, evening: 9.0, fat: 4.2, protein: 3.4, snf: 8.7 }
  ];

  for (let i = 0; i <= 14; i++) {
    const dateStr = getLocalDateString(-i);
    cows.forEach(cow => {
      const variance = (Math.sin(i * 1.5 + cow.morning) * 1.2);
      const morning = Number(Math.max(4, cow.morning + variance).toFixed(1));
      const evening = Number(Math.max(4, cow.evening + variance * 0.8).toFixed(1));
      const total = Number((morning + evening).toFixed(1));
      
      records.push({
        id: `MR-${dateStr}-${cow.id}`,
        animalId: cow.id,
        animalTag: cow.id,
        date: dateStr,
        morningLitres: morning,
        eveningLitres: evening,
        totalLitres: total,
        fatPercentage: cow.fat,
        proteinPercentage: cow.protein,
        snfPercentage: cow.snf,
        qualityGrade: "Grade A",
        shift: "Both",
        milkerName: "Rashid Mahmood",
        notes: "Normal milking session, machine stripped."
      });
    });
  }

  return records;
}

export const initialMilkRecords: MilkRecord[] = generateInitialMilkRecords();

export const initialMilkAlerts: MilkAlert[] = [
  {
    id: "ALT-1",
    animalId: "COW-005",
    animalTag: "COW-005",
    date: getLocalDateString(0),
    type: "Production Drop",
    severity: "High",
    message: "Milk yield decreased by 35% compared to 7-day average. Mastitis screening recommended.",
    isResolved: false
  }
];

export const initialBreedingEvents: BreedingEvent[] = [
  {
    id: "BRD-1",
    animalId: "COW-003",
    animalTag: "COW-003",
    eventType: "Artificial Insemination",
    eventDate: getLocalDateString(-45),
    bullTag: "BULL-APOLLO",
    semenBatch: "SEM-HF-2024-91",
    inseminator: "Dr. Asif Javed (Vet)",
    method: "Artificial Insemination",
    result: "Positive",
    cost: 3500,
    notes: "Confirmed positive by ultrasound on day 35."
  },
  {
    id: "BRD-2",
    animalId: "COW-001",
    animalTag: "COW-001",
    eventType: "Heat Observed",
    eventDate: getLocalDateString(-12),
    method: "Visual Observation",
    result: "Pending",
    cost: 0,
    notes: "Clear standing heat signs, scheduled for AI."
  }
];

export const initialCalvingRecords: CalvingRecord[] = [
  {
    id: "CALV-1",
    animalId: "COW-001",
    damTag: "COW-001",
    calvingDate: getLocalDateString(-115),
    calvingType: "Normal",
    calfGender: "Female",
    calfTag: "CALF-010",
    calfWeightKg: 38.5,
    easeOfCalving: "Unassisted",
    survivalStatus: "Alive",
    notes: "Healthy heifer calf, colostrum fed within 1 hour."
  }
];

export const initialCalfGrowth: CalfGrowthRecord[] = [
  {
    id: "GRW-1",
    calfId: "CALF-010",
    calfTag: "CALF-010",
    date: getLocalDateString(-30),
    weightKg: 58.0,
    heightCm: 84.0,
    heartGirthCm: 90.0,
    feedingStage: "Starter Grain & Milk Replacer",
    healthStatus: "Healthy",
    notes: "Steady daily gain of 650g/day."
  }
];

export const initialDiseases: Disease[] = [
  {
    id: "DIS-1",
    name: "Mastitis (Clinical / Subclinical)",
    category: "Mammary",
    commonSymptoms: "Swollen hot quarter, curdled milk, drop in yield, elevated SCC.",
    recommendedTreatments: "Intramammary antibiotic infusions (Intramast-DC), anti-inflammatories, frequent strip milking."
  },
  {
    id: "DIS-2",
    name: "Foot and Mouth Disease (FMD)",
    category: "Infectious",
    commonSymptoms: "High fever, excessive salivation (stringy), vesicles on tongue/lips, hoof lesions causing lameness.",
    recommendedTreatments: "Isolation, antiseptic mouth washes (potassium permanganate), antibiotic cover for secondary infections, vaccination prophylaxis."
  },
  {
    id: "DIS-3",
    name: "Hemorrhagic Septicemia (HS / Gal Ghotu)",
    category: "Infectious",
    commonSymptoms: "Sudden high fever, swelling of throat/neck, severe respiratory distress, frothing at mouth.",
    recommendedTreatments: "Immediate IV antibiotics (Oxytetracycline/Sulfa drugs), NSAIDs, intensive hydration, pre-monsoon vaccination."
  },
  {
    id: "DIS-4",
    name: "Blackleg (BQ)",
    category: "Infectious",
    commonSymptoms: "Crepitating swelling under skin (gas crackling) on thighs/shoulders, acute lameness, high fever.",
    recommendedTreatments: "High-dose crystalline penicillin in early stages, NSAIDs, annual combined vaccine."
  },
  {
    id: "DIS-5",
    name: "Tick-Borne Fever (Theileriosis / Babesiosis)",
    category: "Parasitic",
    commonSymptoms: "Enlarged superficial lymph nodes, persistent high fever, pale/jaundiced mucous membranes, hemoglobinuria (red urine).",
    recommendedTreatments: "Buparvaquone (Theileriosis), Diminazene aceturate / Imidocarb (Babesiosis), supportive iron/B-complex tonics, acaricide spraying."
  },
  {
    id: "DIS-6",
    name: "Bovine Respiratory Disease (Pneumonia)",
    category: "Respiratory",
    commonSymptoms: "Nasal discharge, coughing, rapid shallow breathing, fever > 103°F, dullness.",
    recommendedTreatments: "Broad-spectrum antibiotics (Florfenicol / Tulathromycin), NSAIDs (Flunixin), clean ventilated bedding."
  },
  {
    id: "DIS-7",
    name: "Subclinical / Clinical Ketosis",
    category: "Metabolic",
    commonSymptoms: "Sweet acetone smell in breath/milk, rapid body condition loss post-calving, appetite drop for concentrates.",
    recommendedTreatments: "Oral propylene glycol drench, IV 50% dextrose, corticosteroid injection, niacin supplement."
  },
  {
    id: "DIS-8",
    name: "Milk Fever (Hypocalcemia)",
    category: "Metabolic",
    commonSymptoms: "Muscle tremors, inability to rise (downer cow), S-shaped neck curvature, cold extremities post-calving.",
    recommendedTreatments: "Slow IV Calcium Borogluconate 400ml warmed to body temp, followed by subcutaneous calcium gel."
  },
  {
    id: "DIS-9",
    name: "Metritis / Retained Placenta",
    category: "Reproductive",
    commonSymptoms: "Foul-smelling reddish-brown uterine discharge 2-10 days postpartum, fever, reduced milk.",
    recommendedTreatments: "Systemic Ceftiofur antibiotics, PGF2a luteolytic hormones, uterine flushes if indicated."
  },
  {
    id: "DIS-10",
    name: "Sole Ulcer / Foot Rot (Lameness)",
    category: "Hoof/Lameness",
    commonSymptoms: "Reluctance to walk, arched back, visible hoof cleft swelling, necrotic odor.",
    recommendedTreatments: "Hoof trimming, block application to healthy claw, topical copper sulfate/antibiotic spray, systemic oxytetracycline."
  }
];

export const initialMedicines: MedicineItem[] = [
  {
    id: "MED-1",
    name: "Intramast-DC",
    manufacturer: "ICI Pakistan / PharmaVet",
    batch: "IM-2024-88",
    quantity: 85,
    unit: "tubes",
    unitPrice: 450,
    expiry: "2025-11-30",
    supplier: "Green Vet Supplies Lahore",
    withdrawalDays: 5,
    category: "Antibiotic"
  },
  {
    id: "MED-2",
    name: "Albendazole 10% Oral",
    manufacturer: "Star Laboratories",
    batch: "ALB-902",
    quantity: 45,
    unit: "bottles (1L)",
    unitPrice: 620,
    expiry: "2025-08-15",
    supplier: "VetCare Multan",
    withdrawalDays: 3,
    category: "Dewormer"
  },
  {
    id: "MED-3",
    name: "FMD Oil Adjuvant Vaccine",
    manufacturer: "Veterinary Research Institute (VRI) Lahore",
    batch: "FMD-VRI-04",
    quantity: 120,
    unit: "doses",
    unitPrice: 350,
    expiry: "2024-12-31",
    supplier: "Livestock & Dairy Development Dept",
    withdrawalDays: 0,
    category: "Vaccine"
  },
  {
    id: "MED-4",
    name: "Flunixin Meglumine (NSAID)",
    manufacturer: "Hilton Pharma Animal Health",
    batch: "FLX-551",
    quantity: 28,
    unit: "vials (100ml)",
    unitPrice: 1250,
    expiry: "2025-10-20",
    supplier: "Green Vet Supplies Lahore",
    withdrawalDays: 2,
    category: "Anti-inflammatory"
  },
  {
    id: "MED-5",
    name: "Oxytetracycline 20% LA",
    manufacturer: "Selmore Agencies",
    batch: "OXY-773",
    quantity: 34,
    unit: "vials (100ml)",
    unitPrice: 850,
    expiry: "2026-01-15",
    supplier: "VetCare Multan",
    withdrawalDays: 7,
    category: "Antibiotic"
  },
  {
    id: "MED-6",
    name: "Cal-Borogluconate 40%",
    manufacturer: "Sami Pharmaceuticals",
    batch: "CBG-110",
    quantity: 18,
    unit: "infusion bottles (450ml)",
    unitPrice: 750,
    expiry: "2025-09-30",
    supplier: "Green Vet Supplies Lahore",
    withdrawalDays: 0,
    category: "Supplement"
  }
];

export const initialHealthRecords: HealthRecord[] = [
  {
    id: "HLT-1",
    animalId: "COW-005",
    animalTag: "COW-005",
    diagnosisDate: getLocalDateString(-2),
    diseaseName: "Mastitis (Clinical)",
    severity: "Moderate",
    symptoms: "Right rear quarter swollen, hot to touch, clot flakes in foremilk.",
    treatmentPlan: "Intramast-DC infusion + Flunixin Meglumine injection for 3 days.",
    veterinarian: "Dr. Asif Javed (DVM)",
    medicationGiven: "Intramast-DC",
    dosage: "1 tube per affected quarter twice daily",
    withdrawalDays: 5,
    milkWithholdingUntil: getLocalDateString(3),
    cost: 2400,
    followUpDate: getLocalDateString(3),
    status: "In Treatment"
  },
  {
    id: "HLT-2",
    animalId: "COW-002",
    animalTag: "COW-002",
    diagnosisDate: getLocalDateString(-20),
    diseaseName: "Routine Deworming",
    severity: "Mild",
    symptoms: "Preventative quarterly parasite control.",
    treatmentPlan: "Oral drenching with Albendazole 10%.",
    veterinarian: "Dr. Asif Javed (DVM)",
    medicationGiven: "Albendazole 10% Oral",
    dosage: "60ml oral drench",
    withdrawalDays: 3,
    milkWithholdingUntil: getLocalDateString(-17),
    cost: 650,
    status: "Recovered"
  }
];

export const initialVaccinations: VaccinationSchedule[] = [
  {
    id: "VAC-1",
    vaccineName: "FMD Oil Adjuvant Vaccine",
    targetDisease: "Foot and Mouth Disease (FMD)",
    targetGroup: "All Adult Cattle",
    scheduledDate: getLocalDateString(15),
    batchNumber: "FMD-VRI-04",
    veterinarian: "Dr. Asif Javed",
    cost: 350,
    status: "Upcoming",
    notes: "Bi-annual herd booster prophylaxis."
  },
  {
    id: "VAC-2",
    vaccineName: "HS Alum Precipitated Vaccine",
    targetDisease: "Hemorrhagic Septicemia (HS)",
    targetGroup: "All Herd",
    scheduledDate: getLocalDateString(-45),
    completedDate: getLocalDateString(-45),
    batchNumber: "HS-VRI-89",
    veterinarian: "Dr. Asif Javed",
    cost: 250,
    status: "Completed",
    notes: "Pre-monsoon immunization completed."
  }
];

export const initialFeeds: FeedItem[] = [
  { id: "F-1", name: "Maize Silage (Fermented Corn)", category: "Forage", unit: "kg", unitPrice: 32, stock: 18500, minStock: 3000, supplier: "AgriSilage Punjab Ltd", dmPercent: 32, cpPercent: 8.5, meEnergy: 10.8, status: "Available" },
  { id: "F-2", name: "Wanda / Concentrate Pellets (18% CP)", category: "Concentrate", unit: "kg", unitPrice: 145, stock: 4250, minStock: 1000, supplier: "National Feed Mills Lahore", dmPercent: 88, cpPercent: 18.0, meEnergy: 12.2, status: "Available" },
  { id: "F-3", name: "Lucerne / Alfalfa Hay", category: "Forage", unit: "kg", unitPrice: 42, stock: 6500, minStock: 1200, supplier: "Sahiwal Green Forage", dmPercent: 86, cpPercent: 16.5, meEnergy: 9.5, status: "Available" },
  { id: "F-4", name: "Wheat Straw (Bhoosa)", category: "Roughage", unit: "kg", unitPrice: 22, stock: 9200, minStock: 2000, supplier: "Local Agri Grain Sellers", dmPercent: 90, cpPercent: 3.5, meEnergy: 6.2, status: "Available" },
  { id: "F-5", name: "Minerals & Vitamin Premix", category: "Supplements", unit: "kg", unitPrice: 240, stock: 680, minStock: 150, supplier: "NutriVet Pakistan", dmPercent: 95, cpPercent: 0, meEnergy: 0, status: "Available" },
  { id: "F-6", name: "Di-Calcium Phosphate (DCP)", category: "Minerals", unit: "kg", unitPrice: 180, stock: 340, minStock: 500, supplier: "FeedTech Agro Chemicals", dmPercent: 98, cpPercent: 0, meEnergy: 0, status: "Low Stock" },
  { id: "F-7", name: "Live Yeast Culture & Toxin Binder", category: "Supplements", unit: "kg", unitPrice: 650, stock: 95, minStock: 50, supplier: "BioAgri Solutions", dmPercent: 92, cpPercent: 24.0, meEnergy: 11.0, status: "Available" },
  { id: "F-8", name: "Calf Starter Pellets (20% CP)", category: "Calf Feed", unit: "kg", unitPrice: 165, stock: 1200, minStock: 400, supplier: "National Feed Mills Lahore", dmPercent: 89, cpPercent: 20.0, meEnergy: 12.8, status: "Available" }
];

export const initialRationPlans: RationPlan[] = [
  {
    id: "RAT-1",
    name: "High Producer TMR (25L+ Daily)",
    group: "High Milking Group",
    targetCowCount: 5,
    ingredients: [
      { feedId: "F-1", feedName: "Maize Silage", kgPerCow: 32, unitPrice: 32, totalCostPerCow: 1024 },
      { feedId: "F-2", feedName: "Wanda Concentrate (18% CP)", kgPerCow: 9.5, unitPrice: 145, totalCostPerCow: 1377.5 },
      { feedId: "F-3", feedName: "Lucerne Hay", kgPerCow: 3.5, unitPrice: 42, totalCostPerCow: 147 },
      { feedId: "F-4", feedName: "Wheat Straw", kgPerCow: 1.5, unitPrice: 22, totalCostPerCow: 33 },
      { feedId: "F-5", feedName: "Minerals Premix", kgPerCow: 0.25, unitPrice: 240, totalCostPerCow: 60 },
      { feedId: "F-7", feedName: "Yeast & Toxin Binder", kgPerCow: 0.05, unitPrice: 650, totalCostPerCow: 32.5 }
    ],
    totalKgPerCow: 46.8,
    totalCostPerCow: 2674,
    costPerLiterExpected: 96.5,
    dailyGroupConsumptionKg: 234.0,
    dailyGroupCost: 13370
  },
  {
    id: "RAT-2",
    name: "Medium Producer TMR (18-25L Daily)",
    group: "Medium Milking Group",
    targetCowCount: 3,
    ingredients: [
      { feedId: "F-1", feedName: "Maize Silage", kgPerCow: 28, unitPrice: 32, totalCostPerCow: 896 },
      { feedId: "F-2", feedName: "Wanda Concentrate", kgPerCow: 6.5, unitPrice: 145, totalCostPerCow: 942.5 },
      { feedId: "F-3", feedName: "Lucerne Hay", kgPerCow: 3.0, unitPrice: 42, totalCostPerCow: 126 },
      { feedId: "F-4", feedName: "Wheat Straw", kgPerCow: 2.0, unitPrice: 22, totalCostPerCow: 44 },
      { feedId: "F-5", feedName: "Minerals Premix", kgPerCow: 0.2, unitPrice: 240, totalCostPerCow: 48 }
    ],
    totalKgPerCow: 39.7,
    totalCostPerCow: 2056.5,
    costPerLiterExpected: 91.4,
    dailyGroupConsumptionKg: 119.1,
    dailyGroupCost: 6169.5
  },
  {
    id: "RAT-3",
    name: "Dry Cow Maintenance & Transition",
    group: "Dry Group",
    targetCowCount: 1,
    ingredients: [
      { feedId: "F-1", feedName: "Maize Silage", kgPerCow: 20, unitPrice: 32, totalCostPerCow: 640 },
      { feedId: "F-4", feedName: "Wheat Straw", kgPerCow: 5, unitPrice: 22, totalCostPerCow: 110 },
      { feedId: "F-2", feedName: "Wanda Concentrate", kgPerCow: 2.5, unitPrice: 145, totalCostPerCow: 362.5 },
      { feedId: "F-5", feedName: "Minerals Premix (Dry Cow Spec)", kgPerCow: 0.2, unitPrice: 240, totalCostPerCow: 48 }
    ],
    totalKgPerCow: 27.7,
    totalCostPerCow: 1160.5,
    costPerLiterExpected: 0,
    dailyGroupConsumptionKg: 27.7,
    dailyGroupCost: 1160.5
  }
];

export const initialCustomers: Customer[] = [
  {
    id: "CUST-1",
    name: "Al-Madina Pure Dairy Shop",
    phone: "+92 300 4567890",
    email: "almadina.dairy@gmail.com",
    address: "Shop 14, Main Market, Gulberg, Lahore",
    customerType: "Commercial Wholesaler",
    dailyQuotaLitres: 45,
    ratePerLitre: 155,
    balance: 24500,
    paymentTerms: "Weekly on Mondays",
    status: "Active"
  },
  {
    id: "CUST-2",
    name: "Gourmet Bakers & Confectionery",
    phone: "+92 321 8899770",
    email: "procurement@gourmetfoods.com",
    address: "Industrial Area, Sheikhupura Road",
    customerType: "Corporate Client",
    dailyQuotaLitres: 60,
    ratePerLitre: 160,
    balance: 0,
    paymentTerms: "Bi-weekly Direct Deposit",
    status: "Active"
  },
  {
    id: "CUST-3",
    name: "Dr. Tariq & Family (Home Delivery)",
    phone: "+92 333 1122334",
    email: "tariq.h@yahoo.com",
    address: "House 52, Sector C, DHA Phase 5",
    customerType: "Retail Household",
    dailyQuotaLitres: 5,
    ratePerLitre: 170,
    balance: 3400,
    paymentTerms: "Monthly in Advance",
    status: "Active"
  }
];

export const initialSuppliers: Supplier[] = [
  {
    id: "SUP-1",
    name: "National Feed Mills Lahore",
    contactPerson: "Chaudhry Nadeem",
    phone: "+92 301 5566778",
    email: "sales@nationalfeedmills.com",
    category: "Feed & Concentrates",
    balance: 45000,
    status: "Active",
    rating: 4.8
  },
  {
    id: "SUP-2",
    name: "AgriSilage Punjab Ltd",
    contactPerson: "Malik Usman",
    phone: "+92 302 9988776",
    email: "orders@agrisilage.pk",
    category: "Forage & Silage",
    balance: 18500,
    status: "Active",
    rating: 4.9
  },
  {
    id: "SUP-3",
    name: "Green Vet Supplies Lahore",
    contactPerson: "Dr. Kamran Qureshi",
    phone: "+92 300 7766554",
    email: "info@greenvet.com.pk",
    category: "Veterinary Medicine & Vaccines",
    balance: 12400,
    status: "Active",
    rating: 4.7
  }
];

export const initialTransactions: FinancialTransaction[] = [
  {
    id: "TX-101",
    date: getLocalDateString(0),
    type: "Income",
    category: "Milk Sales",
    amount: 16275,
    referenceNumber: "INV-2024-101",
    description: "Daily wholesale bulk milk delivery to Al-Madina Pure Dairy",
    entityType: "Customer",
    entityId: "CUST-1",
    entityName: "Al-Madina Pure Dairy Shop",
    paymentMethod: "Bank Transfer",
    status: "Completed"
  },
  {
    id: "TX-102",
    date: getLocalDateString(-1),
    type: "Expense",
    category: "Feed & Forage",
    amount: 28500,
    referenceNumber: "BILL-NFM-442",
    description: "Procurement of 5 bags Wanda Concentrate Pellets (18% CP)",
    entityType: "Supplier",
    entityId: "SUP-1",
    entityName: "National Feed Mills Lahore",
    paymentMethod: "Cash",
    status: "Completed"
  },
  {
    id: "TX-103",
    date: getLocalDateString(-3),
    type: "Expense",
    category: "Veterinary & Medicine",
    amount: 3500,
    referenceNumber: "VET-SERV-091",
    description: "Clinical examination and ultrasound pregnancy check for Luna (COW-003)",
    entityType: "Other",
    entityName: "Dr. Asif Javed (Vet)",
    paymentMethod: "Bank Transfer",
    status: "Completed"
  },
  {
    id: "TX-104",
    date: getLocalDateString(-5),
    type: "Income",
    category: "Milk Sales",
    amount: 18400,
    referenceNumber: "INV-2024-098",
    description: "Weekly settlement for Gourmet Bakers delivery",
    entityType: "Customer",
    entityId: "CUST-2",
    entityName: "Gourmet Bakers & Confectionery",
    paymentMethod: "Cheque",
    status: "Completed"
  }
];

export const initialTasks: TaskItem[] = [
  {
    id: "TSK-1",
    title: "Mastitis Follow-Up Examination for Molly (COW-005)",
    description: "Perform California Mastitis Test (CMT) on all 4 quarters and assess teat canal swelling.",
    category: "Health",
    priority: "High",
    dueDate: getLocalDateString(1),
    assignedTo: "Dr. Asif Javed (Vet)",
    status: "Pending",
    animalId: "COW-005"
  },
  {
    id: "TSK-2",
    title: "TMR Ration Mixing & Silage Pit Inspection",
    description: "Mix morning high-producer TMR batch according to RAT-1 specification (46.8kg/cow).",
    category: "Feed",
    priority: "Medium",
    dueDate: getLocalDateString(0),
    assignedTo: "Feed Manager",
    status: "In Progress"
  },
  {
    id: "TSK-3",
    title: "Milking Parlor CIP Cleaning & Sanitization",
    description: "Run automated acid rinse cycle and inspect milk line vacuum pressure gauges.",
    category: "Milking",
    priority: "Medium",
    dueDate: getLocalDateString(0),
    assignedTo: "Rashid Mahmood",
    status: "Completed",
    completedAt: getLocalDateString(0)
  }
];

export const initialMultiFarms: MultiFarm[] = [
  {
    id: 1,
    companyId: 1,
    name: "Main Dairy Farm",
    code: "FARM-01",
    location: "Punjab, Pakistan",
    status: "ACTIVE",
    totalCattle: 0,
    sheds: [
      { id: "SHED-1", name: "Shed 1 - Free Stall Lactating Parlor", capacity: 50, currentCount: 0 },
      { id: "SHED-2", name: "Shed 2 - Dry & Maternity Barn", capacity: 30, currentCount: 0 },
      { id: "SHED-3", name: "Heifer Development Pen", capacity: 25, currentCount: 0 },
      { id: "SHED-4", name: "Calf Individual Hutch Village", capacity: 20, currentCount: 0 },
      { id: "SHED-5", name: "Sire / Quarantine Unit", capacity: 10, currentCount: 0 }
    ]
  },
  {
    id: 2,
    companyId: 2,
    name: "Green Dairy Farm",
    code: "FARM-02",
    location: "Punjab, Pakistan",
    status: "ACTIVE",
    totalCattle: 0,
    sheds: [
      { id: "SHED-201", name: "Shed A - Sahiwal Milkers", capacity: 40, currentCount: 0 },
      { id: "SHED-202", name: "Shed B - Calves & Heifers", capacity: 30, currentCount: 0 }
    ]
  }
];

export const initialUserRoles: UserRoleProfile[] = [
  {
    role: "System Administrator",
    name: "System Administrator",
    email: "admin@dairyfarm.local",
    phone: "+92 300 1234567",
    description: "Complete unrestricted administrative control, financial auditing, asset valuation, and farm configuration."
  }
];

export const PERMISSION_MODULES: PermissionModule[] = [
  "Animals",
  "Milk Management",
  "Breeding",
  "Health",
  "Vaccinations",
  "Treatments",
  "Feed",
  "Inventory",
  "Finance",
  "Finance Reports",
  "Tasks",
  "Reminders",
  "Farms",
  "Groups",
  "Sheds",
  "Companies / Suppliers",
  "Users",
  "Settings"
];

export const initialRoles: AppRole[] = [
  { id: 1, name: "Owner", code: "OWNER", description: "Complete unrestricted administrative control, financial auditing, asset valuation, and farm configuration.", isSystem: true },
  { id: 2, name: "Manager", code: "MANAGER", description: "Full day-to-day herd management, feed schedules, task dispatching, inventory replenishment, and customer delivery logs.", isSystem: true },
  { id: 3, name: "Veterinarian", code: "VETERINARIAN", description: "Dedicated access to health records, disease diagnoses, prescriptions, artificial inseminations, pregnancy checks, and milk withdrawal restrictions.", isSystem: true },
  { id: 4, name: "Feed Manager", code: "FEED_MANAGER", description: "Formulation of daily TMR rations, grain stock audits, nutrient tracking, and silage pit level management.", isSystem: true },
  { id: 5, name: "Worker", code: "WORKER", description: "Simplified fast 2-tap data entry interface for morning/evening milk liters, heat observations, and calving logs.", isSystem: true },
  { id: 6, name: "Accountant", code: "ACCOUNTANT", description: "Financial transactions, milk revenue reconciliations, customer accounts receivable, feed invoice approvals, and unit profit calculations.", isSystem: true }
];

export const initialUsers: AppUser[] = [
  { id: 1, companyId: 2, name: "System Administrator", email: "admin@dairyfarm.local", phone: "+92 300 1234567", roleId: 1, roleName: "System Administrator", status: "Active", createdAt: "2023-01-01" }
];

export const initialSystemFlags: SystemFlags = {
  auditLogging: true,
  authRequired: true,
  confirmDelete: true,
  recordUserActivity: true,
  enableDataExport: true,
  enableAuditHistory: true,
  autoSyncRestApi: true,
  milkWithdrawalSafety: true,
  pregnancyReminders: true,
  autoBackups: true,
  duplicateEarTagCheck: true
};

export function buildDefaultRolePermissions(): RolePermissionMatrix[] {
  return initialRoles.map(role => {
    const permissions: ModulePermission[] = PERMISSION_MODULES.map(mod => {
      return {
        module: mod,
        canView: true,
        canCreate: true,
        canEdit: true,
        canDelete: true,
        canExport: true
      };
    });

    return {
      roleId: role.id,
      roleName: role.name,
      permissions
    };
  });
}

export const initialRolePermissions: RolePermissionMatrix[] = buildDefaultRolePermissions();

export const initialAuditLogs: AuditLogItem[] = [];

export const initialSettings: FarmSettings = {
  farmName: "Main Dairy Farm",
  companyName: "Dairy Farm Management",
  currency: "PKR",
  currencySymbol: "Rs",
  timezone: "Asia/Karachi (PKT)",
  defaultMilkUnit: "Liter (L)",
  milkPricePerLitre: 150,
  managerName: "System Administrator",
  managerUserId: 1,
  phone: "+92 300 1234567",
  email: "admin@dairyfarm.local",
  notificationsEnabled: true,
  autoBackup: true,
  productionDropAlertThreshold: 15,
  prolongedOpenDaysThreshold: 90,
  heiferBreedingAgeMonths: 14,
  gestationPeriodDays: 280,
  pdCheckDays: 35,
  heatToAiHours: 12,
  flags: initialSystemFlags
};
