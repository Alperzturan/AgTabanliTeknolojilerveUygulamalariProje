using Michelangelo_s_Board_Game_Cafe.Models;
using Michelangelo_s_Board_Game_Cafe.Services.Reservation;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;

namespace Michelangelo_s_Board_Game_Cafe.Pages
{
    [Authorize]
    public class RezervasyonlarimModel : PageModel
    {
        private readonly IReservationService _reservationService;
        private readonly UserManager<AppUser> _userManager;

        public RezervasyonlarimModel(
            IReservationService reservationService,
            UserManager<AppUser> userManager)
        {
            _reservationService = reservationService;
            _userManager = userManager;
        }

        public List<Models.Reservation> Reservations { get; set; } = new();

        [TempData]
        public string? StatusMessage { get; set; }

        public async Task<IActionResult> OnGetAsync()
        {
            var userId = _userManager.GetUserId(User);
            if (string.IsNullOrEmpty(userId))
                return Challenge();

            Reservations = await _reservationService.GetUserReservationsAsync(userId);
            return Page();
        }

        public async Task<IActionResult> OnPostCancelAsync(int id)
        {
            var userId = _userManager.GetUserId(User);
            if (string.IsNullOrEmpty(userId))
                return Challenge();

            var result = await _reservationService.CancelReservationAsync(id, userId);
            StatusMessage = result.Success
                ? "Rezervasyonunuz iptal edildi."
                : result.ErrorMessage;

            return RedirectToPage();
        }
    }
}
