import fs from "fs";
import path from "path";
import { formatAnimalAge } from "../utils/ageUtils";

/**
 * EXACT MYSQL ENUMS AND COLUMN DEFINITIONS
 * Matching dairy_farm MySQL schema specification
 */

export type MySqlSexEnum = "MALE" | "FEMALE" | "UNKNOWN";

export type MySqlStatusEnum =
  | "CALF"
  | "HEIFER"
  | "LACTATING"
  | "DRY"
  | "PREGNANT"
  | "OPEN"
  | "BULL"
  | "SICK"
  | "QUARANTINE"
  | "SOLD"
  | "DEAD"
  | "OTHER";

export interface MySqlAnimalTable {
  animal_id: number; // bigint unsigned PRIMARY KEY AUTO_INCREMENT
  farm_id: number; // bigint unsigned NOT NULL
  animal_code: string; // varchar(50) NOT NULL
  name: string | null; // varchar(100) NULL
  breed_id: number | null; // bigint unsigned NULL
  sex: MySqlSexEnum; // enum('MALE','FEMALE','UNKNOWN') NOT NULL DEFAULT 'UNKNOWN'
  dob: string | null; // date NULL (YYYY-MM-DD)
  status: MySqlStatusEnum; // enum(...) NOT NULL DEFAULT 'CALF'
  group_id: number | null; // bigint unsigned NULL
  dam_id: number | null; // bigint unsigned NULL
  sire_id: number | null; // bigint unsigned NULL
  purchase_date: string | null; // date NULL (YYYY-MM-DD)
  purchase_price: number | null; // decimal(14,2) NULL
  photo: string | null; // varchar(500) NULL
  notes: string | null; // text NULL
  created_at: string; // timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP
  updated_at: string; // timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
  created_by: number | null; // bigint unsigned NULL
  updated_by: number | null; // bigint unsigned NULL

  // Additional production & metadata fields preserved for rich dairy farm management
  ear_tag?: string;
  rfid?: string;
  color_markings?: string;
  source?: string;
  lactation?: number | null;
  dim?: number | null;
  milk?: number | null;
  weight_kg?: number;
  height_cm?: number;
  location?: string;
  previous_farm?: string;
  transport_cost?: number;
  landed_cost?: number;
}

export interface MySqlFarmTable {
  farm_id: number;
  company_id: number;
  name: string;
  code: string;
  location: string;
  status: "ACTIVE" | "INACTIVE";
  total_cattle: number;
}

export interface MySqlUserTable {
  user_id: number;
  company_id: number;
  name: string;
  email: string;
  status: "ACTIVE" | "INACTIVE";
  role_id: number;
}

export interface MySqlBreedTable {
  breed_id: number;
  name: string;
  code: string;
  species: "Cattle" | "Buffalo";
}

export interface MySqlGroupTable {
  group_id: number;
  farm_id: number;
  name: string;
  code: string;
}

export const EXISTING_FARMS: MySqlFarmTable[] = [
  {
    farm_id: 1,
    company_id: 2,
    name: "Main Dairy Farm",
    code: "FARM-01",
    location: "Punjab, Pakistan",
    status: "ACTIVE",
    total_cattle: 0,
  },
  {
    farm_id: 2,
    company_id: 2,
    name: "Green Dairy Farm",
    code: "FARM-02",
    location: "Punjab, Pakistan",
    status: "ACTIVE",
    total_cattle: 0,
  },
];

export const EXISTING_ADMIN_USER: MySqlUserTable = {
  user_id: 1,
  company_id: 2,
  name: "System Administrator",
  email: "admin@dairyfarm.local",
  status: "ACTIVE",
  role_id: 1,
};

