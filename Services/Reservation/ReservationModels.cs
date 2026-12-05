using Michelangelo_s_Board_Game_Cafe.Models;

namespace Michelangelo_s_Board_Game_Cafe.Services.Reservation
{
    public record GameAvailabilityDto(
        int BoardGameId,
        string Title,
        string? CategoryName,
        string? ImageUrl,
        int MinPlayers,
        int MaxPlayers,
        int PlayTimeMinutes,
        int TotalCopies,
        int ReservedCopies,
        int AvailableCopiesForSlot
    );

    public record SelectedGameRequest(int BoardGameId, int Quantity);

    public record CreateReservationRequest(
        DateOnly ReservationDate,
        TimeSpan StartTime,
        TimeSpan EndTime,
        int GuestCount,
        int CafeTableId,
        string? Notes,
        List<SelectedGameRequest> Games
    );

    public record ReservationResult(
        bool Success,
        string? ErrorMessage = null,
        Models.Reservation? Reservation = null
    );
}
