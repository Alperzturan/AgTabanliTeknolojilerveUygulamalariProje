using Michelangelo_s_Board_Game_Cafe.Data;
using Michelangelo_s_Board_Game_Cafe.Models;
using Microsoft.EntityFrameworkCore;

namespace Michelangelo_s_Board_Game_Cafe.Services.Reservation
{
    public class ReservationService : IReservationService
    {
        private readonly CafeDbContext _context;

        private static readonly TimeSpan OpenTime = new(10, 0, 0);
        private static readonly TimeSpan CloseTime = new(23, 30, 0);

        public ReservationService(CafeDbContext context)
        {
            _context = context;
        }

        public async Task<List<CafeTable>> GetAvailableTablesAsync(
            DateOnly date,
            TimeSpan startTime,
            TimeSpan endTime,
            int guestCount,
            CancellationToken ct = default)
        {
            if (ValidateSlot(date, startTime, endTime, guestCount) != null)
                return new List<CafeTable>();

            var busyTableIds = await _context.Reservations
                .AsNoTracking()
                .Where(r => r.ReservationDate == date
                         && (r.Status == ReservationStatus.Pending || r.Status == ReservationStatus.Approved)
                         && r.StartTime < endTime
                         && r.EndTime > startTime)
                .Select(r => r.CafeTableId)
                .Distinct()
                .ToListAsync(ct);

            return await _context.CafeTables
                .AsNoTracking()
                .Where(t => t.IsActive
                         && t.Capacity >= guestCount
                         && !busyTableIds.Contains(t.Id))
                .OrderBy(t => t.Capacity)
                .ThenBy(t => t.TableNumber)
                .ToListAsync(ct);
        }

        public async Task<List<GameAvailabilityDto>> GetGamesWithAvailabilityAsync(
            DateOnly date,
            TimeSpan startTime,
            TimeSpan endTime,
            CancellationToken ct = default)
        {
            var reservedQuantities = await GetReservedGameQuantitiesAsync(date, startTime, endTime, ct);

            var games = await _context.BoardGames
                .AsNoTracking()
                .Include(g => g.Category)
                .OrderBy(g => g.Title)
                .ToListAsync(ct);

            return games.Select(g =>
            {
                reservedQuantities.TryGetValue(g.Id, out var reserved);
                var availableForSlot = Math.Max(0, g.TotalCopies - reserved);

                return new GameAvailabilityDto(
                    BoardGameId: g.Id,
                    Title: g.Title,
                    CategoryName: g.Category?.Name,
                    ImageUrl: g.ImageUrl,
                    MinPlayers: g.MinPlayers,
                    MaxPlayers: g.MaxPlayers,
                    PlayTimeMinutes: g.PlayTimeMinutes,
                    TotalCopies: g.TotalCopies,
                    ReservedCopies: reserved,
                    AvailableCopiesForSlot: availableForSlot
                );
            }).ToList();
        }

        public async Task<ReservationResult> CreateReservationAsync(
            string userId,
            CreateReservationRequest request,
            CancellationToken ct = default)
        {
            var slotError = ValidateSlot(request.ReservationDate, request.StartTime, request.EndTime, request.GuestCount);
            if (slotError != null)
                return new ReservationResult(false, slotError);

            var table = await _context.CafeTables
                .AsNoTracking()
                .FirstOrDefaultAsync(t => t.Id == request.CafeTableId, ct);

            if (table == null || !table.IsActive)
                return new ReservationResult(false, "Seçilen masa bulunamadı veya şu an aktif değil.");

            if (table.Capacity < request.GuestCount)
                return new ReservationResult(false, $"Seçilen Masa {table.TableNumber} en fazla {table.Capacity} kişiliktir.");

            var hasTableConflict = await _context.Reservations
                .AsNoTracking()
                .AnyAsync(r => r.CafeTableId == request.CafeTableId
                            && r.ReservationDate == request.ReservationDate
                            && (r.Status == ReservationStatus.Pending || r.Status == ReservationStatus.Approved)
                            && r.StartTime < request.EndTime
                            && r.EndTime > request.StartTime, ct);

            if (hasTableConflict)
                return new ReservationResult(false, $"Masa {table.TableNumber} seçilen tarih ve saat aralığında doludur.");

            var normalizedGames = (request.Games ?? new List<SelectedGameRequest>())
                .Where(g => g.Quantity > 0)
                .GroupBy(g => g.BoardGameId)
                .Select(grp => new { BoardGameId = grp.Key, Quantity = grp.Sum(x => x.Quantity) })
                .ToList();

            var reservationGames = new List<ReservationGame>();

            if (normalizedGames.Count > 0)
            {
                var gameIds = normalizedGames.Select(g => g.BoardGameId).ToList();
                var dbGames = await _context.BoardGames
                    .AsNoTracking()
                    .Where(g => gameIds.Contains(g.Id))
                    .ToDictionaryAsync(g => g.Id, ct);

                var reservedInSlot = await GetReservedGameQuantitiesAsync(
                    request.ReservationDate, request.StartTime, request.EndTime, ct);

                foreach (var item in normalizedGames)
                {
                    if (!dbGames.TryGetValue(item.BoardGameId, out var game))
                        return new ReservationResult(false, "Seçilen oyunlardan biri katalogda bulunamadı.");

                    reservedInSlot.TryGetValue(item.BoardGameId, out var alreadyReserved);
                    var remaining = game.TotalCopies - alreadyReserved;

                    if (item.Quantity > remaining)
                    {
                        return new ReservationResult(
                            false,
                            $"\"{game.Title}\" oyunu için seçilen saatte yeterli kopya yok (Müsait: {Math.Max(0, remaining)}, İstenen: {item.Quantity}).");
                    }

                    reservationGames.Add(new ReservationGame
                    {
                        BoardGameId = item.BoardGameId,
                        Quantity = item.Quantity
                    });
                }
            }

            var reservation = new Models.Reservation
            {
                UserId = userId,
                CafeTableId = request.CafeTableId,
                ReservationDate = request.ReservationDate,
                StartTime = request.StartTime,
                EndTime = request.EndTime,
                GuestCount = request.GuestCount,
                Status = ReservationStatus.Pending,
                Notes = string.IsNullOrWhiteSpace(request.Notes) ? null : request.Notes.Trim(),
                ReservationGames = reservationGames
            };

            _context.Reservations.Add(reservation);
            await _context.SaveChangesAsync(ct);

            return new ReservationResult(true, Reservation: reservation);
        }

