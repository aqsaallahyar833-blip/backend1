using System.Collections.Generic;
using System.Linq;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using DairyFarm.Api.Infrastructure.Data;
using DairyFarm.Api.Models;

namespace DairyFarm.Api.Controllers
{
    [ApiController]
    [Route("api/health-records")]
    public class HealthRecordsController : ControllerBase
    {
        private readonly DairyFarmDbContext _db;

        public HealthRecordsController(DairyFarmDbContext db)
        {
            _db = db;
        }

        [HttpGet]
        public async Task<IActionResult> GetHealthRecords([FromQuery] string? animalId, [FromQuery] string? status)
        {
            var query = _db.HealthRecords.AsQueryable();

            if (!string.IsNullOrWhiteSpace(animalId) && int.TryParse(animalId, out int aId))
            {
                query = query.Where(h => h.AnimalId == aId);
            }
            if (!string.IsNullOrWhiteSpace(status))
            {
                query = query.Where(h => h.Status == status);
            }

            var records = await query.OrderByDescending(h => h.DiagnosisDate).ToListAsync();
            return Ok(records);
        }

        [HttpPost]
        public async Task<IActionResult> CreateHealthRecord([FromBody] HealthRecord record)
        {
            _db.HealthRecords.Add(record);
            await _db.SaveChangesAsync();
            return Ok(record);
        }

        [HttpPut("{id}")]
        public async Task<IActionResult> UpdateHealthRecord(int id, [FromBody] HealthRecord updated)
        {
            var record = await _db.HealthRecords.FindAsync(id);
            if (record == null) return NotFound();

            record.DiseaseName = updated.DiseaseName;
            record.Severity = updated.Severity;
            record.Symptoms = updated.Symptoms;
            record.TreatmentPlan = updated.TreatmentPlan;
            record.Veterinarian = updated.Veterinarian;
            record.MedicationGiven = updated.MedicationGiven;
            record.Dosage = updated.Dosage;
            record.WithdrawalDays = updated.WithdrawalDays;
            record.MilkWithholdingUntil = updated.MilkWithholdingUntil;
            record.Cost = updated.Cost;
            record.FollowUpDate = updated.FollowUpDate;
            record.Status = updated.Status;

            await _db.SaveChangesAsync();
            return Ok(record);
        }
    }
}
