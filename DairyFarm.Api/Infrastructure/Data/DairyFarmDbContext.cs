using Microsoft.EntityFrameworkCore;
using DairyFarm.Api.Models;

namespace DairyFarm.Api.Infrastructure.Data
{
    public class DairyFarmDbContext : DbContext
    {
        public DairyFarmDbContext(DbContextOptions<DairyFarmDbContext> options) : base(options)
        {
        }

        public DbSet<Farm> Farms => Set<Farm>();
        public DbSet<Role> Roles => Set<Role>();
        public DbSet<User> Users => Set<User>();
        public DbSet<Animal> Animals => Set<Animal>();
        public DbSet<MilkRecord> MilkRecords => Set<MilkRecord>();
        public DbSet<MilkAlert> MilkAlerts => Set<MilkAlert>();
        public DbSet<BreedingEvent> BreedingEvents => Set<BreedingEvent>();
        public DbSet<CalvingRecord> CalvingRecords => Set<CalvingRecord>();
        public DbSet<CalfGrowthRecord> CalfGrowthRecords => Set<CalfGrowthRecord>();
        public DbSet<Disease> Diseases => Set<Disease>();
        public DbSet<MedicineItem> Medicines => Set<MedicineItem>();
        public DbSet<HealthRecord> HealthRecords => Set<HealthRecord>();
        public DbSet<VaccinationSchedule> VaccinationSchedules => Set<VaccinationSchedule>();
        public DbSet<FeedItem> FeedItems => Set<FeedItem>();
        public DbSet<RationPlan> RationPlans => Set<RationPlan>();
        public DbSet<FeedConsumption> FeedConsumptions => Set<FeedConsumption>();
        public DbSet<Customer> Customers => Set<Customer>();
        public DbSet<Supplier> Suppliers => Set<Supplier>();
        public DbSet<FinancialTransaction> FinancialTransactions => Set<FinancialTransaction>();
        public DbSet<TaskItem> Tasks => Set<TaskItem>();
        public DbSet<FarmSetting> FarmSettings => Set<FarmSetting>();
        public DbSet<AuditLog> AuditLogs => Set<AuditLog>();

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            base.OnModelCreating(modelBuilder);

            modelBuilder.Entity<Animal>(entity =>
            {
                entity.HasIndex(e => e.TagNumber).IsUnique();
                entity.HasIndex(e => e.Status);
                entity.HasIndex(e => e.FarmId);
                entity.Property(e => e.WeightKg).HasPrecision(10, 2);
            });

            modelBuilder.Entity<MilkRecord>(entity =>
            {
                entity.HasIndex(e => new { e.AnimalId, e.Date });
                entity.HasIndex(e => e.Date);
                entity.Property(e => e.MorningLitres).HasPrecision(10, 2);
                entity.Property(e => e.EveningLitres).HasPrecision(10, 2);
                entity.Property(e => e.TotalLitres).HasPrecision(10, 2);
                entity.Property(e => e.FatPercentage).HasPrecision(5, 2);
                entity.Property(e => e.ProteinPercentage).HasPrecision(5, 2);
                entity.Property(e => e.SnfPercentage).HasPrecision(5, 2);
            });

            modelBuilder.Entity<FinancialTransaction>(entity =>
            {
                entity.Property(e => e.Amount).HasPrecision(14, 2);
                entity.HasIndex(e => e.Date);
                entity.HasIndex(e => e.Type);
            });

            modelBuilder.Entity<Customer>(entity =>
            {
                entity.Property(e => e.DailyQuotaLitres).HasPrecision(10, 2);
                entity.Property(e => e.RatePerLitre).HasPrecision(10, 2);
                entity.Property(e => e.Balance).HasPrecision(12, 2);
            });

            modelBuilder.Entity<Supplier>(entity =>
            {
                entity.Property(e => e.Balance).HasPrecision(12, 2);
                entity.Property(e => e.Rating).HasPrecision(3, 1);
            });

            modelBuilder.Entity<FeedItem>(entity =>
            {
                entity.Property(e => e.StockQuantity).HasPrecision(12, 2);
                entity.Property(e => e.CostPerKg).HasPrecision(10, 2);
                entity.Property(e => e.DryMatterPercentage).HasPrecision(5, 2);
                entity.Property(e => e.ProteinPercentage).HasPrecision(5, 2);
                entity.Property(e => e.EnergyMcal).HasPrecision(8, 2);
                entity.Property(e => e.ReorderThreshold).HasPrecision(10, 2);
            });

            modelBuilder.Entity<MedicineItem>(entity =>
            {
                entity.Property(e => e.StockQuantity).HasPrecision(10, 2);
                entity.Property(e => e.CostPerUnit).HasPrecision(10, 2);
                entity.Property(e => e.MinimumStockAlert).HasPrecision(10, 2);
            });

            modelBuilder.Entity<HealthRecord>(entity =>
            {
                entity.Property(e => e.Cost).HasPrecision(10, 2);
            });

            modelBuilder.Entity<BreedingEvent>(entity =>
            {
                entity.Property(e => e.Cost).HasPrecision(10, 2);
            });

            modelBuilder.Entity<CalvingRecord>(entity =>
            {
                entity.Property(e => e.CalfWeightKg).HasPrecision(10, 2);
            });

            modelBuilder.Entity<CalfGrowthRecord>(entity =>
            {
                entity.Property(e => e.WeightKg).HasPrecision(10, 2);
                entity.Property(e => e.HeightCm).HasPrecision(10, 2);
                entity.Property(e => e.HeartGirthCm).HasPrecision(10, 2);
            });

            modelBuilder.Entity<FeedConsumption>(entity =>
            {
                entity.Property(e => e.TotalKg).HasPrecision(10, 2);
                entity.Property(e => e.TotalCost).HasPrecision(12, 2);
                entity.Property(e => e.CostPerCow).HasPrecision(10, 2);
            });

            modelBuilder.Entity<RationPlan>(entity =>
            {
                entity.Property(e => e.DryMatterIntakeKg).HasPrecision(10, 2);
                entity.Property(e => e.CostPerCowPerDay).HasPrecision(10, 2);
            });
        }
    }
}
