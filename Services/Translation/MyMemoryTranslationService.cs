using System.Text;
using System.Text.Json;

namespace Michelangelo_s_Board_Game_Cafe.Services.Translation
{
    public class MyMemoryTranslationService : ITranslationService
    {
        private readonly HttpClient _httpClient;
        private readonly ILogger<MyMemoryTranslationService> _logger;

        public MyMemoryTranslationService(HttpClient httpClient, ILogger<MyMemoryTranslationService> logger)
        {
            _httpClient = httpClient;
            _logger = logger;
        }

        public async Task<string?> TranslateAsync(
            string text,
            string fromLang = "en",
            string toLang = "tr",
            CancellationToken ct = default)
        {
            if (string.IsNullOrWhiteSpace(text))
                return null;

            var chunks = SplitIntoChunks(text, maxLength: 450, maxChunks: 2);
            if (chunks.Count == 0)
                return null;

            var sb = new StringBuilder();
            foreach (var chunk in chunks)
            {
                var translatedChunk = await TranslateChunkAsync(chunk, fromLang, toLang, ct);
                if (string.IsNullOrWhiteSpace(translatedChunk))
                    return sb.Length > 0 ? sb.ToString().Trim() : null;

                if (sb.Length > 0)
                    sb.Append(' ');

                sb.Append(translatedChunk.Trim());
            }

            return sb.ToString().Trim();
        }

        private async Task<string?> TranslateChunkAsync(
            string text,
            string fromLang,
            string toLang,
            CancellationToken ct)
        {
            try
            {
                var langPair = $"{Uri.EscapeDataString(fromLang)}|{Uri.EscapeDataString(toLang)}";
                var url = $"https://api.mymemory.translated.net/get?q={Uri.EscapeDataString(text)}&langpair={langPair}";
                using var response = await _httpClient.GetAsync(url, ct);

                if (!response.IsSuccessStatusCode)
                    return null;

                await using var stream = await response.Content.ReadAsStreamAsync(ct);
                using var doc = await JsonDocument.ParseAsync(stream, cancellationToken: ct);

                if (doc.RootElement.TryGetProperty("responseStatus", out var statusEl) &&
                    statusEl.ValueKind == JsonValueKind.Number &&
                    statusEl.GetInt32() != 200)
                {
                    return null;
                }

                if (doc.RootElement.TryGetProperty("responseData", out var dataEl) &&
                    dataEl.TryGetProperty("translatedText", out var textEl))
                {
                    var result = textEl.GetString();
                    if (!string.IsNullOrWhiteSpace(result) &&
                        !result.StartsWith("MYMEMORY WARNING", StringComparison.OrdinalIgnoreCase))
                    {
                        return result;
                    }
                }
            }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "MyMemory çevirisi başarısız oldu.");
            }

            return null;
        }

        private static List<string> SplitIntoChunks(string text, int maxLength, int maxChunks)
        {
            var chunks = new List<string>();
            var remaining = text.Trim();

            while (!string.IsNullOrWhiteSpace(remaining) && chunks.Count < maxChunks)
            {
                if (remaining.Length <= maxLength)
                {
                    chunks.Add(remaining);
                    break;
                }

                int splitAt = remaining.LastIndexOfAny(['.', '!', '?'], maxLength - 1);
                if (splitAt > maxLength / 3)
                {
                    splitAt += 1;
                }
                else
                {
                    splitAt = remaining.LastIndexOf(' ', maxLength - 1);
                    if (splitAt <= 0)
                        splitAt = maxLength;
                }

                chunks.Add(remaining[..splitAt].Trim());
                remaining = remaining[splitAt..].Trim();
            }

            return chunks;
        }
    }
}
