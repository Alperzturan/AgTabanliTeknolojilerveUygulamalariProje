using System.ComponentModel.DataAnnotations;

namespace Michelangelo_s_Board_Game_Cafe.Models.Dtos
{
    public record ReservationGameItemDto(
        int BoardGameId,
        string GameTitle,
        int Quantity
    );

    public record ReservationDto(
        int Id,
        string UserId,
        string? UserFullName,
        int CafeTableId,
        int TableNumber,
        int TableCapacity,
        DateOnly ReservationDate,
        TimeSpan StartTime,
        TimeSpan EndTime,
        int GuestCount,
        string Status,
        string? Notes,
        List<ReservationGameItemDto> Games
    );

    public class CreateReservationApiDto
    {
        [Required]
        public DateOnly ReservationDate { get; set; }

        [Required]
        public TimeSpan StartTime { get; set; }

        [Required]
        public TimeSpan EndTime { get; set; }

        [Range(1, 20)]
        public int GuestCount { get; set; } = 2;

        [Required]
        public int CafeTableId { get; set; }

        [MaxLength(500)]
        public string? Notes { get; set; }

        public List<ReservationGameInputDto> Games { get; set; } = new();
    }

    public class ReservationGameInputDto
    {
        public int BoardGameId { get; set; }

        [Range(1, 20)]
        public int Quantity { get; set; } = 1;
    }

    public class UpdateReservationApiDto
    {
        public ReservationStatus? Status { get; set; }

        [MaxLength(500)]
        public string? Notes { get; set; }
    }
}
