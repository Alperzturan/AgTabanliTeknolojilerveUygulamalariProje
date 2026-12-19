using System.ComponentModel.DataAnnotations;

namespace Michelangelo_s_Board_Game_Cafe.Models.Dtos
{
    public record CafeTableDto(
        int Id,
        int TableNumber,
        int Capacity,
        bool IsActive
    );

    public class CreateCafeTableDto
    {
        [Range(1, 100, ErrorMessage = "Masa numarası 1-100 arasında olmalıdır.")]
        public int TableNumber { get; set; }

        [Range(2, 20, ErrorMessage = "Kapasite 2-20 kişi arasında olmalıdır.")]
        public int Capacity { get; set; } = 4;
    }

    public class UpdateCafeTableDto
    {
        [Range(2, 20, ErrorMessage = "Kapasite 2-20 kişi arasında olmalıdır.")]
        public int Capacity { get; set; }

        public bool? IsActive { get; set; }
    }
}
