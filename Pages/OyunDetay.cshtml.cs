using Michelangelo_s_Board_Game_Cafe.Data;
using Michelangelo_s_Board_Game_Cafe.Models;
using Michelangelo_s_Board_Game_Cafe.Services.Wikipedia;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.RazorPages;
using Microsoft.EntityFrameworkCore;

namespace Michelangelo_s_Board_Game_Cafe.Pages
{
    public class OyunDetayModel : PageModel
    {
        private readonly CafeDbContext _context;
        private readonly IWikipediaService _wikipediaService;

        public OyunDetayModel(CafeDbContext context, IWikipediaService wikipediaService)
        {
            _context = context;
            _wikipediaService = wikipediaService;
        }

        public BoardGame? BoardGame { get; set; }

        [TempData]
        public string? StatusMessage { get; set; }

        public async Task<IActionResult> OnGetAsync(int? id)
        {
            if (id == null)
            {
                return NotFound();
            }

            BoardGame = await _context.BoardGames
                .Include(b => b.Category)
                .FirstOrDefaultAsync(m => m.Id == id);

            if (BoardGame == null)
            {
                return NotFound();
            }

            if (string.IsNullOrWhiteSpace(BoardGame.WikiPageId))
            {
                if (await _wikipediaService.EnrichBoardGameAsync(BoardGame, overwriteExisting: false))
                {
                    await _context.SaveChangesAsync();
                }
            }

            return Page();
        }

        public async Task<IActionResult> OnPostSyncWikiAsync(int id)
        {
            if (!User.IsInRole("Employee"))
            {
                return Forbid();
            }

            var game = await _context.BoardGames.FirstOrDefaultAsync(g => g.Id == id);
            if (game == null)
            {
                return NotFound();
            }

            var updated = await _wikipediaService.EnrichBoardGameAsync(game, overwriteExisting: true);
            if (updated)
            {
                await _context.SaveChangesAsync();
                StatusMessage = "Oyun bilgileri Wikipedia/Wikidata üzerinden güncellendi.";
            }
            else
            {
                StatusMessage = "Wikipedia üzerinde bu oyunla eşleşen bir kayıt bulunamadı.";
            }

            return RedirectToPage(new { id });
        }
    }
}
