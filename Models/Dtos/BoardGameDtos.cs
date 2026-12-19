using System.ComponentModel.DataAnnotations;

namespace Michelangelo_s_Board_Game_Cafe.Models.Dtos
{
    public record BoardGameDto(
        int Id,
        string Title,
        string? Description,
        string? ImageUrl,
        string? WikiPageId,
        int MinPlayers,
        int MaxPlayers,
        int PlayTimeMinutes,
        int TotalCopies,
        int AvailableCopies,
        int CategoryId,
        string? CategoryName
    );

    public class CreateBoardGameDto
    {
        [Required(ErrorMessage = "Oyun adı zorunludur.")]
        [MaxLength(150)]
        public string Title { get; set; } = string.Empty;

        public string? Description { get; set; }
        public string? ImageUrl { get; set; }
        public string? WikiPageId { get; set; }

        [Range(1, 50)]
        public int MinPlayers { get; set; } = 1;

        [Range(1, 50)]
        public int MaxPlayers { get; set; } = 4;

        [Range(5, 600)]
        public int PlayTimeMinutes { get; set; } = 45;

        [Range(0, 100)]
        public int TotalCopies { get; set; } = 1;

        [Range(0, 100)]
        public int AvailableCopies { get; set; } = 1;

        [Required]
        public int CategoryId { get; set; }
    }

    public class UpdateBoardGameDto : CreateBoardGameDto { }

    public class ImportWikiBoardGameDto
    {
        [Required(ErrorMessage = "Oyun adı zorunludur.")]
        [MaxLength(150)]
        public string Title { get; set; } = string.Empty;

        [Required]
        public int CategoryId { get; set; }

        [Range(1, 50, ErrorMessage = "Başlangıç kopya adedi 1-50 arasında olmalıdır.")]
        public int TotalCopies { get; set; } = 2;
    }
}
