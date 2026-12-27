using Michelangelo_s_Board_Game_Cafe.Models;
using Michelangelo_s_Board_Game_Cafe.Services.Wikipedia;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace Michelangelo_s_Board_Game_Cafe.Data
{
    public static class DbInitializer
    {
        public static async Task SeedAsync(IServiceProvider serviceProvider)
        {
            using var scope = serviceProvider.CreateScope();

            var roleManager = scope.ServiceProvider.GetRequiredService<RoleManager<IdentityRole>>();
            var userManager = scope.ServiceProvider.GetRequiredService<UserManager<AppUser>>();
            var dbContext = scope.ServiceProvider.GetRequiredService<CafeDbContext>();
            var wikiService = scope.ServiceProvider.GetRequiredService<IWikipediaService>();

            string[] roles = ["Member", "Employee"];
            foreach (var role in roles)
            {
                if (!await roleManager.RoleExistsAsync(role))
                {
                    await roleManager.CreateAsync(new IdentityRole(role));
                }
            }

            var logger = scope.ServiceProvider
                .GetRequiredService<ILoggerFactory>()
                .CreateLogger("DbInitializer");

            var adminEmail = Environment.GetEnvironmentVariable("ADMIN_EMAIL");
            var adminPassword = Environment.GetEnvironmentVariable("ADMIN_PASSWORD");
            var adminFullName = Environment.GetEnvironmentVariable("ADMIN_FULLNAME") ?? "Gamemaster Admin";

            if (string.IsNullOrWhiteSpace(adminEmail) || string.IsNullOrWhiteSpace(adminPassword))
            {
                logger.LogWarning("ADMIN_EMAIL veya ADMIN_PASSWORD tanımlı değil; varsayılan yönetici hesabı oluşturulmadı.");
            }
            else if (await userManager.FindByEmailAsync(adminEmail) == null)
            {
                var adminUser = new AppUser
                {
                    UserName = adminEmail,
                    Email = adminEmail,
                    FullName = adminFullName
                };

                var result = await userManager.CreateAsync(adminUser, adminPassword);
                if (result.Succeeded)
                {
                    await userManager.AddToRoleAsync(adminUser, "Employee");
                }
                else
                {
                    logger.LogWarning("Yönetici hesabı oluşturulamadı: {Errors}",
                        string.Join(", ", result.Errors.Select(e => e.Description)));
                }
            }

            if (!await dbContext.Categories.AnyAsync())
            {
                dbContext.Categories.AddRange(
                    new Category
                    {
                        Name = "Strateji",
                        Description = "Taktik ve derin düşünme gerektiren kutu oyunları."
                    },
                    new Category
                    {
                        Name = "Parti & Eğlence",
                        Description = "Kalabalık gruplar için hızlı ve eğlenceli oyunlar."
                    },
                    new Category
                    {
                        Name = "Dedektiflik & Gizem",
                        Description = "İpuçlarını birleştirip gizemi çözmeye dayalı oyunlar."
                    },
                    new Category
                    {
                        Name = "Aile",
                        Description = "Her yaştan oyuncunun keyifle oynayabileceği oyunlar."
                    }
                );
                await dbContext.SaveChangesAsync();
            }

            if (!await dbContext.CafeTables.AnyAsync())
            {
                dbContext.CafeTables.AddRange(
                    new CafeTable { TableNumber = 1, Capacity = 4, IsActive = true },
                    new CafeTable { TableNumber = 2, Capacity = 4, IsActive = true },
                    new CafeTable { TableNumber = 3, Capacity = 6, IsActive = true },
                    new CafeTable { TableNumber = 4, Capacity = 8, IsActive = true }
                );
                await dbContext.SaveChangesAsync();
            }

            if (await dbContext.BoardGames.AnyAsync())
                return;

            var categoriesByName = await dbContext.Categories
                .ToDictionaryAsync(c => c.Name, c => c.Id);

            var seedGames = new (string Title, string CategoryName, int Copies, int FallbackMin, int FallbackMax, int FallbackMinutes)[]
            {
                ("Catan",          "Strateji",             3, 3, 4, 90),
                ("Codenames",      "Parti & Eğlence",      2, 4, 8, 20),
                ("Cluedo",         "Dedektiflik & Gizem",  2, 2, 6, 45),
                ("Ticket to Ride", "Aile",                 3, 2, 5, 60),
                ("Dixit",          "Parti & Eğlence",      3, 3, 8, 30),
                ("Azul",           "Strateji",             2, 2, 4, 45),
                ("Carcassonne",    "Strateji",             2, 2, 5, 45),
                ("Pandemic",       "Strateji",             2, 2, 4, 45),
                ("Mysterium",      "Dedektiflik & Gizem",  2, 2, 7, 45)
            };

            foreach (var item in seedGames)
            {
                if (!categoriesByName.TryGetValue(item.CategoryName, out var categoryId))
                    continue;

                var game = new BoardGame
                {
                    Title = item.Title,
                    CategoryId = categoryId,
                    TotalCopies = item.Copies,
                    AvailableCopies = item.Copies,
                    MinPlayers = item.FallbackMin,
                    MaxPlayers = item.FallbackMax,
                    PlayTimeMinutes = item.FallbackMinutes
                };

                await wikiService.EnrichBoardGameAsync(game, overwriteExisting: true);
                dbContext.BoardGames.Add(game);
            }

            await dbContext.SaveChangesAsync();
        }
    }
}
