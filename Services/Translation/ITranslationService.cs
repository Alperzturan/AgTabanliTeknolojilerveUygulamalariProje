namespace Michelangelo_s_Board_Game_Cafe.Services.Translation
{
    public interface ITranslationService
    {
        Task<string?> TranslateAsync(string text, string fromLang = "en", string toLang = "tr", CancellationToken ct = default);
    }
}
