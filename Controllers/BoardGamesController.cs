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
    public class BoardGamesController : ControllerBase
    {
        private readonly CafeDbContext _context;

        public BoardGamesController(CafeDbContext context)
        {
            _context = context;
        }

        // GET: api/BoardGames?categoryId=1&search=catan&players=4
        [HttpGet]
        [ProducesResponseType(typeof(List<BoardGameDto>), StatusCodes.Status200OK)]
        public async Task<ActionResult<List<BoardGameDto>>> GetAll(
            [FromQuery] int? categoryId,
            [FromQuery] string? search,
            [FromQuery] int? players)
        {
            var query = _context.BoardGames
                .AsNoTracking()
                .Include(g => g.Category)
                .AsQueryable();

            if (categoryId.HasValue)
                query = query.Where(g => g.CategoryId == categoryId.Value);

            if (!string.IsNullOrWhiteSpace(search))
                query = query.Where(g => EF.Functions.ILike(g.Title, $"%{search.Trim()}%"));

            if (players.HasValue)
                query = query.Where(g => g.MinPlayers <= players.Value && g.MaxPlayers >= players.Value);

            var games = await query
                .OrderBy(g => g.Title)
                .ToListAsync();

            return Ok(games.Select(g => MapToDto(g, g.Category?.Name)).ToList());
        }

        // GET: api/BoardGames/5
        [HttpGet("{id:int}")]
        [ProducesResponseType(typeof(BoardGameDto), StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status404NotFound)]
        public async Task<ActionResult<BoardGameDto>> GetById(int id)
        {
            var game = await _context.BoardGames
                .AsNoTracking()
                .Include(g => g.Category)
                .FirstOrDefaultAsync(g => g.Id == id);

            if (game == null)
                return NotFound(new { message = $"ID={id} olan kutu oyunu bulunamadı." });

            return Ok(MapToDto(game, game.Category?.Name));
        }

        // POST: api/BoardGames
        [HttpPost]
        [Authorize(Roles = "Employee")]
        [ProducesResponseType(typeof(BoardGameDto), StatusCodes.Status201Created)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        public async Task<ActionResult<BoardGameDto>> Create([FromBody] CreateBoardGameDto dto)
        {
            var validationError = ValidateCopiesAndPlayers(dto);
            if (validationError != null)
                return BadRequest(new { message = validationError });

            var category = await _context.Categories.FindAsync(dto.CategoryId);
            if (category == null)
                return BadRequest(new { message = $"CategoryId={dto.CategoryId} geçersiz." });

            var game = new BoardGame
            {
                Title = dto.Title.Trim(),
                Description = dto.Description,
                ImageUrl = dto.ImageUrl,
                WikiPageId = dto.WikiPageId,
                MinPlayers = dto.MinPlayers,
                MaxPlayers = dto.MaxPlayers,
                PlayTimeMinutes = dto.PlayTimeMinutes,
                TotalCopies = dto.TotalCopies,
                AvailableCopies = dto.AvailableCopies,
                CategoryId = dto.CategoryId
            };

            _context.BoardGames.Add(game);
            await _context.SaveChangesAsync();

            var result = MapToDto(game, category.Name);
            return CreatedAtAction(nameof(GetById), new { id = game.Id }, result);
        }

        // PUT: api/BoardGames/5
        [HttpPut("{id:int}")]
        [Authorize(Roles = "Employee")]
        [ProducesResponseType(typeof(BoardGameDto), StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        [ProducesResponseType(StatusCodes.Status404NotFound)]
        public async Task<ActionResult<BoardGameDto>> Update(int id, [FromBody] UpdateBoardGameDto dto)
        {
            var validationError = ValidateCopiesAndPlayers(dto);
            if (validationError != null)
                return BadRequest(new { message = validationError });

            var game = await _context.BoardGames.FindAsync(id);
            if (game == null)
                return NotFound(new { message = $"ID={id} olan kutu oyunu bulunamadı." });

            var category = await _context.Categories.FindAsync(dto.CategoryId);
            if (category == null)
                return BadRequest(new { message = $"CategoryId={dto.CategoryId} geçersiz." });

            game.Title = dto.Title.Trim();
            game.Description = dto.Description;
            game.ImageUrl = dto.ImageUrl;
            game.WikiPageId = dto.WikiPageId;
            game.MinPlayers = dto.MinPlayers;
            game.MaxPlayers = dto.MaxPlayers;
            game.PlayTimeMinutes = dto.PlayTimeMinutes;
            game.TotalCopies = dto.TotalCopies;
            game.AvailableCopies = dto.AvailableCopies;
            game.CategoryId = dto.CategoryId;

            await _context.SaveChangesAsync();

            return Ok(MapToDto(game, category.Name));
        }

        // DELETE: api/BoardGames/5
        [HttpDelete("{id:int}")]
        [Authorize(Roles = "Employee")]
        [ProducesResponseType(StatusCodes.Status204NoContent)]
        [ProducesResponseType(StatusCodes.Status404NotFound)]
        public async Task<IActionResult> Delete(int id)
        {
            var game = await _context.BoardGames.FindAsync(id);
            if (game == null)
                return NotFound(new { message = $"ID={id} olan kutu oyunu bulunamadı." });

            _context.BoardGames.Remove(game);
            await _context.SaveChangesAsync();

            return NoContent();
        }

        private static string? ValidateCopiesAndPlayers(CreateBoardGameDto dto)
        {
            if (dto.MinPlayers > dto.MaxPlayers)
                return "Minimum oyuncu sayısı maksimumdan büyük olamaz.";
            if (dto.AvailableCopies > dto.TotalCopies)
                return "Müsait kopya sayısı toplam kopyadan büyük olamaz.";
            return null;
        }

        private static BoardGameDto MapToDto(BoardGame g, string? categoryName) => new(
            g.Id,
            g.Title,
            g.Description,
            g.ImageUrl,
            g.WikiPageId,
            g.MinPlayers,
            g.MaxPlayers,
            g.PlayTimeMinutes,
            g.TotalCopies,
            g.AvailableCopies,
            g.CategoryId,
            categoryName
        );
    }
}
