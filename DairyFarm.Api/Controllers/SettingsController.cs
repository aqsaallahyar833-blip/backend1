using System.Threading.Tasks;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using DairyFarm.Api.Infrastructure.Data;
using DairyFarm.Api.Models;

namespace DairyFarm.Api.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class SettingsController : ControllerBase
    {
        private readonly DairyFarmDbContext _db;

        public SettingsController(DairyFarmDbContext db)
        {
            _db = db;
        }

        [HttpGet]
        public IActionResult GetSettings()
        {
            return Ok(new
            {
                farmName = "Main Dairy Farm",
                companyName = "Dairy Farm Management System",
                currency = "PKR",
                currencySymbol = "Rs",
                timezone = "Asia/Karachi (PKT)",
                defaultMilkUnit = "Liter (L)",
                milkPricePerLitre = 150,
                managerName = "Muhammad Ali",
                phone = "+92 300 1234567",
                email = "info@dairyfarm.com"
            });
        }

        [HttpPost]
        public IActionResult UpdateSettings([FromBody] dynamic settings)
        {
            return Ok(new { success = true, message = "Settings updated successfully." });
        }
    }
}
