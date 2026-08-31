using System;
using System.Linq;
using DairyFarm.Api.Models;

namespace DairyFarm.Api.Infrastructure.Data
{
    public static class DbInitializer
    {
        public static void Initialize(DairyFarmDbContext context)
        {
            context.Database.EnsureCreated();

            if (!context.Farms.Any())
            {
                context.Farms.AddRange(
                    new Farm { Name = "Main Dairy Farm", Location = "Plot 42, Dairy Sector, Punjab", TotalCapacity = 100, ActiveCows = 32, ManagerName = "Muhammad Ali", ContactPhone = "+92 300 1234567", IsPrimary = true },
                    new Farm { Name = "North Pastures Facility", Location = "Green Belt Farm #2, Sahiwal", TotalCapacity = 80, ActiveCows = 20, ManagerName = "Tariq Mahmood", ContactPhone = "+92 301 9876543", IsPrimary = false },
                    new Farm { Name = "Sunrise Heifer Station", Location = "Okara Bypass Rd, Okara", TotalCapacity = 50, ActiveCows = 15, ManagerName = "Usman Khan", ContactPhone = "+92 302 5554321", IsPrimary = false }
                );
                context.SaveChanges();
            }

            if (!context.Roles.Any())
            {
                context.Roles.AddRange(
                    new Role { Name = "System Administrator", Code = "ADMIN", Description = "Full system control, permissions, and management access.", IsSystem = true },
                    new Role { Name = "Farm Manager", Code = "MANAGER", Description = "Day-to-day herd management, feed, tasks, inventory.", IsSystem = true },
                    new Role { Name = "Veterinarian", Code = "VETERINARIAN", Description = "Medical records, treatments, breeding, health exams.", IsSystem = true },
                    new Role { Name = "Accountant", Code = "ACCOUNTANT", Description = "Financial transactions, milk revenue, customer receivables.", IsSystem = true },
                    new Role { Name = "Worker", Code = "WORKER", Description = "Milking data entry, basic task completion.", IsSystem = true }
                );
                context.SaveChanges();
            }

            if (!context.Users.Any())
            {
                var adminRole = context.Roles.FirstOrDefault(r => r.Code == "ADMIN");
                var managerRole = context.Roles.FirstOrDefault(r => r.Code == "MANAGER");

                context.Users.AddRange(
                    new User
                    {
                        Name = "Admin User",
                        Email = "admin@dairyfarm.com",
                        PasswordHash = BCrypt.Net.BCrypt.HashPassword("Admin@123456"),
                        RoleId = adminRole?.Id ?? 1,
                        RoleName = "System Administrator",
                        Phone = "+92 300 1234567",
                        FarmId = 1,
                        IsActive = true
                    },
                    new User
                    {
                        Name = "Farm Manager",
                        Email = "manager@dairyfarm.com",
                        PasswordHash = BCrypt.Net.BCrypt.HashPassword("Manager@123456"),
                        RoleId = managerRole?.Id ?? 2,
                        RoleName = "Farm Manager",
                        Phone = "+92 300 7654321",
                        FarmId = 1,
                        IsActive = true
                    }
                );
                context.SaveChanges();
            }

            if (!context.Animals.Any())
            {
                context.Animals.AddRange(
                    new Animal { TagNumber = "COW-001", Name = "Bella", Breed = "Holstein Friesian", Category = "Cow", Status = "Lactating", Gender = "Female", DateOfBirth = "2021-03-15", WeightKg = 580m, GroupName = "High Yield", CurrentLactation = 2, FarmId = 1 },
                    new Animal { TagNumber = "COW-002", Name = "Daisy", Breed = "Jersey", Category = "Cow", Status = "Lactating", Gender = "Female", DateOfBirth = "2021-06-20", WeightKg = 460m, GroupName = "High Yield", CurrentLactation = 2, FarmId = 1 },
                    new Animal { TagNumber = "COW-003", Name = "Luna", Breed = "Sahiwal", Category = "Cow", Status = "Pregnant", Gender = "Female", DateOfBirth = "2020-11-10", WeightKg = 510m, GroupName = "Medium Yield", CurrentLactation = 3, FarmId = 1 },
                    new Animal { TagNumber = "COW-004", Name = "Rosie", Breed = "Holstein Friesian", Category = "Cow", Status = "Dry", Gender = "Female", DateOfBirth = "2019-08-04", WeightKg = 620m, GroupName = "Dry Cows", CurrentLactation = 4, FarmId = 1 },
                    new Animal { TagNumber = "COW-005", Name = "Molly", Breed = "Crossbred (HF x Sahiwal)", Category = "Cow", Status = "Sick", Gender = "Female", DateOfBirth = "2022-01-18", WeightKg = 490m, GroupName = "Quarantine / Hospital", CurrentLactation = 1, FarmId = 1 }
                );
                context.SaveChanges();
            }

            if (!context.Customers.Any())
            {
                context.Customers.AddRange(
                    new Customer { Name = "Al-Madina Pure Dairy Shop", Phone = "+92 300 4455667", Email = "almadina@dairy.pk", Address = "Main Commercial Market, Sector G-11, Islamabad", CustomerType = "Wholesale", DailyQuotaLitres = 250m, RatePerLitre = 155m, Balance = 45000m, PaymentTerms = "Weekly", Status = "Active", FarmId = 1 },
                    new Customer { Name = "Gourmet Bakers & Sweets", Phone = "+92 321 8899770", Email = "procurement@gourmet.pk", Address = "Industrial Area, Lahore", CustomerType = "Commercial", DailyQuotaLitres = 400m, RatePerLitre = 160m, Balance = 98000m, PaymentTerms = "Bi-weekly", Status = "Active", FarmId = 1 },
                    new Customer { Name = "Fresh Milk Home Deliveries", Phone = "+92 333 1122334", Email = "orders@freshmilk.pk", Address = "Gulberg III, Lahore", CustomerType = "Retail", DailyQuotaLitres = 120m, RatePerLitre = 175m, Balance = 12500m, PaymentTerms = "Monthly", Status = "Active", FarmId = 1 }
                );
                context.SaveChanges();
            }

            if (!context.FeedItems.Any())
            {
                context.FeedItems.AddRange(
                    new FeedItem { Name = "Corn Silage (High Moisture)", Category = "Silage", StockQuantity = 14500m, Unit = "kg", CostPerKg = 12.5m, DryMatterPercentage = 35.0m, ProteinPercentage = 8.5m, EnergyMcal = 2.45m, ReorderThreshold = 3000m, Supplier = "Green Acres Fodder Farms", FarmId = 1 },
                    new FeedItem { Name = "High-Protein Dairy Concentrate (18% CP)", Category = "Concentrate", StockQuantity = 4200m, Unit = "kg", CostPerKg = 68.0m, DryMatterPercentage = 89.0m, ProteinPercentage = 18.2m, EnergyMcal = 2.95m, ReorderThreshold = 1000m, Supplier = "National Feeds Ltd.", FarmId = 1 },
                    new FeedItem { Name = "Alfalfa Lucerne Hay", Category = "Roughage", StockQuantity = 3800m, Unit = "kg", CostPerKg = 24.0m, DryMatterPercentage = 88.0m, ProteinPercentage = 17.0m, EnergyMcal = 2.20m, ReorderThreshold = 800m, Supplier = "Punjab Forage Co.", FarmId = 1 }
                );
                context.SaveChanges();
            }

            if (!context.Medicines.Any())
            {
                context.Medicines.AddRange(
                    new MedicineItem { Name = "Oxytetracycline 20% LA (100ml)", Category = "Antibiotic", BatchNumber = "OXY-2024-88", ExpiryDate = "2027-05-30", StockQuantity = 18m, Unit = "vial", CostPerUnit = 850m, Supplier = "VetCare Pharmaceuticals", MinimumStockAlert = 5m, WithdrawalDays = 4, FarmId = 1 },
                    new MedicineItem { Name = "Flunixin Meglumine (NSAID)", Category = "Anti-inflammatory", BatchNumber = "FLU-2024-03", ExpiryDate = "2026-12-31", StockQuantity = 12m, Unit = "vial", CostPerUnit = 1150m, Supplier = "VetCare Pharmaceuticals", MinimumStockAlert = 4m, WithdrawalDays = 2, FarmId = 1 },
                    new MedicineItem { Name = "Intramammary Cloxacillin Infusion", Category = "Mastitis Treatment", BatchNumber = "CLX-9901", ExpiryDate = "2027-02-28", StockQuantity = 45m, Unit = "syringe", CostPerUnit = 320m, Supplier = "AgriVet Supplies", MinimumStockAlert = 10m, WithdrawalDays = 5, FarmId = 1 }
                );
                context.SaveChanges();
            }
        }
    }
}
