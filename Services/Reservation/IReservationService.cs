using Michelangelo_s_Board_Game_Cafe.Models;

namespace Michelangelo_s_Board_Game_Cafe.Services.Reservation
{
    public interface IReservationService
    {
        Task<List<CafeTable>> GetAvailableTablesAsync(
            DateOnly date,
            TimeSpan startTime,
            TimeSpan endTime,
            int guestCount,
            CancellationToken ct = default);

        Task<List<GameAvailabilityDto>> GetGamesWithAvailabilityAsync(
            DateOnly date,
            TimeSpan startTime,
            TimeSpan endTime,
            CancellationToken ct = default);

        Task<ReservationResult> CreateReservationAsync(
            string userId,
            CreateReservationRequest request,
            CancellationToken ct = default);

        Task<List<Models.Reservation>> GetUserReservationsAsync(
            string userId,
            CancellationToken ct = default);

        Task<ReservationResult> CancelReservationAsync(
            int reservationId,
            string userId,
            CancellationToken ct = default);
    }
}
