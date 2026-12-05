using Michelangelo_s_Board_Game_Cafe.Models;

namespace Michelangelo_s_Board_Game_Cafe.Services.Wikipedia
{
    public interface IWikipediaService
    {
        Task<WikiGameInfo?> GetGameInfoAsync(string gameTitle, CancellationToken ct = default);
        Task<bool> EnrichBoardGameAsync(BoardGame game, bool overwriteExisting = false, CancellationToken ct = default);
    }
}
