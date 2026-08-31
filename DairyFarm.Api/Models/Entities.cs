using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace DairyFarm.Api.Models
{
    [Table("farms")]
    public class Farm
    {
        [Key]
        public int Id { get; set; }
        [Required]
        [MaxLength(150)]
        public string Name { get; set; } = string.Empty;
        [MaxLength(250)]
        public string Location { get; set; } = string.Empty;
        public int TotalCapacity { get; set; }
        public int ActiveCows { get; set; }
        [MaxLength(100)]
        public string ManagerName { get; set; } = string.Empty;
        [MaxLength(50)]
        public string ContactPhone { get; set; } = string.Empty;
        public bool IsPrimary { get; set; } = true;
    }

    [Table("roles")]
    public class Role
    {
        [Key]
        public int Id { get; set; }
        [Required]
        [MaxLength(100)]
        public string Name { get; set; } = string.Empty;
        [Required]
        [MaxLength(50)]
        public string Code { get; set; } = string.Empty;
        [MaxLength(255)]
        public string Description { get; set; } = string.Empty;
        public bool IsSystem { get; set; } = false;
        public string? PermissionsJson { get; set; }
    }

    [Table("users")]
    public class User
    {
        [Key]
        public int Id { get; set; }
        [Required]
        [MaxLength(100)]
        public string Name { get; set; } = string.Empty;
        [Required]
        [MaxLength(150)]
        public string Email { get; set; } = string.Empty;
        [Required]
        public string PasswordHash { get; set; } = string.Empty;
        public int RoleId { get; set; }
        [MaxLength(100)]
        public string RoleName { get; set; } = "Worker";
        [MaxLength(50)]
        public string Phone { get; set; } = string.Empty;
        public int FarmId { get; set; } = 1;
        public bool IsActive { get; set; } = true;
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    }

    [Table("animals")]
    public class Animal
    {
        [Key]
        public int Id { get; set; }
        [Required]
        [MaxLength(50)]
        public string TagNumber { get; set; } = string.Empty;
        [MaxLength(100)]
        public string Name { get; set; } = string.Empty;
        [MaxLength(100)]
        public string Breed { get; set; } = "Holstein Friesian";
        [MaxLength(50)]
        public string Category { get; set; } = "Cow";
        [MaxLength(50)]
        public string Status { get; set; } = "Lactating";
        [MaxLength(20)]
        public string Gender { get; set; } = "Female";
        public string DateOfBirth { get; set; } = string.Empty;
        public decimal WeightKg { get; set; }
        [MaxLength(50)]
        public string? SireTag { get; set; }
        [MaxLength(50)]
        public string? DamTag { get; set; }
        public int FarmId { get; set; } = 1;
        [MaxLength(100)]
        public string GroupName { get; set; } = "High Yield";
        public int CurrentLactation { get; set; } = 1;
        public string? PhotoUrl { get; set; }
        public string? Notes { get; set; }
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    }

    [Table("milk_records")]
    public class MilkRecord
    {
        [Key]
        public int Id { get; set; }
        public int AnimalId { get; set; }
        [MaxLength(50)]
        public string AnimalTag { get; set; } = string.Empty;
        [MaxLength(20)]
        public string Date { get; set; } = string.Empty;
        public decimal MorningLitres { get; set; }
        public decimal EveningLitres { get; set; }
        public decimal TotalLitres { get; set; }
        public decimal FatPercentage { get; set; } = 3.8m;
        public decimal ProteinPercentage { get; set; } = 3.2m;
        public decimal SnfPercentage { get; set; } = 8.5m;
        [MaxLength(10)]
        public string QualityGrade { get; set; } = "Grade A";
        [MaxLength(50)]
        public string Shift { get; set; } = "Both";
        [MaxLength(100)]
        public string MilkerName { get; set; } = string.Empty;
        public string? Notes { get; set; }
        public int FarmId { get; set; } = 1;
    }

    [Table("milk_alerts")]
    public class MilkAlert
    {
        [Key]
        public int Id { get; set; }
        public int AnimalId { get; set; }
        [MaxLength(50)]
        public string AnimalTag { get; set; } = string.Empty;
        [MaxLength(20)]
        public string Date { get; set; } = string.Empty;
        [MaxLength(100)]
        public string Type { get; set; } = "Production Drop";
        [MaxLength(50)]
        public string Severity { get; set; } = "Medium";
        public string Message { get; set; } = string.Empty;
        public bool IsResolved { get; set; } = false;
        public string? ResolvedAt { get; set; }
        [MaxLength(100)]
        public string? ResolvedBy { get; set; }
        public int FarmId { get; set; } = 1;
    }

    [Table("breeding_events")]
    public class BreedingEvent
    {
        [Key]
        public int Id { get; set; }
        public int AnimalId { get; set; }
        [MaxLength(50)]
        public string AnimalTag { get; set; } = string.Empty;
        [MaxLength(50)]
        public string EventType { get; set; } = "Insemination";
        [MaxLength(20)]
        public string EventDate { get; set; } = string.Empty;
        [MaxLength(50)]
        public string? BullTag { get; set; }
        [MaxLength(100)]
        public string? SemenBatch { get; set; }
        [MaxLength(100)]
        public string? Inseminator { get; set; }
        [MaxLength(50)]
        public string Method { get; set; } = "Artificial Insemination";
        [MaxLength(50)]
        public string? Result { get; set; }
        public decimal Cost { get; set; }
        public string? Notes { get; set; }
        public int FarmId { get; set; } = 1;
    }

    [Table("calving_records")]
    public class CalvingRecord
    {
        [Key]
        public int Id { get; set; }
        public int AnimalId { get; set; }
        [MaxLength(50)]
        public string DamTag { get; set; } = string.Empty;
        [MaxLength(20)]
        public string CalvingDate { get; set; } = string.Empty;
        [MaxLength(50)]
        public string CalvingType { get; set; } = "Normal";
        [MaxLength(20)]
        public string CalfGender { get; set; } = "Female";
        [MaxLength(50)]
        public string? CalfTag { get; set; }
        public decimal CalfWeightKg { get; set; }
        [MaxLength(50)]
        public string EaseOfCalving { get; set; } = "Unassisted";
        [MaxLength(50)]
        public string SurvivalStatus { get; set; } = "Alive";
        public string? Notes { get; set; }
        public int FarmId { get; set; } = 1;
    }

    [Table("calf_growth_records")]
    public class CalfGrowthRecord
    {
        [Key]
        public int Id { get; set; }
        public int CalfId { get; set; }
        [MaxLength(50)]
        public string CalfTag { get; set; } = string.Empty;
        [MaxLength(20)]
        public string Date { get; set; } = string.Empty;
        public decimal WeightKg { get; set; }
        public decimal HeightCm { get; set; }
        public decimal HeartGirthCm { get; set; }
        [MaxLength(100)]
        public string FeedingStage { get; set; } = "Colostrum";
        [MaxLength(100)]
        public string HealthStatus { get; set; } = "Healthy";
        public string? Notes { get; set; }
        public int FarmId { get; set; } = 1;
    }

    [Table("diseases")]
    public class Disease
    {
        [Key]
        public int Id { get; set; }
        [Required]
        [MaxLength(150)]
        public string Name { get; set; } = string.Empty;
        [MaxLength(100)]
        public string Category { get; set; } = "Infectious";
        public string Description { get; set; } = string.Empty;
        public string CommonSymptoms { get; set; } = string.Empty;
        public string RecommendedTreatment { get; set; } = string.Empty;
        public string? PreventionNotes { get; set; }
    }

    [Table("medicines")]
    public class MedicineItem
    {
        [Key]
        public int Id { get; set; }
        [Required]
        [MaxLength(150)]
        public string Name { get; set; } = string.Empty;
        [MaxLength(100)]
        public string Category { get; set; } = "Antibiotic";
        [MaxLength(100)]
        public string BatchNumber { get; set; } = string.Empty;
        [MaxLength(20)]
        public string ExpiryDate { get; set; } = string.Empty;
        public decimal StockQuantity { get; set; }
        [MaxLength(50)]
        public string Unit { get; set; } = "vial";
        public decimal CostPerUnit { get; set; }
        [MaxLength(150)]
        public string Supplier { get; set; } = string.Empty;
        public decimal MinimumStockAlert { get; set; } = 5;
        public int WithdrawalDays { get; set; } = 3;
        public int FarmId { get; set; } = 1;
    }

    [Table("health_records")]
    public class HealthRecord
    {
        [Key]
        public int Id { get; set; }
        public int AnimalId { get; set; }
        [MaxLength(50)]
        public string AnimalTag { get; set; } = string.Empty;
        [MaxLength(20)]
        public string DiagnosisDate { get; set; } = string.Empty;
        [MaxLength(150)]
        public string DiseaseName { get; set; } = string.Empty;
        [MaxLength(50)]
        public string Severity { get; set; } = "Moderate";
        public string Symptoms { get; set; } = string.Empty;
        public string TreatmentPlan { get; set; } = string.Empty;
        [MaxLength(150)]
        public string Veterinarian { get; set; } = string.Empty;
        [MaxLength(150)]
        public string MedicationGiven { get; set; } = string.Empty;
        [MaxLength(100)]
        public string Dosage { get; set; } = string.Empty;
        public int WithdrawalDays { get; set; } = 0;
        [MaxLength(20)]
        public string? MilkWithholdingUntil { get; set; }
        public decimal Cost { get; set; }
        [MaxLength(20)]
        public string? FollowUpDate { get; set; }
        [MaxLength(50)]
        public string Status { get; set; } = "Active";
        public int FarmId { get; set; } = 1;
    }

    [Table("vaccination_schedules")]
    public class VaccinationSchedule
    {
        [Key]
        public int Id { get; set; }
        public int AnimalId { get; set; }
        [MaxLength(50)]
        public string AnimalTag { get; set; } = string.Empty;
        [MaxLength(150)]
        public string VaccineName { get; set; } = string.Empty;
        [MaxLength(150)]
        public string TargetDisease { get; set; } = string.Empty;
        [MaxLength(20)]
        public string ScheduledDate { get; set; } = string.Empty;
        [MaxLength(20)]
        public string? AdministeredDate { get; set; }
        public int DoseNumber { get; set; } = 1;
        [MaxLength(20)]
        public string? NextDueDate { get; set; }
        [MaxLength(50)]
        public string Status { get; set; } = "Scheduled";
        [MaxLength(150)]
        public string? Veterinarian { get; set; }
        public int FarmId { get; set; } = 1;
    }

    [Table("feed_items")]
    public class FeedItem
    {
        [Key]
        public int Id { get; set; }
        [Required]
        [MaxLength(150)]
        public string Name { get; set; } = string.Empty;
        [MaxLength(100)]
        public string Category { get; set; } = "Concentrate";
        public decimal StockQuantity { get; set; }
        [MaxLength(50)]
        public string Unit { get; set; } = "kg";
        public decimal CostPerKg { get; set; }
        public decimal DryMatterPercentage { get; set; }
        public decimal ProteinPercentage { get; set; }
        public decimal EnergyMcal { get; set; }
        public decimal ReorderThreshold { get; set; } = 500;
        [MaxLength(150)]
        public string Supplier { get; set; } = string.Empty;
        public int FarmId { get; set; } = 1;
    }

    [Table("ration_plans")]
    public class RationPlan
    {
        [Key]
        public int Id { get; set; }
        [Required]
        [MaxLength(150)]
        public string Name { get; set; } = string.Empty;
        [MaxLength(100)]
        public string TargetGroup { get; set; } = "High Yield";
        [MaxLength(100)]
        public string TargetProductionStage { get; set; } = "Early Lactation";
        public decimal DryMatterIntakeKg { get; set; }
        public decimal CostPerCowPerDay { get; set; }
        public string CompositionJson { get; set; } = "[]";
        public bool IsActive { get; set; } = true;
        public int FarmId { get; set; } = 1;
    }

    [Table("feed_consumptions")]
    public class FeedConsumption
    {
        [Key]
        public int Id { get; set; }
        [MaxLength(20)]
        public string Date { get; set; } = string.Empty;
        public string? RationId { get; set; }
        [MaxLength(100)]
        public string GroupName { get; set; } = string.Empty;
        public int CowsCount { get; set; }
        public decimal TotalKg { get; set; }
        public decimal TotalCost { get; set; }
        public decimal CostPerCow { get; set; }
        [MaxLength(100)]
        public string DistributedBy { get; set; } = string.Empty;
        public int FarmId { get; set; } = 1;
    }

    [Table("customers")]
    public class Customer
    {
        [Key]
        public int Id { get; set; }
        [Required]
        [MaxLength(150)]
        public string Name { get; set; } = string.Empty;
        [MaxLength(50)]
        public string Phone { get; set; } = string.Empty;
        [MaxLength(150)]
        public string Email { get; set; } = string.Empty;
        public string Address { get; set; } = string.Empty;
        [MaxLength(50)]
        public string CustomerType { get; set; } = "Wholesale";
        public decimal DailyQuotaLitres { get; set; }
        public decimal RatePerLitre { get; set; } = 150;
        public decimal Balance { get; set; } = 0;
        [MaxLength(50)]
        public string PaymentTerms { get; set; } = "Weekly";
        [MaxLength(50)]
        public string Status { get; set; } = "Active";
        public int FarmId { get; set; } = 1;
    }

    [Table("suppliers")]
    public class Supplier
    {
        [Key]
        public int Id { get; set; }
        [Required]
        [MaxLength(150)]
        public string Name { get; set; } = string.Empty;
        [MaxLength(100)]
        public string Category { get; set; } = "Feed & Fodder";
        [MaxLength(100)]
        public string ContactPerson { get; set; } = string.Empty;
        [MaxLength(50)]
        public string Phone { get; set; } = string.Empty;
        [MaxLength(150)]
        public string Email { get; set; } = string.Empty;
        public string Address { get; set; } = string.Empty;
        public decimal Balance { get; set; } = 0;
        public decimal Rating { get; set; } = 5.0m;
        [MaxLength(50)]
        public string Status { get; set; } = "Active";
        public int FarmId { get; set; } = 1;
    }

    [Table("financial_transactions")]
    public class FinancialTransaction
    {
        [Key]
        public int Id { get; set; }
        [MaxLength(20)]
        public string Date { get; set; } = string.Empty;
        [Required]
        [MaxLength(50)]
        public string Type { get; set; } = "Revenue";
        [Required]
        [MaxLength(100)]
        public string Category { get; set; } = "Milk Sales";
        public decimal Amount { get; set; }
        [MaxLength(100)]
        public string? ReferenceNumber { get; set; }
        public string Description { get; set; } = string.Empty;
        [MaxLength(50)]
        public string? EntityType { get; set; }
        public string? EntityId { get; set; }
        [MaxLength(150)]
        public string? EntityName { get; set; }
        [MaxLength(50)]
        public string PaymentMethod { get; set; } = "Bank Transfer";
        [MaxLength(50)]
        public string Status { get; set; } = "Completed";
        public string? ReceiptUrl { get; set; }
        public int FarmId { get; set; } = 1;
    }

    [Table("tasks")]
    public class TaskItem
    {
        [Key]
        public int Id { get; set; }
        [Required]
        [MaxLength(200)]
        public string Title { get; set; } = string.Empty;
        public string Description { get; set; } = string.Empty;
        [MaxLength(100)]
        public string Category { get; set; } = "Milking";
        [MaxLength(50)]
        public string Priority { get; set; } = "Medium";
        [MaxLength(20)]
        public string DueDate { get; set; } = string.Empty;
        [MaxLength(100)]
        public string AssignedTo { get; set; } = string.Empty;
        [MaxLength(50)]
        public string Status { get; set; } = "Pending";
        public int? AnimalId { get; set; }
        public DateTime? CompletedAt { get; set; }
        public int FarmId { get; set; } = 1;
    }

    [Table("farm_settings")]
    public class FarmSetting
    {
        [Key]
        public int Id { get; set; }
        public int FarmId { get; set; } = 1;
        public string SettingsJson { get; set; } = "{}";
    }

    [Table("audit_logs")]
    public class AuditLog
    {
        [Key]
        public int Id { get; set; }
        public DateTime Timestamp { get; set; } = DateTime.UtcNow;
        public int UserId { get; set; }
        [MaxLength(100)]
        public string UserName { get; set; } = string.Empty;
        [MaxLength(100)]
        public string Action { get; set; } = string.Empty;
        [MaxLength(100)]
        public string Module { get; set; } = string.Empty;
        public string Details { get; set; } = string.Empty;
        [MaxLength(50)]
        public string? IpAddress { get; set; }
        public int FarmId { get; set; } = 1;
    }
}
