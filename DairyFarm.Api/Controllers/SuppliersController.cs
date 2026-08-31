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
    public class SuppliersController : ControllerBase
    {
        private readonly DairyFarmDbContext _db;

        public SuppliersController(DairyFarmDbContext db)
        {
            _db = db;
        }

        [HttpGet]
        public async Task<IActionResult> GetSuppliers()
        {
            var suppliers = await _db.Suppliers.OrderBy(s => s.Name).ToListAsync();
            return Ok(suppliers);
        }

        [HttpPost]
        public async Task<IActionResult> CreateSupplier([FromBody] Supplier supplier)
        {
            _db.Suppliers.Add(supplier);
            await _db.SaveChangesAsync();
            return Ok(supplier);
        }

        [HttpPut("{id}")]
        public async Task<IActionResult> UpdateSupplier(int id, [FromBody] Supplier updated)
        {
            var supplier = await _db.Suppliers.FindAsync(id);
            if (supplier == null) return NotFound();

            supplier.Name = updated.Name;
            supplier.Category = updated.Category;
            supplier.ContactPerson = updated.ContactPerson;
            supplier.Phone = updated.Phone;
            supplier.Email = updated.Email;
            supplier.Address = updated.Address;
            supplier.Balance = updated.Balance;
            supplier.Rating = updated.Rating;
            supplier.Status = updated.Status;

            await _db.SaveChangesAsync();
            return Ok(supplier);
        }

        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteSupplier(int id)
        {
            var supplier = await _db.Suppliers.FindAsync(id);
            if (supplier == null) return NotFound();

            _db.Suppliers.Remove(supplier);
            await _db.SaveChangesAsync();
            return Ok(new { success = true, message = "Supplier deleted." });
        }
    }
}
