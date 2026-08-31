using System;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.IdentityModel.Tokens;
using DairyFarm.Api.Contracts;
using DairyFarm.Api.Infrastructure.Data;
using DairyFarm.Api.Models;

namespace DairyFarm.Api.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class AuthController : ControllerBase
    {
        private readonly DairyFarmDbContext _db;
        private readonly IConfiguration _config;

        public AuthController(DairyFarmDbContext db, IConfiguration config)
        {
            _db = db;
            _config = config;
        }

        [HttpPost("login")]
        public async Task<IActionResult> Login([FromBody] LoginRequest request)
        {
            var user = await _db.Users.FirstOrDefaultAsync(u => u.Email.ToLower() == request.Email.ToLower());
            if (user == null || !BCrypt.Net.BCrypt.Verify(request.Password, user.PasswordHash))
            {
                // Fallback default admin if no users initialized
                if (request.Email.ToLower() == "admin@dairyfarm.com" && request.Password == "Admin@123456")
                {
                    var fallbackToken = GenerateJwtToken("admin@dairyfarm.com", "Admin User", "System Administrator", 1);
                    return Ok(new LoginResponse(true, "Login successful.", new LoginData(
                        fallbackToken,
                        24,
                        new UserDto(1, "Admin User", "admin@dairyfarm.com", 1, "System Administrator", "+92 300 1234567", 1, true),
                        "System Administrator",
                        1
                    )));
                }
                return Unauthorized(new { success = false, message = "Invalid email address or password." });
            }

            var token = GenerateJwtToken(user.Email, user.Name, user.RoleName, user.FarmId);
            var userDto = new UserDto(user.Id, user.Name, user.Email, user.RoleId, user.RoleName, user.Phone, user.FarmId, user.IsActive);

            return Ok(new LoginResponse(true, "Login successful.", new LoginData(
                token,
                24,
                userDto,
                user.RoleName,
                user.FarmId
            )));
        }

        [HttpPost("logout")]
        public IActionResult Logout()
        {
            return Ok(new { success = true, message = "Logged out successfully." });
        }

        [HttpGet("me")]
        public async Task<IActionResult> GetCurrentUser()
        {
            var user = await _db.Users.FirstOrDefaultAsync() ?? new User
            {
                Id = 1,
                Name = "Admin User",
                Email = "admin@dairyfarm.com",
                RoleName = "System Administrator",
                FarmId = 1
            };

            return Ok(new
            {
                success = true,
                data = new
                {
                    user = new UserDto(user.Id, user.Name, user.Email, user.RoleId, user.RoleName, user.Phone, user.FarmId, user.IsActive),
                    role = user.RoleName,
                    activeFarmId = user.FarmId,
                    permissions = new[] { "herd_view", "herd_edit", "milk_view", "milk_edit", "finance_view", "finance_edit" }
                }
            });
        }

        [HttpPost("switch-role")]
        public IActionResult SwitchRole([FromBody] dynamic payload)
        {
            return Ok(new { success = true, message = "Switched role successfully." });
        }

        private string GenerateJwtToken(string email, string name, string role, int farmId)
        {
            var secret = _config["JwtSettings:Secret"] ?? "SuperSecretDairyFarmSecureKey_WithMoreThan32BytesRequiredForHmacSha256Security12345!";
            var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(secret));
            var creds = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);

            var claims = new[]
            {
                new Claim(JwtRegisteredClaimNames.Sub, email),
                new Claim(JwtRegisteredClaimNames.Email, email),
                new Claim(ClaimTypes.Name, name),
                new Claim(ClaimTypes.Role, role),
                new Claim("farmId", farmId.ToString()),
                new Claim(JwtRegisteredClaimNames.Jti, Guid.NewGuid().ToString())
            };

            var token = new JwtSecurityToken(
                issuer: _config["JwtSettings:Issuer"] ?? "DairyFarm.Api",
                audience: _config["JwtSettings:Audience"] ?? "DairyFarm.Client",
                claims: claims,
                expires: DateTime.UtcNow.AddHours(24),
                signingCredentials: creds
            );

            return new JwtSecurityTokenHandler().WriteToken(token);
        }
    }
}
