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
    public class RolesController : ControllerBase
    {
        private readonly DairyFarmDbContext _db;

        public RolesController(DairyFarmDbContext db)
        {
            _db = db;
        }

        [HttpGet]
        public async Task<IActionResult> GetRoles()
        {
            var roles = await _db.Roles.ToListAsync();
            return Ok(roles);
        }

        [HttpGet("{id}")]
        public async Task<IActionResult> GetRole(int id)
        {
            var role = await _db.Roles.FindAsync(id);
            if (role == null) return NotFound();
            return Ok(role);
        }
    }

    [ApiController]
    [Route("api/[controller]")]
    public class FarmsController : ControllerBase
    {
        private readonly DairyFarmDbContext _db;

        public FarmsController(DairyFarmDbContext db)
        {
            _db = db;
        }

        [HttpGet]
        public async Task<IActionResult> GetFarms()
        {
            var farms = await _db.Farms.ToListAsync();
            return Ok(farms);
        }

        [HttpPost("switch")]
        public IActionResult SwitchFarm([FromBody] dynamic payload)
        {
            return Ok(new { success = true, message = "Switched farm successfully." });
        }
    }
}
