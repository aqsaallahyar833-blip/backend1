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
    public class FeedController : ControllerBase
    {
        private readonly DairyFarmDbContext _db;

        public FeedController(DairyFarmDbContext db)
        {
            _db = db;
        }

        [HttpGet("items")]
        public async Task<IActionResult> GetFeedItems()
        {
            var items = await _db.FeedItems.ToListAsync();
            return Ok(items);
        }

        [HttpGet("rations")]
        public async Task<IActionResult> GetRations()
        {
            var rations = await _db.RationPlans.ToListAsync();
            return Ok(rations);
        }

        [HttpPost("items")]
        public async Task<IActionResult> CreateFeedItem([FromBody] FeedItem item)
        {
            _db.FeedItems.Add(item);
            await _db.SaveChangesAsync();
            return Ok(item);
        }

        [HttpPost("rations")]
        public async Task<IActionResult> CreateRation([FromBody] RationPlan plan)
        {
            _db.RationPlans.Add(plan);
            await _db.SaveChangesAsync();
            return Ok(plan);
        }

        [HttpPost("distribute")]
        public async Task<IActionResult> DistributeFeed([FromBody] FeedConsumption consumption)
        {
            if (string.IsNullOrWhiteSpace(consumption.Date))
            {
                consumption.Date = DateTime.UtcNow.ToString("yyyy-MM-dd");
            }
            _db.FeedConsumptions.Add(consumption);
            await _db.SaveChangesAsync();
            return Ok(new { success = true, message = "Feed distributed successfully.", data = consumption });
        }

        [HttpGet("consumption")]
        public async Task<IActionResult> GetConsumptionHistory()
        {
            var history = await _db.FeedConsumptions.OrderByDescending(c => c.Date).ToListAsync();
            return Ok(history);
        }
    }
}
