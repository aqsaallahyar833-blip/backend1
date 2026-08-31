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
    public class CustomersController : ControllerBase
    {
        private readonly DairyFarmDbContext _db;

        public CustomersController(DairyFarmDbContext db)
        {
            _db = db;
        }

        [HttpGet]
        public async Task<IActionResult> GetCustomers()
        {
            var customers = await _db.Customers.OrderBy(c => c.Name).ToListAsync();
            return Ok(customers);
        }

        [HttpPost]
        public async Task<IActionResult> CreateCustomer([FromBody] Customer customer)
        {
            _db.Customers.Add(customer);
            await _db.SaveChangesAsync();
            return Ok(customer);
        }

        [HttpPut("{id}")]
        public async Task<IActionResult> UpdateCustomer(int id, [FromBody] Customer updated)
        {
            var customer = await _db.Customers.FindAsync(id);
            if (customer == null) return NotFound();

            customer.Name = updated.Name;
            customer.Phone = updated.Phone;
            customer.Email = updated.Email;
            customer.Address = updated.Address;
            customer.CustomerType = updated.CustomerType;
            customer.DailyQuotaLitres = updated.DailyQuotaLitres;
            customer.RatePerLitre = updated.RatePerLitre;
            customer.Balance = updated.Balance;
            customer.PaymentTerms = updated.PaymentTerms;
            customer.Status = updated.Status;

            await _db.SaveChangesAsync();
            return Ok(customer);
        }

        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteCustomer(int id)
        {
            var customer = await _db.Customers.FindAsync(id);
            if (customer == null) return NotFound();

            _db.Customers.Remove(customer);
            await _db.SaveChangesAsync();
            return Ok(new { success = true, message = "Customer deleted." });
        }
    }
}
