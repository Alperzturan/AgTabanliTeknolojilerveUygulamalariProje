
using Michelangelo_s_Board_Game_Cafe.Data;
using Michelangelo_s_Board_Game_Cafe.Models;
using Michelangelo_s_Board_Game_Cafe.Services.Reservation;
using Michelangelo_s_Board_Game_Cafe.Services.Translation;
using Michelangelo_s_Board_Game_Cafe.Services.Wikipedia;

using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

using dotenv.net;
DotEnv.Load(); 



var builder = WebApplication.CreateBuilder(args);

// Add services to the container.
builder.Services.AddRazorPages();
builder.Services.AddScoped<IReservationService, ReservationService>();

builder.Services.AddHttpClient<ITranslationService, MyMemoryTranslationService>(client =>
{
    client.Timeout = TimeSpan.FromSeconds(10);
});

builder.Services.AddHttpClient<IWikipediaService, WikipediaService>(client =>
{
    client.DefaultRequestHeaders.UserAgent.ParseAdd(
        "MichelangelosBoardGameCafe/1.0 (https://github.com/Alperzturan/AgTabanliTeknolojilerveUygulamalariProje)");
    client.Timeout = TimeSpan.FromSeconds(10);
});

//DB CONNECTION
var connectionString = Environment.GetEnvironmentVariable("DB_CONNECTION");

builder.Services.AddDbContext<CafeDbContext>(options =>
    options.UseNpgsql(connectionString));


//IDENTITY
builder.Services.AddIdentity<AppUser, IdentityRole>(options =>
{

    options.Password.RequireDigit = true;
    options.Password.RequiredLength = 6;
    options.Password.RequireNonAlphanumeric = false;
    options.Password.RequireUppercase = false;
    options.Password.RequireLowercase = false;

    options.User.RequireUniqueEmail = true;
})
.AddEntityFrameworkStores<CafeDbContext>()
.AddDefaultTokenProviders();

builder.Services.ConfigureApplicationCookie(options =>
{
    options.LoginPath = "/GirisYap";
});



var app = builder.Build();

// Configure the HTTP request pipeline.
if (!app.Environment.IsDevelopment())
{
    app.UseExceptionHandler("/Error");
    // The default HSTS value is 30 days. You may want to change this for production scenarios, see https://aka.ms/aspnetcore-hsts.
    app.UseHsts();
}

app.UseHttpsRedirection();

app.UseRouting();





app.UseAuthentication(); 
app.UseAuthorization();

app.MapStaticAssets();
app.MapRazorPages()
   .WithStaticAssets();

await DbInitializer.SeedAsync(app.Services);

app.Run();
