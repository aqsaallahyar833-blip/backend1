using System;
using System.Collections.Generic;
using System.Linq;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using DairyFarm.Api.Infrastructure.Data;
using DairyFarm.Api.Models;

namespace DairyFarm.Api.Controllers
{
    [ApiController]
    [Route("api/milk-records")]
    public class MilkRecordsController : ControllerBase
    {
        private readonly DairyFarmDbContext _db;

        public MilkRecordsController(DairyFarmDbContext db)
        {
            _db = db;
        }

        [HttpGet]
        public async Task<IActionResult> GetRecords([FromQuery] string? date, [FromQuery] string? animalId, [FromQuery] string? shift)
        {
            var query = _db.MilkRecords.AsQueryable();

            if (!string.IsNullOrWhiteSpace(date))
            {
                query = query.Where(r => r.Date == date);
            }
            if (!string.IsNullOrWhiteSpace(animalId) && int.TryParse(animalId, out int aId))
            {
                query = query.Where(r => r.AnimalId == aId);
            }
            if (!string.IsNullOrWhiteSpace(shift))
            {
                query = query.Where(r => r.Shift == shift);
            }

            var list = await query.OrderByDescending(r => r.Date).ToListAsync();
            return Ok(list);
        }

        [HttpPost]
        public async Task<IActionResult> CreateRecord([FromBody] MilkRecord record)
        {
            if (record.TotalLitres == 0)
            {
                record.TotalLitres = record.MorningLitres + record.EveningLitres;
            }
            if (string.IsNullOrWhiteSpace(record.Date))
            {
                record.Date = DateTime.UtcNow.ToString("yyyy-MM-dd");
            }

            _db.MilkRecords.Add(record);
            await _db.SaveChangesAsync();
            return Ok(record);
        }

        [HttpPost("bulk")]
        public async Task<IActionResult> CreateBulkRecords([FromBody] List<MilkRecord> records)
        {
            foreach (var r in records)
            {
                if (r.TotalLitres == 0) r.TotalLitres = r.MorningLitres + r.EveningLitres;
                if (string.IsNullOrWhiteSpace(r.Date)) r.Date = DateTime.UtcNow.ToString("yyyy-MM-dd");
            }

            _db.MilkRecords.AddRange(records);
            await _db.SaveChangesAsync();
            return Ok(new { success = true, count = records.Count, message = $"Saved {records.Count} milk entries." });
        }

        [HttpPut("{id}")]
        public async Task<IActionResult> UpdateRecord(int id, [FromBody] MilkRecord updated)
        {
            var record = await _db.MilkRecords.FindAsync(id);
            if (record == null) return NotFound();

            record.MorningLitres = updated.MorningLitres;
            record.EveningLitres = updated.EveningLitres;
            record.TotalLitres = updated.MorningLitres + updated.EveningLitres;
            record.FatPercentage = updated.FatPercentage;
            record.ProteinPercentage = updated.ProteinPercentage;
            record.SnfPercentage = updated.SnfPercentage;
            record.QualityGrade = updated.QualityGrade;
            record.Shift = updated.Shift;
            record.MilkerName = updated.MilkerName;
            record.Notes = updated.Notes;

            await _db.SaveChangesAsync();
            return Ok(record);
        }

        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteRecord(int id)
        {
            var record = await _db.MilkRecords.FindAsync(id);
            if (record == null) return NotFound();

            _db.MilkRecords.Remove(record);
            await _db.SaveChangesAsync();
            return Ok(new { success = true, message = "Record deleted." });
        }
    }
}
