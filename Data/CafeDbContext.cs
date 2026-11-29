using Microsoft.EntityFrameworkCore;
using Michelangelo_s_Board_Game_Cafe.Models;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;


namespace Michelangelo_s_Board_Game_Cafe.Data
{
    public class CafeDbContext : IdentityDbContext<AppUser>
    {

        public CafeDbContext(DbContextOptions<CafeDbContext> options)
         : base(options)
        {
        }

        public DbSet<Category> Categories { get; set; } = default!;
        public DbSet<BoardGame> BoardGames { get; set; } = default!;
        public DbSet<CafeTable> CafeTables { get; set; } = default!;
        public DbSet<Reservation> Reservations { get; set; } = default!;
        public DbSet<ReservationGame> ReservationGames { get; set; } = default!;



        protected override void OnModelCreating(ModelBuilder builder)
        {
            base.OnModelCreating(builder);
        }


    }
}

