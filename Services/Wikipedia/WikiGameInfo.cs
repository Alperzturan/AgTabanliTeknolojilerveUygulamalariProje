namespace Michelangelo_s_Board_Game_Cafe.Services.Wikipedia
{
    public class WikiGameInfo
    {
        public string WikiPageId { get; set; } = string.Empty;
        public string? Title { get; set; }
        public string? Description { get; set; }
        public string? ImageUrl { get; set; }
        public int? MinPlayers { get; set; }
        public int? MaxPlayers { get; set; }
        public int? PlayTimeMinutes { get; set; }
    }
}