export const EXISTING_BREEDS: MySqlBreedTable[] = [
  { breed_id: 1, name: "HF (Holstein Friesian)", code: "HF", species: "Cattle" },
  { breed_id: 2, name: "Jersey", code: "JER", species: "Cattle" },
  { breed_id: 3, name: "Sahiwal", code: "SAH", species: "Cattle" },
  { breed_id: 4, name: "Crossbred (HF x Sahiwal)", code: "XB", species: "Cattle" },
  { breed_id: 5, name: "Cholistani", code: "CHOL", species: "Cattle" },
  { breed_id: 6, name: "Red Sindhi", code: "RS", species: "Cattle" },
  { breed_id: 7, name: "Nili-Ravi", code: "NR", species: "Buffalo" },
  { breed_id: 8, name: "Kundi", code: "KUN", species: "Buffalo" },
  { breed_id: 9, name: "Murrah", code: "MUR", species: "Buffalo" },
];

export const EXISTING_GROUPS: MySqlGroupTable[] = [
  { group_id: 1, farm_id: 1, name: "High Milking Group", code: "GRP-HIGH" },
  { group_id: 2, farm_id: 1, name: "Low Milking Group", code: "GRP-LOW" },
  { group_id: 3, farm_id: 1, name: "Dry & Pregnant", code: "GRP-DRY" },
  { group_id: 4, farm_id: 1, name: "Heifers", code: "GRP-HEIFER" },
  { group_id: 5, farm_id: 1, name: "Calves", code: "GRP-CALF" },
  { group_id: 6, farm_id: 1, name: "Sick / Quarantine", code: "GRP-QUAR" },
];

/**
 * PERSISTENT DATABASE ENGINE
 * Directly manages durable persistence matching the MySQL schema.
 * Prevents data loss across page reloads, server reboots, and frontend restarts.
 */
class MySqlDairyFarmDbContext {
  private dbFilePath: string;
  private animals: MySqlAnimalTable[] = [];
  private nextAnimalId: number = 1;
  private isLoaded: boolean = false;

