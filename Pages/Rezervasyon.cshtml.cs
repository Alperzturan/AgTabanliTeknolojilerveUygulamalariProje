using System.ComponentModel.DataAnnotations;
using Michelangelo_s_Board_Game_Cafe.Models;
using Michelangelo_s_Board_Game_Cafe.Services.Reservation;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace Michelangelo_s_Board_Game_Cafe.Pages
{
    [Authorize]
    public class RezervasyonModel : PageModel
    {
        private readonly IReservationService _reservationService;
        private readonly UserManager<AppUser> _userManager;

        public RezervasyonModel(
            IReservationService reservationService,
            UserManager<AppUser> userManager)
        {
            _reservationService = reservationService;
            _userManager = userManager;
        }

        [BindProperty(SupportsGet = true)]
        public ReservationInputModel Input { get; set; } = new();

        public List<CafeTable> AvailableTables { get; set; } = new();
        public List<GameAvailabilityDto> Games { get; set; } = new();

        [TempData]
        public string? StatusMessage { get; set; }

        public class ReservationInputModel
        {
            [Required(ErrorMessage = "Tarih seçimi zorunludur.")]
            [DataType(DataType.Date)]
            public DateOnly ReservationDate { get; set; } = DateOnly.FromDateTime(DateTime.Today.AddDays(1));

            [Required(ErrorMessage = "Başlangıç saati zorunludur.")]
            public TimeSpan StartTime { get; set; } = new(14, 0, 0);

            [Required(ErrorMessage = "Bitiş saati zorunludur.")]
            public TimeSpan EndTime { get; set; } = new(16, 0, 0);

            [Range(1, 20, ErrorMessage = "Kişi sayısı 1 ile 20 arasında olmalıdır.")]
            public int GuestCount { get; set; } = 2;

            [Required(ErrorMessage = "Lütfen müsait bir masa seçiniz.")]
            public int? CafeTableId { get; set; }

            [MaxLength(500, ErrorMessage = "Not en fazla 500 karakter olabilir.")]
            public string? Notes { get; set; }

            public Dictionary<int, int> SelectedGameQuantities { get; set; } = new();
        }

        public async Task OnGetAsync()
        {
            await LoadAvailabilityAsync();
        }

        public async Task<IActionResult> OnGetAvailabilityAsync(
            DateOnly reservationDate,
            TimeSpan startTime,
            TimeSpan endTime,
            int guestCount)
        {
            var tables = await _reservationService.GetAvailableTablesAsync(
                reservationDate, startTime, endTime, guestCount);

            var games = await _reservationService.GetGamesWithAvailabilityAsync(
                reservationDate, startTime, endTime);

            return new JsonResult(new
            {
                tables = tables.Select(t => new { t.Id, t.TableNumber, t.Capacity }),
                games
            });
        }

        public async Task<IActionResult> OnPostAsync()
        {
            if (!ModelState.IsValid || Input.CafeTableId is null)
            {
                if (Input.CafeTableId is null)
                    ModelState.AddModelError("Input.CafeTableId", "Lütfen müsait bir masa seçiniz.");

                await LoadAvailabilityAsync();
                return Page();
            }

            var userId = _userManager.GetUserId(User);
            if (string.IsNullOrEmpty(userId))
                return Challenge();

            var selectedGames = Input.SelectedGameQuantities
                .Where(kv => kv.Value > 0)
                .Select(kv => new SelectedGameRequest(kv.Key, kv.Value))
                .ToList();

            var request = new CreateReservationRequest(
                Input.ReservationDate,
                Input.StartTime,
                Input.EndTime,
                Input.GuestCount,
                Input.CafeTableId.Value,
                Input.Notes,
                selectedGames
            );

            var result = await _reservationService.CreateReservationAsync(userId, request);

            if (!result.Success)
            {
                ModelState.AddModelError(string.Empty, result.ErrorMessage ?? "Rezervasyon oluşturulamadı.");
                await LoadAvailabilityAsync();
                return Page();
            }

            StatusMessage = "Rezervasyonunuz oluşturuldu ve onay bekliyor.";
            return RedirectToPage("/Rezervasyonlarim");
        }

        private async Task LoadAvailabilityAsync()
        {
            AvailableTables = await _reservationService.GetAvailableTablesAsync(
                Input.ReservationDate, Input.StartTime, Input.EndTime, Input.GuestCount);

            Games = await _reservationService.GetGamesWithAvailabilityAsync(
                Input.ReservationDate, Input.StartTime, Input.EndTime);
        }
    }
}