        public async Task<List<Models.Reservation>> GetUserReservationsAsync(
            string userId,
            CancellationToken ct = default)
        {
            return await _context.Reservations
                .AsNoTracking()
                .Where(r => r.UserId == userId)
                .Include(r => r.CafeTable)
                .Include(r => r.ReservationGames)
                    .ThenInclude(rg => rg.BoardGame)
                .OrderByDescending(r => r.ReservationDate)
                .ThenByDescending(r => r.StartTime)
                .ToListAsync(ct);
        }

        public async Task<ReservationResult> CancelReservationAsync(
            int reservationId,
            string userId,
            CancellationToken ct = default)
        {
            var reservation = await _context.Reservations
                .FirstOrDefaultAsync(r => r.Id == reservationId && r.UserId == userId, ct);

            if (reservation == null)
                return new ReservationResult(false, "Rezervasyon bulunamadı.");

            if (reservation.Status == ReservationStatus.Cancelled || reservation.Status == ReservationStatus.Completed)
                return new ReservationResult(false, "Bu rezervasyon artık iptal edilemez.");

            var today = DateOnly.FromDateTime(DateTime.Now);
            if (reservation.ReservationDate < today ||
                (reservation.ReservationDate == today && reservation.StartTime <= DateTime.Now.TimeOfDay))
            {
                return new ReservationResult(false, "Başlamış veya geçmiş tarihli rezervasyonlar iptal edilemez.");
            }

            reservation.Status = ReservationStatus.Cancelled;
            await _context.SaveChangesAsync(ct);

            return new ReservationResult(true, Reservation: reservation);
        }

        private async Task<Dictionary<int, int>> GetReservedGameQuantitiesAsync(
            DateOnly date,
            TimeSpan startTime,
            TimeSpan endTime,
            CancellationToken ct)
        {
            return await _context.ReservationGames
                .AsNoTracking()
                .Where(rg => rg.Reservation != null
                          && rg.Reservation.ReservationDate == date
                          && (rg.Reservation.Status == ReservationStatus.Pending
                           || rg.Reservation.Status == ReservationStatus.Approved)
                          && rg.Reservation.StartTime < endTime
                          && rg.Reservation.EndTime > startTime)
                .GroupBy(rg => rg.BoardGameId)
                .Select(g => new { BoardGameId = g.Key, Total = g.Sum(x => x.Quantity) })
                .ToDictionaryAsync(x => x.BoardGameId, x => x.Total, ct);
        }

        private static string? ValidateSlot(DateOnly date, TimeSpan startTime, TimeSpan endTime, int guestCount)
        {
            if (guestCount < 1)
                return "Kişi sayısı en az 1 olmalıdır.";

            var now = DateTime.Now;
            var today = DateOnly.FromDateTime(now);

            if (date < today)
                return "Geçmiş bir tarihe rezervasyon yapılamaz.";

            if (date == today && startTime <= now.TimeOfDay)
                return "Geçmiş bir saate rezervasyon yapılamaz.";

            if (startTime >= endTime)
                return "Bitiş saati başlangıç saatinden sonra olmalıdır.";

            if (startTime < OpenTime || endTime > CloseTime)
                return "Rezervasyon saatleri kafenin çalışma saatleri (10:00 - 23:30) içinde olmalıdır.";

            return null;
        }
    }
}
