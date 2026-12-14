using Michelangelo_s_Board_Game_Cafe.Data;
using Michelangelo_s_Board_Game_Cafe.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc.RazorPages;
using Microsoft.EntityFrameworkCore;

namespace Michelangelo_s_Board_Game_Cafe.Pages
{
    [Authorize(Roles = "Employee")]
    public class YonetimPaneliModel : PageModel
    {
        private readonly CafeDbContext _context;

        public YonetimPaneliModel(CafeDbContext context)
        {
            _context = context;
        }

        public List<Category> Categories { get; set; } = new();
        public List<CafeTable> Tables { get; set; } = new();

        public async Task OnGetAsync()
        {
            Categories = await _context.Categories
                .AsNoTracking()
                .OrderBy(c => c.Name)
                .ToListAsync();

            Tables = await _context.CafeTables
                .AsNoTracking()
                .OrderBy(t => t.TableNumber)
                .ToListAsync();
        }
    }
}
