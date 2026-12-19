using Michelangelo_s_Board_Game_Cafe.Data;
using Michelangelo_s_Board_Game_Cafe.Models;
using Michelangelo_s_Board_Game_Cafe.Models.Dtos;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Michelangelo_s_Board_Game_Cafe.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize(Roles = "Employee")]
    public class CafeTablesController : ControllerBase
    {
        private readonly CafeDbContext _context;

        public CafeTablesController(CafeDbContext context)
        {
            _context = context;
        }

        // GET: api/CafeTables
        [HttpGet]
        [ProducesResponseType(typeof(List<CafeTableDto>), StatusCodes.Status200OK)]
        public async Task<ActionResult<List<CafeTableDto>>> GetAll()
        {
            var tables = await _context.CafeTables
                .AsNoTracking()
                .OrderBy(t => t.TableNumber)
                .Select(t => new CafeTableDto(t.Id, t.TableNumber, t.Capacity, t.IsActive))
                .ToListAsync();

            return Ok(tables);
        }

        // GET: api/CafeTables/5
        [HttpGet("{id:int}")]
        [ProducesResponseType(typeof(CafeTableDto), StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status404NotFound)]
        public async Task<ActionResult<CafeTableDto>> GetById(int id)
        {
            var table = await _context.CafeTables
                .AsNoTracking()
                .FirstOrDefaultAsync(t => t.Id == id);

            if (table == null)
                return NotFound(new { message = $"ID={id} olan masa bulunamadı." });

            return Ok(new CafeTableDto(table.Id, table.TableNumber, table.Capacity, table.IsActive));
        }

        // POST: api/CafeTables
        [HttpPost]
        [ProducesResponseType(typeof(CafeTableDto), StatusCodes.Status201Created)]
        [ProducesResponseType(StatusCodes.Status409Conflict)]
        public async Task<ActionResult<CafeTableDto>> Create([FromBody] CreateCafeTableDto dto)
        {
            var exists = await _context.CafeTables.AnyAsync(t => t.TableNumber == dto.TableNumber);
            if (exists)
                return Conflict(new { message = $"Masa {dto.TableNumber} zaten mevcut." });

            var table = new CafeTable
            {
                TableNumber = dto.TableNumber,
                Capacity = dto.Capacity,
                IsActive = true
            };

            _context.CafeTables.Add(table);
            await _context.SaveChangesAsync();

            var result = new CafeTableDto(table.Id, table.TableNumber, table.Capacity, table.IsActive);
            return CreatedAtAction(nameof(GetById), new { id = table.Id }, result);
        }

        // PUT: api/CafeTables/5
        [HttpPut("{id:int}")]
        [ProducesResponseType(typeof(CafeTableDto), StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status404NotFound)]
        public async Task<ActionResult<CafeTableDto>> Update(int id, [FromBody] UpdateCafeTableDto dto)
        {
            var table = await _context.CafeTables.FindAsync(id);
            if (table == null)
                return NotFound(new { message = $"ID={id} olan masa bulunamadı." });

            table.Capacity = dto.Capacity;
            if (dto.IsActive.HasValue)
                table.IsActive = dto.IsActive.Value;

            await _context.SaveChangesAsync();

            return Ok(new CafeTableDto(table.Id, table.TableNumber, table.Capacity, table.IsActive));
        }

        // PATCH: api/CafeTables/5/toggle
        [HttpPatch("{id:int}/toggle")]
        [ProducesResponseType(typeof(CafeTableDto), StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status404NotFound)]
        public async Task<ActionResult<CafeTableDto>> ToggleActive(int id)
        {
            var table = await _context.CafeTables.FindAsync(id);
            if (table == null)
                return NotFound(new { message = $"ID={id} olan masa bulunamadı." });

            table.IsActive = !table.IsActive;
            await _context.SaveChangesAsync();

            return Ok(new CafeTableDto(table.Id, table.TableNumber, table.Capacity, table.IsActive));
        }
    }
}
