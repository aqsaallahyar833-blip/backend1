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
    public class TasksController : ControllerBase
    {
        private readonly DairyFarmDbContext _db;

        public TasksController(DairyFarmDbContext db)
        {
            _db = db;
        }

        [HttpGet]
        public async Task<IActionResult> GetTasks([FromQuery] string? status, [FromQuery] string? priority)
        {
            var query = _db.Tasks.AsQueryable();

            if (!string.IsNullOrWhiteSpace(status))
            {
                query = query.Where(t => t.Status == status);
            }
            if (!string.IsNullOrWhiteSpace(priority))
            {
                query = query.Where(t => t.Priority == priority);
            }

            var list = await query.OrderBy(t => t.DueDate).ToListAsync();
            return Ok(list);
        }

        [HttpPost]
        public async Task<IActionResult> CreateTask([FromBody] TaskItem task)
        {
            if (string.IsNullOrWhiteSpace(task.DueDate))
            {
                task.DueDate = DateTime.UtcNow.ToString("yyyy-MM-dd");
            }

            _db.Tasks.Add(task);
            await _db.SaveChangesAsync();
            return Ok(task);
        }

        [HttpPut("{id}")]
        public async Task<IActionResult> UpdateTask(int id, [FromBody] TaskItem updated)
        {
            var task = await _db.Tasks.FindAsync(id);
            if (task == null) return NotFound();

            task.Title = updated.Title;
            task.Description = updated.Description;
            task.Category = updated.Category;
            task.Priority = updated.Priority;
            task.DueDate = updated.DueDate;
            task.AssignedTo = updated.AssignedTo;
            task.Status = updated.Status;
            if (updated.Status == "Completed" && task.CompletedAt == null)
            {
                task.CompletedAt = DateTime.UtcNow;
            }

            await _db.SaveChangesAsync();
            return Ok(task);
        }

        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteTask(int id)
        {
            var task = await _db.Tasks.FindAsync(id);
            if (task == null) return NotFound();

            _db.Tasks.Remove(task);
            await _db.SaveChangesAsync();
            return Ok(new { success = true, message = "Task deleted." });
        }
    }
}
