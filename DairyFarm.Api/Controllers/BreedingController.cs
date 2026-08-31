using System.Collections.Generic;
using System.Linq;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using DairyFarm.Api.Infrastructure.Data;
using DairyFarm.Api.Models;

namespace DairyFarm.Api.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class BreedingController : ControllerBase
    {
        private readonly DairyFarmDbContext _db;

        public BreedingController(DairyFarmDbContext db)
        {
            _db = db;
        }

        [HttpGet]
        public async Task<IActionResult> GetBreedingEvents([FromQuery] string? animalId, [FromQuery] string? eventType)
        {
            var query = _db.BreedingEvents.AsQueryable();

            if (!string.IsNullOrWhiteSpace(animalId) && int.TryParse(animalId, out int aId))
            {
                query = query.Where(b => b.AnimalId == aId);
            }
            if (!string.IsNullOrWhiteSpace(eventType))
            {
                query = query.Where(b => b.EventType == eventType);
            }

            var events = await query.OrderByDescending(b => b.EventDate).ToListAsync();
            return Ok(events);
        }

        [HttpPost]
        public async Task<IActionResult> CreateBreedingEvent([FromBody] BreedingEvent item)
        {
            _db.BreedingEvents.Add(item);
            await _db.SaveChangesAsync();
            return Ok(item);
        }

        [HttpPost("record-ai")]
        public async Task<IActionResult> RecordArtificialInsemination([FromBody] BreedingEvent item)
        {
            item.EventType = "Artificial Insemination";
            item.Method = "AI Straw";
            _db.BreedingEvents.Add(item);

            var animal = await _db.Animals.FindAsync(item.AnimalId);
            if (animal != null)
            {
                animal.Status = "Inseminated";
            }

            await _db.SaveChangesAsync();
            return Ok(new { success = true, message = "Insemination recorded successfully.", data = item });
        }

        [HttpPost("record-pd")]
        public async Task<IActionResult> RecordPregnancyDiagnosis([FromBody] dynamic payload)
        {
            int animalId = (int)payload.animalId;
            bool isPregnant = (bool)payload.isPregnant;

            var animal = await _db.Animals.FindAsync(animalId);
            if (animal != null)
            {
                animal.Status = isPregnant ? "Pregnant" : "Open";
                await _db.SaveChangesAsync();
            }

            return Ok(new { success = true, message = isPregnant ? "Animal confirmed pregnant." : "Animal marked as open." });
        }
    }
}
