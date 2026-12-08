using System.Security.Claims;
using Michelangelo_s_Board_Game_Cafe.Data;
using Michelangelo_s_Board_Game_Cafe.Models;
using Michelangelo_s_Board_Game_Cafe.Models.Dtos;
using Michelangelo_s_Board_Game_Cafe.Services.Reservation;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace Michelangelo_s_Board_Game_Cafe.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class ReservationsController : ControllerBase
    {
        private readonly CafeDbContext _context;
        private readonly IReservationService _reservationService;

        public ReservationsController(
            CafeDbContext context,
            IReservationService reservationService)
        {
            _context = context;
            _reservationService = reservationService;
        }

        // GET: api/Reservations/availability?date=2026-12-10&startTime=14:00:00&endTime=16:00:00&guestCount=4
        [HttpGet("availability")]
        [AllowAnonymous]
        public async Task<IActionResult> GetAvailability(
            [FromQuery] DateOnly date,
            [FromQuery] TimeSpan startTime,
            [FromQuery] TimeSpan endTime,
            [FromQuery] int guestCount = 2)
        {
            if (startTime >= endTime)
                return BadRequest(new { message = "Bitiş saati başlangıç saatinden sonra olmalıdır." });

            var tables = await _reservationService.GetAvailableTablesAsync(date, startTime, endTime, guestCount);
            var games = await _reservationService.GetGamesWithAvailabilityAsync(date, startTime, endTime);

            return Ok(new
            {
                date,
                startTime,
                endTime,
                guestCount,
                availableTableCount = tables.Count,
                tables = tables.Select(t => new { t.Id, t.TableNumber, t.Capacity }),
                availableGameCount = games.Count(g => g.AvailableCopiesForSlot > 0),
                games = games.Select(g => new
                {
                    g.BoardGameId,
                    g.Title,
                    g.CategoryName,
                    g.MinPlayers,
                    g.MaxPlayers,
                    g.AvailableCopiesForSlot,
                    g.TotalCopies
                })
            });
        }

        // GET: api/Reservations
        [HttpGet]
        [Authorize]
        [ProducesResponseType(typeof(List<ReservationDto>), StatusCodes.Status200OK)]
        public async Task<ActionResult<List<ReservationDto>>> GetAll()
        {
            var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
            var isEmployee = User.IsInRole("Employee");

            var query = _context.Reservations
                .AsNoTracking()
                .Include(r => r.User)
                .Include(r => r.CafeTable)
                .Include(r => r.ReservationGames)
                    .ThenInclude(rg => rg.BoardGame)
                .AsQueryable();

            if (!isEmployee)
                query = query.Where(r => r.UserId == userId);

            var list = await query
                .OrderByDescending(r => r.ReservationDate)
                .ThenByDescending(r => r.StartTime)
                .ToListAsync();

            return Ok(list.Select(MapToDto).ToList());
        }

        // GET: api/Reservations/5
        [HttpGet("{id:int}")]
        [Authorize]
        [ProducesResponseType(typeof(ReservationDto), StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status403Forbidden)]
        [ProducesResponseType(StatusCodes.Status404NotFound)]
        public async Task<ActionResult<ReservationDto>> GetById(int id)
        {
            var reservation = await _context.Reservations
                .AsNoTracking()
                .Include(r => r.User)
                .Include(r => r.CafeTable)
                .Include(r => r.ReservationGames)
                    .ThenInclude(rg => rg.BoardGame)
                .FirstOrDefaultAsync(r => r.Id == id);

            if (reservation == null)
                return NotFound(new { message = $"ID={id} olan rezervasyon bulunamadı." });

            var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (!User.IsInRole("Employee") && reservation.UserId != userId)
                return Forbid();

            return Ok(MapToDto(reservation));
        }

        // POST: api/Reservations
        [HttpPost]
        [Authorize]
        [ProducesResponseType(typeof(ReservationDto), StatusCodes.Status201Created)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        public async Task<ActionResult<ReservationDto>> Create([FromBody] CreateReservationApiDto dto)
        {
            var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
            if (string.IsNullOrEmpty(userId))
                return Unauthorized();

            var request = new CreateReservationRequest(
                ReservationDate: dto.ReservationDate,
                StartTime: dto.StartTime,
                EndTime: dto.EndTime,
                GuestCount: dto.GuestCount,
                CafeTableId: dto.CafeTableId,
                Notes: dto.Notes,
                Games: dto.Games.Select(g => new SelectedGameRequest(g.BoardGameId, g.Quantity)).ToList()
            );

            var result = await _reservationService.CreateReservationAsync(userId, request);
            if (!result.Success || result.Reservation == null)
                return BadRequest(new { message = result.ErrorMessage ?? "Rezervasyon oluşturulamadı." });

            var created = await _context.Reservations
                .AsNoTracking()
                .Include(r => r.User)
                .Include(r => r.CafeTable)
                .Include(r => r.ReservationGames)
                    .ThenInclude(rg => rg.BoardGame)
                .FirstAsync(r => r.Id == result.Reservation.Id);

            var createdDto = MapToDto(created);
            return CreatedAtAction(nameof(GetById), new { id = createdDto.Id }, createdDto);
        }

        // PUT: api/Reservations/5
        [HttpPut("{id:int}")]
        [Authorize]
        [ProducesResponseType(typeof(ReservationDto), StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status403Forbidden)]
        [ProducesResponseType(StatusCodes.Status404NotFound)]
        public async Task<ActionResult<ReservationDto>> Update(int id, [FromBody] UpdateReservationApiDto dto)
        {
            var reservation = await _context.Reservations
                .Include(r => r.User)
                .Include(r => r.CafeTable)
                .Include(r => r.ReservationGames)
                    .ThenInclude(rg => rg.BoardGame)
                .FirstOrDefaultAsync(r => r.Id == id);

            if (reservation == null)
                return NotFound(new { message = $"ID={id} olan rezervasyon bulunamadı." });

            var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
            var isEmployee = User.IsInRole("Employee");

            if (!isEmployee && reservation.UserId != userId)
                return Forbid();

            if (dto.Status.HasValue)
            {
                if (!isEmployee && dto.Status.Value != ReservationStatus.Cancelled)
                    return Forbid();

                reservation.Status = dto.Status.Value;
            }

            if (dto.Notes != null)
                reservation.Notes = dto.Notes.Trim();

            await _context.SaveChangesAsync();
            return Ok(MapToDto(reservation));
        }

        // DELETE: api/Reservations/5
        [HttpDelete("{id:int}")]
        [Authorize]
        [ProducesResponseType(StatusCodes.Status200OK)]
        [ProducesResponseType(StatusCodes.Status400BadRequest)]
        [ProducesResponseType(StatusCodes.Status403Forbidden)]
        [ProducesResponseType(StatusCodes.Status404NotFound)]
        public async Task<IActionResult> Delete(int id)
        {
            var reservation = await _context.Reservations.FirstOrDefaultAsync(r => r.Id == id);
            if (reservation == null)
                return NotFound(new { message = $"ID={id} olan rezervasyon bulunamadı." });

            var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
            var isEmployee = User.IsInRole("Employee");

            if (!isEmployee && reservation.UserId != userId)
                return Forbid();

            if (isEmployee)
            {
                _context.Reservations.Remove(reservation);
                await _context.SaveChangesAsync();
                return Ok(new { message = $"Rezervasyon #{id} kalıcı olarak silindi." });
            }

            var cancelResult = await _reservationService.CancelReservationAsync(id, userId!);
            if (!cancelResult.Success)
                return BadRequest(new { message = cancelResult.ErrorMessage });

            return Ok(new { message = $"Rezervasyon #{id} iptal edildi." });
        }

        private static ReservationDto MapToDto(Models.Reservation r) => new(
            r.Id,
            r.UserId,
            r.User?.FullName,
            r.CafeTableId,
            r.CafeTable?.TableNumber ?? 0,
            r.CafeTable?.Capacity ?? 0,
            r.ReservationDate,
            r.StartTime,
            r.EndTime,
            r.GuestCount,
            r.Status.ToString(),
            r.Notes,
            r.ReservationGames.Select(rg => new ReservationGameItemDto(
                rg.BoardGameId,
                rg.BoardGame?.Title ?? string.Empty,
                rg.Quantity
            )).ToList()
        );
    }
}
