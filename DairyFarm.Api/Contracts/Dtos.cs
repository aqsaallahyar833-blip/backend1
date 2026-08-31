using System.Collections.Generic;

namespace DairyFarm.Api.Contracts
{
    public record LoginRequest(string Email, string Password);

    public record LoginResponse(
        bool Success,
        string Message,
        LoginData? Data
    );

    public record LoginData(
        string Token,
        int ExpiresInHours,
        UserDto User,
        string ActiveRole,
        int ActiveFarmId
    );

    public record UserDto(
        int Id,
        string Name,
        string Email,
        int RoleId,
        string RoleName,
        string Phone,
        int FarmId,
        bool IsActive
    );

    public record ApiResponse<T>(
        bool Success,
        string Message,
        T? Data = default
    );

    public record DashboardSummaryDto(
        int TotalHerdAnimals,
        int TotalAnimals,
        int LactatingCattle,
        int LactatingCows,
        int ConfirmedPregnant,
        int InTreatmentSick,
        int DryCows,
        int Heifers,
        int Calves,
        int Bulls,
        decimal TodayMilkLitres,
        decimal YesterdayMilkLitres,
        decimal AvgMilkPerCow,
        decimal MonthToDateMilkLitres,
        decimal MonthlyGrossRevenue,
        decimal MilkRevenue,
        int PregnanciesThisMonth,
        int CalvingsAnticipated,
        int TotalMedicalRecords,
        int MilkWithdrawalHolds,
        decimal TotalRevenue,
        decimal TotalExpenses,
        decimal NetIncome,
        decimal EstimatedProfitMargin
    );

    public record TopProducerDto(
        int AnimalId,
        string TagNumber,
        string Name,
        string Breed,
        decimal TodayYield,
        decimal SevenDayAverage,
        decimal PeakYield,
        int DaysInMilk,
        string Status
    );

    public record ReminderDto(
        string Id,
        string Title,
        string Description,
        string DueDate,
        string Priority,
        string Status,
        string Category,
        string? TargetPage,
        string? TargetId
    );
}