  constructor() {
    const dataDir = path.join(process.cwd(), "data");
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }
    this.dbFilePath = path.join(dataDir, "dairy_farm_mysql.json");
    this.loadFromDisk();
  }

  private loadFromDisk(): void {
    try {
      if (fs.existsSync(this.dbFilePath)) {
        const raw = fs.readFileSync(this.dbFilePath, "utf8");
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed.animals)) {
          this.animals = parsed.animals;
          const maxId = this.animals.reduce((max, a) => Math.max(max, a.animal_id || 0), 0);
          this.nextAnimalId = maxId + 1;
          this.isLoaded = true;
          return;
        }
      }
    } catch (err) {
      console.error("Error reading database from disk, maintaining empty state:", err);
    }
    // If no existing records, seed default cattle
    if (this.animals.length === 0) {
      this.animals = [
        {
          animal_id: 1,
          farm_id: 1,
          animal_code: "COW-001",
          name: "Bella",
          breed_id: 1,
          sex: "FEMALE",
          dob: "2021-03-15",
          status: "LACTATING",
          group_id: 1,
          dam_id: null,
          sire_id: null,
          purchase_date: null,
          purchase_price: null,
          photo: null,
          notes: "Top herd producer, calm temperament, high milking speed.",
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          created_by: 1,
          updated_by: 1,
          ear_tag: "COW-001",
          rfid: "982000412384910",
          color_markings: "Black and white patched",
          source: "Homebred",
          lactation: 2,
          dim: 115,
          milk: 31.5,
          weight_kg: 580,
          height_cm: 145,
          location: "Shed 1 - Free Stall Lactating Parlor"
        },
        {
          animal_id: 2,
          farm_id: 1,
          animal_code: "COW-002",
          name: "Daisy",
          breed_id: 2,
          sex: "FEMALE",
          dob: "2021-06-20",
          status: "LACTATING",
          group_id: 1,
          dam_id: null,
          sire_id: null,
          purchase_date: "2023-01-10",
          purchase_price: 280000,
          photo: null,
          notes: "High fat content (4.8%), excellent feed conversion efficiency.",
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          created_by: 1,
          updated_by: 1,
          ear_tag: "COW-002",
          rfid: "982000412384911",
          color_markings: "Fawn / Light brown",
          source: "Purchased",
          lactation: 2,
          dim: 85,
          milk: 26.0,
          weight_kg: 460,
          height_cm: 132,
          location: "Shed 1 - Free Stall Lactating Parlor"
        },
        {
          animal_id: 3,
          farm_id: 1,
          animal_code: "COW-003",
          name: "Luna",
          breed_id: 3,
          sex: "FEMALE",
          dob: "2020-11-10",
          status: "PREGNANT",
          group_id: 2,
          dam_id: null,
          sire_id: null,
          purchase_date: null,
          purchase_price: null,
          photo: null,
          notes: "Confirmed pregnant 45 days post AI. Heat-tolerant native breed.",
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          created_by: 1,
          updated_by: 1,
          ear_tag: "COW-003",
          rfid: "982000412384912",
          color_markings: "Reddish Dun",
          source: "Homebred",
          lactation: 3,
          dim: 210,
          milk: 18.5,
          weight_kg: 510,
          height_cm: 138,
          location: "Shed 2 - Dry & Maternity Barn"
        },
        {
          animal_id: 4,
          farm_id: 1,
          animal_code: "COW-004",
          name: "Rosie",
          breed_id: 1,
          sex: "FEMALE",
          dob: "2019-08-04",
          status: "DRY",
          group_id: 3,
          dam_id: null,
          sire_id: null,
          purchase_date: null,
          purchase_price: null,
          photo: null,
          notes: "Dry period started. Due to calve in approximately 40 days.",
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          created_by: 1,
          updated_by: 1,
          ear_tag: "COW-004",
          rfid: "982000412384913",
          color_markings: "Predominantly white with black spots",
          source: "Homebred",
          lactation: 4,
          dim: 0,
          milk: 0,
          weight_kg: 620,
          height_cm: 148,
          location: "Shed 2 - Dry & Maternity Barn"
        },
        {
          animal_id: 5,
          farm_id: 1,
          animal_code: "COW-005",
          name: "Molly",
          breed_id: 4,
          sex: "FEMALE",
          dob: "2022-01-18",
          status: "SICK",
          group_id: 4,
          dam_id: null,
          sire_id: null,
          purchase_date: null,
          purchase_price: null,
          photo: null,
          notes: "Under clinical mastitis treatment. Milk withheld from bulk tank.",
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          created_by: 1,
          updated_by: 1,
          ear_tag: "COW-005",
          rfid: "982000412384914",
          color_markings: "Black with brown patches",
          source: "Homebred",
          lactation: 1,
          dim: 42,
          milk: 14.0,
          weight_kg: 490,
          height_cm: 140,
          location: "Shed 5 - Sire / Quarantine Unit"
        }
      ];
      this.nextAnimalId = 6;
    }
    this.isLoaded = true;
    this.saveToDisk();
  }

  private saveToDisk(): void {
    try {
      const data = {
        meta: {
          database: "dairy_farm",
          table: "animals",
          last_saved: new Date().toISOString(),
          total_records: this.animals.length,
        },
        farms: EXISTING_FARMS,
        admin: EXISTING_ADMIN_USER,
        breeds: EXISTING_BREEDS,
        groups: EXISTING_GROUPS,
        animals: this.animals,
      };
      // Atomic write via temp file
      const tempPath = `${this.dbFilePath}.tmp`;
      fs.writeFileSync(tempPath, JSON.stringify(data, null, 2), "utf8");
      fs.renameSync(tempPath, this.dbFilePath);
    } catch (err) {
      console.error("Failed to write database to disk:", err);
    }
  }

  // --- SQL QUERY METHODS ---

  /**
   * Equivalent to: SELECT COUNT(*) AS total_animals FROM animals [WHERE farm_id = @farmId];
   */
  public countAnimals(farmId?: number): number {
    if (farmId) {
      return this.animals.filter((a) => a.farm_id === Number(farmId)).length;
    }
    return this.animals.length;
  }

  /**
   * Equivalent to: SELECT * FROM animals ORDER BY animal_id DESC;
   */
  public selectAllAnimals(farmId?: number): MySqlAnimalTable[] {
    let list = [...this.animals];
    if (farmId) {
      list = list.filter((a) => a.farm_id === Number(farmId));
    }
    return list;
  }

  /**
   * Equivalent to: SELECT * FROM animals WHERE animal_id = @id OR animal_code = @code;
   */
  public selectAnimalByIdOrCode(idOrCode: string | number): MySqlAnimalTable | null {
    const s = String(idOrCode).trim().toLowerCase();
    const num = Number(idOrCode);
    const found = this.animals.find(
      (a) =>
        (!isNaN(num) && a.animal_id === num) ||
        a.animal_code.toLowerCase() === s ||
        (a.ear_tag && a.ear_tag.toLowerCase() === s)
    );
    return found || null;
  }

  /**
   * Translates incoming status string to MySQL ENUM
   */
  public toMySqlStatus(statusStr?: string): MySqlStatusEnum {
    if (!statusStr) return "CALF";
    const s = statusStr.toUpperCase().trim();
    const valid: MySqlStatusEnum[] = [
      "CALF",
      "HEIFER",
      "LACTATING",
      "DRY",
      "PREGNANT",
      "OPEN",
      "BULL",
      "SICK",
      "QUARANTINE",
      "SOLD",
      "DEAD",
      "OTHER",
    ];
    if (valid.includes(s as MySqlStatusEnum)) return s as MySqlStatusEnum;
    if (s.includes("LACTAT")) return "LACTATING";
    if (s.includes("HEIF")) return "HEIFER";
    if (s.includes("CALF")) return "CALF";
    if (s.includes("DRY")) return "DRY";
    if (s.includes("PREG")) return "PREGNANT";
    if (s.includes("BULL") || s.includes("SIRE")) return "BULL";
    if (s.includes("SICK")) return "SICK";
    if (s.includes("QUAR")) return "QUARANTINE";
    if (s.includes("SOLD")) return "SOLD";
    if (s.includes("DEAD")) return "DEAD";
    return "OTHER";
  }

  /**
   * Translates incoming sex string to MySQL ENUM
   */
  public toMySqlSex(sexStr?: string): MySqlSexEnum {
    if (!sexStr) return "FEMALE";
    const s = sexStr.toUpperCase().trim();
    if (s === "MALE" || s === "M" || s.includes("BULL")) return "MALE";
    if (s === "FEMALE" || s === "F" || s.includes("COW") || s.includes("HEIFER")) return "FEMALE";
    return "UNKNOWN";
  }

  /**
   * Resolves breed string/name/id to valid breed_id
   */
  public resolveBreedId(breedInput?: string | number): { breed_id: number | null; breed_name: string } {
    if (typeof breedInput === "number" && EXISTING_BREEDS.some((b) => b.breed_id === breedInput)) {
      const b = EXISTING_BREEDS.find((x) => x.breed_id === breedInput)!;
      return { breed_id: b.breed_id, breed_name: b.name };
    }
    if (typeof breedInput === "string") {
      const str = breedInput.trim().toLowerCase();
      const match = EXISTING_BREEDS.find(
        (b) =>
          b.name.toLowerCase().includes(str) ||
          b.code.toLowerCase() === str ||
          str.includes(b.code.toLowerCase()) ||
          str.includes(b.name.toLowerCase())
      );
      if (match) return { breed_id: match.breed_id, breed_name: match.name };
    }
    return { breed_id: 1, breed_name: "HF (Holstein Friesian)" };
  }

  /**
   * Resolves group string/name/id to valid group_id
   */
  public resolveGroupId(groupInput?: string | number, farmId = 1): { group_id: number | null; group_name: string } {
    if (typeof groupInput === "number" && EXISTING_GROUPS.some((g) => g.group_id === groupInput)) {
      const g = EXISTING_GROUPS.find((x) => x.group_id === groupInput)!;
      return { group_id: g.group_id, group_name: g.name };
    }
    if (typeof groupInput === "string") {
      const str = groupInput.trim().toLowerCase();
      const match = EXISTING_GROUPS.find(
        (g) => g.name.toLowerCase().includes(str) || g.code.toLowerCase() === str
      );
      if (match) return { group_id: match.group_id, group_name: match.name };
    }
    return { group_id: 1, group_name: "High Milking Group" };
  }

  /**
   * Equivalent to EF Core:
   * dbContext.Animals.Add(animal);
   * await dbContext.SaveChangesAsync();
   */
  public async insertAnimal(dto: any, contextFarmId = 1, contextUserId = 1): Promise<MySqlAnimalTable> {
    // 1. Validate farm_id (Must be existing farm 1 or 2)
    const targetFarmId = Number(dto.farm_id || dto.farmId || contextFarmId || 1);
    const farmExists = EXISTING_FARMS.find((f) => f.farm_id === targetFarmId);
    if (!farmExists) {
      throw new Error(`Foreign Key Violation: farm_id ${targetFarmId} does not exist in farms table.`);
    }

    // 2. Animal Code (NOT NULL)
    let code = (dto.animal_code || dto.id || dto.animalCode || "").trim();
    if (!code) {
      code = `TEST-00${this.animals.length + 1}`;
    }

    // 3. Unique animal code / ID check
    const duplicate = this.animals.find(
      (a) => a.animal_code.toLowerCase() === code.toLowerCase() && a.farm_id === targetFarmId
    );
    if (duplicate && !dto.allowUpdate) {
      throw new Error(`Duplicate Entry: animal_code '${code}' already exists for farm_id ${targetFarmId}.`);
    }

    // 4. Resolve FKs
    const { breed_id, breed_name } = this.resolveBreedId(dto.breed_id || dto.breedId || dto.breed);
    const { group_id, group_name } = this.resolveGroupId(dto.group_id || dto.groupId || dto.group, targetFarmId);

    // Resolve Dam/Sire IDs if present in DB
    let dam_id: number | null = null;
    let sire_id: number | null = null;
    if (dto.dam_id || dto.damId) {
      const damFound = this.selectAnimalByIdOrCode(dto.dam_id || dto.damId);
      if (damFound) dam_id = damFound.animal_id;
    }
    if (dto.sire_id || dto.sireId) {
      const sireFound = this.selectAnimalByIdOrCode(dto.sire_id || dto.sireId);
      if (sireFound) sire_id = sireFound.animal_id;
    }

    const now = new Date().toISOString().replace("T", " ").substring(0, 19);
    const newAnimalId = this.nextAnimalId++;

    const newRecord: MySqlAnimalTable = {
      animal_id: newAnimalId,
      farm_id: targetFarmId,
      animal_code: code,
      name: dto.name || code,
      breed_id: breed_id,
      sex: this.toMySqlSex(dto.sex),
      dob: dto.dob || new Date().toISOString().split("T")[0],
      status: this.toMySqlStatus(dto.status),
      group_id: group_id,
      dam_id: dam_id,
      sire_id: sire_id,
      purchase_date: dto.purchase_date || dto.purchaseDate || null,
      purchase_price: dto.purchase_price !== undefined ? Number(dto.purchase_price) : (dto.purchasePrice !== undefined ? Number(dto.purchasePrice) : null),
      photo: dto.photo || null,
      notes: dto.notes || dto.remarks || null,
      created_at: now,
      updated_at: now,
      created_by: contextUserId || EXISTING_ADMIN_USER.user_id,
      updated_by: contextUserId || EXISTING_ADMIN_USER.user_id,

      // Additional UI metadata
      ear_tag: dto.ear_tag || dto.earTag || `ET-${1000 + newAnimalId}`,
      rfid: dto.rfid || `RF-${Date.now().toString().slice(-8)}`,
      color_markings: dto.color_markings || dto.colorMarkings || "Standard",
      source: dto.source || "Homebred",
      lactation: dto.lactation !== undefined && dto.lactation !== null ? Number(dto.lactation) : null,
      dim: dto.dim !== undefined && dto.dim !== null ? Number(dto.dim) : null,
      milk: dto.milk !== undefined && dto.milk !== null ? Number(dto.milk) : null,
      weight_kg: dto.weight_kg ? Number(dto.weight_kg) : (dto.weightKg ? Number(dto.weightKg) : 550),
      height_cm: dto.height_cm ? Number(dto.height_cm) : (dto.heightCm ? Number(dto.heightCm) : 142),
      location: dto.location || "Shed 1",
      previous_farm: dto.previous_farm || dto.previousFarm || "",
    };

    // If existing duplicate with allowUpdate, update it
    if (duplicate) {
      const idx = this.animals.findIndex((a) => a.animal_id === duplicate.animal_id);
      newRecord.animal_id = duplicate.animal_id;
      newRecord.created_at = duplicate.created_at;
      newRecord.created_by = duplicate.created_by;
      this.animals[idx] = newRecord;
    } else {
      this.animals.unshift(newRecord);
    }

    // Explicit SaveChangesAsync flush to disk
    this.saveToDisk();
    return newRecord;
  }

  /**
   * Update animal record in MySQL table
   */
  public async updateAnimal(idOrCode: string | number, dto: any, contextUserId = 1): Promise<MySqlAnimalTable> {
    const existing = this.selectAnimalByIdOrCode(idOrCode);
    if (!existing) {
      throw new Error(`Animal '${idOrCode}' not found in database.`);
    }

    const idx = this.animals.findIndex((a) => a.animal_id === existing.animal_id);
    const now = new Date().toISOString().replace("T", " ").substring(0, 19);

    const { breed_id } = dto.breed || dto.breed_id ? this.resolveBreedId(dto.breed || dto.breed_id) : { breed_id: existing.breed_id };
    const { group_id } = dto.group || dto.group_id ? this.resolveGroupId(dto.group || dto.group_id, existing.farm_id) : { group_id: existing.group_id };

    const updated: MySqlAnimalTable = {
      ...existing,
      name: dto.name !== undefined ? dto.name : existing.name,
      animal_code: dto.animal_code || dto.id || existing.animal_code,
      breed_id: breed_id !== undefined ? breed_id : existing.breed_id,
      sex: dto.sex ? this.toMySqlSex(dto.sex) : existing.sex,
      status: dto.status ? this.toMySqlStatus(dto.status) : existing.status,
      dob: dto.dob !== undefined ? dto.dob : existing.dob,
      group_id: group_id !== undefined ? group_id : existing.group_id,
      purchase_price: dto.purchase_price !== undefined ? Number(dto.purchase_price) : (dto.purchasePrice !== undefined ? Number(dto.purchasePrice) : existing.purchase_price),
      photo: dto.photo !== undefined ? (dto.photo || null) : existing.photo,
      notes: dto.notes !== undefined ? dto.notes : (dto.remarks !== undefined ? dto.remarks : existing.notes),
      updated_at: now,
      updated_by: contextUserId || EXISTING_ADMIN_USER.user_id,

      ear_tag: dto.ear_tag || dto.earTag || existing.ear_tag,
      rfid: dto.rfid || existing.rfid,
      color_markings: dto.color_markings || dto.colorMarkings || existing.color_markings,
      source: dto.source || existing.source,
      lactation: dto.lactation !== undefined ? (dto.lactation !== null ? Number(dto.lactation) : null) : existing.lactation,
      dim: dto.dim !== undefined ? (dto.dim !== null ? Number(dto.dim) : null) : existing.dim,
      milk: dto.milk !== undefined ? (dto.milk !== null ? Number(dto.milk) : null) : existing.milk,
      weight_kg: dto.weight_kg ? Number(dto.weight_kg) : (dto.weightKg ? Number(dto.weightKg) : existing.weight_kg),
      height_cm: dto.height_cm ? Number(dto.height_cm) : (dto.heightCm ? Number(dto.heightCm) : existing.height_cm),
      location: dto.location || existing.location,
    };

    this.animals[idx] = updated;
    this.saveToDisk();
    return updated;
  }

  /**
   * Delete animal from MySQL table
   */
  public async deleteAnimal(idOrCode: string | number): Promise<boolean> {
    const existing = this.selectAnimalByIdOrCode(idOrCode);
    if (!existing) return false;

    this.animals = this.animals.filter((a) => a.animal_id !== existing.animal_id);
    this.saveToDisk();
    return true;
  }
}

