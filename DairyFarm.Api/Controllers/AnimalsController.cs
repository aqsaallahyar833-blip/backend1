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
    [Route("api/[controller]")]
    public class AnimalsController : ControllerBase
    {
        private readonly DairyFarmDbContext _db;

        public AnimalsController(DairyFarmDbContext db)
        {
            _db = db;
        }

        [HttpGet]
        public async Task<IActionResult> GetAnimals([FromQuery] string? search, [FromQuery] string? status, [FromQuery] string? breed)
        {
            var query = _db.Animals.AsQueryable();

            if (!string.IsNullOrWhiteSpace(search))
            {
                query = query.Where(a => a.TagNumber.Contains(search) || a.Name.Contains(search));
            }
            if (!string.IsNullOrWhiteSpace(status))
            {
                query = query.Where(a => a.Status == status);
            }
            if (!string.IsNullOrWhiteSpace(breed))
            {
                query = query.Where(a => a.Breed == breed);
            }

            var animals = await query.OrderBy(a => a.TagNumber).ToListAsync();
            return Ok(animals);
        }

        [HttpGet("{id}")]
        public async Task<IActionResult> GetAnimal(string id)
        {
            Animal? animal = null;
            if (int.TryParse(id, out int numId))
            {
                animal = await _db.Animals.FindAsync(numId);
            }
            if (animal == null)
            {
                animal = await _db.Animals.FirstOrDefaultAsync(a => a.TagNumber.ToLower() == id.ToLower());
            }

            if (animal == null) return NotFound(new { success = false, message = "Animal not found" });
            return Ok(animal);
        }

        [HttpPost]
        public async Task<IActionResult> CreateAnimal([FromBody] Animal animal)
        {
            if (string.IsNullOrWhiteSpace(animal.TagNumber))
            {
                animal.TagNumber = $"COW-{(await _db.Animals.CountAsync()) + 1:D3}";
            }

            _db.Animals.Add(animal);
            await _db.SaveChangesAsync();
            return CreatedAtAction(nameof(GetAnimal), new { id = animal.Id }, animal);
        }

        [HttpPut("{id}")]
        public async Task<IActionResult> UpdateAnimal(int id, [FromBody] Animal updated)
        {
            var animal = await _db.Animals.FindAsync(id);
            if (animal == null) return NotFound(new { success = false, message = "Animal not found" });

            animal.Name = updated.Name;
            animal.TagNumber = updated.TagNumber;
            animal.Breed = updated.Breed;
            animal.Category = updated.Category;
            animal.Status = updated.Status;
            animal.Gender = updated.Gender;
            animal.DateOfBirth = updated.DateOfBirth;
            animal.WeightKg = updated.WeightKg;
            animal.GroupName = updated.GroupName;
            animal.CurrentLactation = updated.CurrentLactation;
            animal.Notes = updated.Notes;

            await _db.SaveChangesAsync();
            return Ok(animal);
        }

        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteAnimal(int id)
        {
            var animal = await _db.Animals.FindAsync(id);
            if (animal == null) return NotFound(new { success = false, message = "Animal not found" });

            _db.Animals.Remove(animal);
            await _db.SaveChangesAsync();
            return Ok(new { success = true, message = "Animal removed successfully." });
        }

        [HttpGet("{id}/analytics")]
        public async Task<IActionResult> GetAnalytics(int id)
        {
            var animal = await _db.Animals.FindAsync(id);
            if (animal == null) return NotFound();

            var analytics = new
            {
                animalId = animal.Id,
                tagNumber = animal.TagNumber,
                name = animal.Name,
                totalLifetimeLitres = 4580.0,
                currentLactationDays = 124,
                peakDailyYield = 36.5,
                averageDailyYield = 28.2,
                healthIncidentsCount = 1,
                breedingStatus = animal.Status == "Pregnant" ? "Confirmed Pregnant" : "Open",
                calvingCount = animal.CurrentLactation,
                recommendedDailyRation = "High Yield TMR 22kg"
            };

            return Ok(analytics);
        }
    }
}