export const dbContext = new MySqlDairyFarmDbContext();

/**
 * Format MySQL Animal Record to Frontend Animal Interface
 */
export function formatAnimalToFrontend(record: MySqlAnimalTable): any {
  const breedObj = EXISTING_BREEDS.find((b) => b.breed_id === record.breed_id);
  const breedName = breedObj ? breedObj.name : "HF (Holstein Friesian)";

  const groupObj = EXISTING_GROUPS.find((g) => g.group_id === record.group_id);
  const groupName = groupObj ? groupObj.name : "High Milking Group";

  // Map ENUM to PascalCase UI string
  const statusMap: Record<MySqlStatusEnum, string> = {
    CALF: "Calf",
    HEIFER: "Heifer",
    LACTATING: "Lactating",
    DRY: "Dry",
    PREGNANT: "Pregnant",
    OPEN: "Open",
    BULL: "Bull",
    SICK: "Sick",
    QUARANTINE: "Quarantine",
    SOLD: "Sold",
    DEAD: "Dead",
    OTHER: "Other",
  };

  const sexMap: Record<MySqlSexEnum, "Female" | "Male"> = {
    FEMALE: "Female",
    MALE: "Male",
    UNKNOWN: "Female",
  };

  return {
    id: record.animal_code,
    dbId: record.animal_id,
    animal_id: record.animal_id,
    farm_id: record.farm_id,
    farmId: record.farm_id,
    animal_code: record.animal_code,
    name: record.name || record.animal_code,
    breed: breedName,
    breed_id: record.breed_id,
    sex: sexMap[record.sex] || "Female",
    status: statusMap[record.status] || "Lactating",
    dob: record.dob || "",
    age: formatAnimalAge(record.dob),
    earTag: record.ear_tag || record.animal_code,
    ear_tag: record.ear_tag || record.animal_code,
    rfid: record.rfid || "",
    colorMarkings: record.color_markings || "Black & White",
    source: record.source || "Homebred",
    purchaseDate: record.purchase_date || "",
    purchasePrice: record.purchase_price || undefined,
    purchase_price: record.purchase_price || undefined,
    group: groupName,
    group_id: record.group_id,
    location: record.location || "Shed 1",
    dam: record.dam_id ? `Animal-${record.dam_id}` : "—",
    dam_id: record.dam_id,
    sire: record.sire_id ? `Animal-${record.sire_id}` : "—",
    sire_id: record.sire_id,
    lactation: record.lactation,
    dim: record.dim,
    milk: record.milk,
    weightKg: record.weight_kg || 550,
    heightCm: record.height_cm || 142,
    remarks: record.notes || "",
    notes: record.notes || "",
    photo: record.photo || undefined,
    created_at: record.created_at,
    updated_at: record.updated_at,
    created_by: record.created_by,
    updated_by: record.updated_by,
  };
}

function calculateAgeFromDob(dobStr: string): number {
  try {
    const dob = new Date(dobStr);
    const now = new Date();
    const diffYears = (now.getTime() - dob.getTime()) / (1000 * 60 * 60 * 24 * 365.25);
    return Math.max(0, parseFloat(diffYears.toFixed(1)));
  } catch {
    return 2;
  }
}
