using System.Globalization;
using System.Text.Json;
using Michelangelo_s_Board_Game_Cafe.Models;
using Michelangelo_s_Board_Game_Cafe.Services.Translation;

namespace Michelangelo_s_Board_Game_Cafe.Services.Wikipedia
{
    public class WikipediaService : IWikipediaService
    {
        private static readonly string[] BoardGameHints =
        [
            "kutu oyunu", "masa oyunu", "kart oyunu", "strateji oyunu", "tahta oyunu", "kutu (masa)",
            "board game", "card game", "tabletop", "party game", "tile-based", "tile-laying", "deduction game"
        ];

        private readonly HttpClient _httpClient;
        private readonly ITranslationService _translationService;
        private readonly ILogger<WikipediaService> _logger;

        public WikipediaService(
            HttpClient httpClient,
            ITranslationService translationService,
            ILogger<WikipediaService> logger)
        {
            _httpClient = httpClient;
            _translationService = translationService;
            _logger = logger;
        }

        public async Task<WikiGameInfo?> GetGameInfoAsync(string gameTitle, CancellationToken ct = default)
        {
            if (string.IsNullOrWhiteSpace(gameTitle))
                return null;

            var trimmedTitle = gameTitle.Trim();

            var trResult = await TryFetchBoardGameAsync(
                "tr",
                trimmedTitle,
                [$"{trimmedTitle} (masa oyunu)", $"{trimmedTitle} (kutu oyunu)", trimmedTitle],
                "masa oyunu",
                ct);

            if (trResult != null)
            {
                if (string.IsNullOrWhiteSpace(trResult.Info.ImageUrl) && !string.IsNullOrWhiteSpace(trResult.EnWikiTitle))
                {
                    using var enSummary = await FetchSummaryJsonAsync("en", trResult.EnWikiTitle, ct);
                    if (enSummary != null)
                    {
                        trResult.Info.ImageUrl = ExtractImageUrl(enSummary.RootElement);
                    }
                }

                return trResult.Info;
            }

            var enResult = await TryFetchBoardGameAsync(
                "en",
                trimmedTitle,
                [$"{trimmedTitle} (board game)", trimmedTitle],
                "board game",
                ct);

            if (enResult == null)
                return null;

            if (!string.IsNullOrWhiteSpace(enResult.Info.Description))
            {
                var translated = await _translationService.TranslateAsync(enResult.Info.Description, "en", "tr", ct);
                if (!string.IsNullOrWhiteSpace(translated))
                {
                    enResult.Info.Description = translated;
                }
            }

            return enResult.Info;
        }

        public async Task<bool> EnrichBoardGameAsync(BoardGame game, bool overwriteExisting = false, CancellationToken ct = default)
        {
            var info = await GetGameInfoAsync(game.Title, ct);
            if (info == null)
                return false;

            game.WikiPageId = info.WikiPageId;

            if ((overwriteExisting || string.IsNullOrWhiteSpace(game.Description)) &&
                !string.IsNullOrWhiteSpace(info.Description))
            {
                game.Description = info.Description;
            }

            if ((overwriteExisting || string.IsNullOrWhiteSpace(game.ImageUrl)) &&
                !string.IsNullOrWhiteSpace(info.ImageUrl))
            {
                game.ImageUrl = info.ImageUrl;
            }

            if (info.MinPlayers is > 0 && (overwriteExisting || game.MinPlayers <= 0))
                game.MinPlayers = info.MinPlayers.Value;

            if (info.MaxPlayers is > 0 && (overwriteExisting || game.MaxPlayers <= 0))
                game.MaxPlayers = info.MaxPlayers.Value;

            if (info.PlayTimeMinutes is > 0 && (overwriteExisting || game.PlayTimeMinutes <= 0))
                game.PlayTimeMinutes = info.PlayTimeMinutes.Value;

            return true;
        }

        private async Task<FetchResult?> TryFetchBoardGameAsync(
            string lang,
            string title,
            IEnumerable<string> initialCandidates,
            string searchKeyword,
            CancellationToken ct)
        {
            var candidateTitles = new List<string>(initialCandidates);

            var searched = await SearchTitleAsync(lang, $"intitle:\"{title}\" {searchKeyword}", ct);
            if (!string.IsNullOrWhiteSpace(searched) &&
                !candidateTitles.Contains(searched, StringComparer.OrdinalIgnoreCase))
            {
                candidateTitles.Add(searched);
            }

            foreach (var candidate in candidateTitles)
            {
                using var summaryJson = await FetchSummaryJsonAsync(lang, candidate, ct);
                if (summaryJson == null)
                    continue;

                var root = summaryJson.RootElement;
                if (IsDisambiguation(root) || !LooksLikeBoardGame(root))
                    continue;

                if (!root.TryGetProperty("pageid", out var pageIdEl))
                    continue;

                var pageId = pageIdEl.GetInt64();
                var wikiPageValue = lang == "tr"
                    ? pageId.ToString(CultureInfo.InvariantCulture)
                    : $"https://{lang}.wikipedia.org/?curid={pageId}";

                var info = new WikiGameInfo
                {
                    WikiPageId = wikiPageValue,
                    Title = root.TryGetProperty("title", out var titleEl) ? titleEl.GetString() : title,
                    Description = root.TryGetProperty("extract", out var extractEl) ? extractEl.GetString() : null,
                    ImageUrl = ExtractImageUrl(root)
                };

                string? enWikiTitle = null;
                if (root.TryGetProperty("wikibase_item", out var qidEl))
                {
                    var qid = qidEl.GetString();
                    if (!string.IsNullOrWhiteSpace(qid))
                    {
                        enWikiTitle = await PopulateFromWikidataAsync(qid, info, ct);
                    }
                }

                return new FetchResult(info, enWikiTitle);
            }

            return null;
        }

        private static bool LooksLikeBoardGame(JsonElement root)
        {
            var desc = root.TryGetProperty("description", out var descEl)
                ? descEl.GetString() ?? string.Empty
                : string.Empty;
            var extract = root.TryGetProperty("extract", out var extractEl)
                ? extractEl.GetString() ?? string.Empty
                : string.Empty;

            var combined = $"{desc} {extract}";
            return BoardGameHints.Any(h => combined.Contains(h, StringComparison.OrdinalIgnoreCase));
        }

        private async Task<JsonDocument?> FetchSummaryJsonAsync(string lang, string title, CancellationToken ct)
        {
            try
            {
                var encoded = Uri.EscapeDataString(title.Replace(' ', '_'));
                var url = $"https://{lang}.wikipedia.org/api/rest_v1/page/summary/{encoded}";
                using var response = await _httpClient.GetAsync(url, ct);

                if (!response.IsSuccessStatusCode)
                    return null;

                var stream = await response.Content.ReadAsStreamAsync(ct);
                return await JsonDocument.ParseAsync(stream, cancellationToken: ct);
            }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "Wikipedia summary alınamadı ({Lang}): {Title}", lang, title);
                return null;
            }
        }

        private async Task<string?> SearchTitleAsync(string lang, string query, CancellationToken ct)
        {
            try
            {
                var encoded = Uri.EscapeDataString(query);
                var url = $"https://{lang}.wikipedia.org/w/api.php?action=query&list=search&srsearch={encoded}&srlimit=1&format=json";
                using var response = await _httpClient.GetAsync(url, ct);

                if (!response.IsSuccessStatusCode)
                    return null;

                await using var stream = await response.Content.ReadAsStreamAsync(ct);
                using var doc = await JsonDocument.ParseAsync(stream, cancellationToken: ct);

                if (doc.RootElement.TryGetProperty("query", out var q) &&
                    q.TryGetProperty("search", out var searchArr) &&
                    searchArr.GetArrayLength() > 0 &&
                    searchArr[0].TryGetProperty("title", out var titleEl))
                {
                    return titleEl.GetString();
                }
            }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "Wikipedia araması başarısız ({Lang}): {Query}", lang, query);
            }

            return null;
        }

        private async Task<string?> PopulateFromWikidataAsync(string qid, WikiGameInfo info, CancellationToken ct)
        {
            try
            {
                var url = $"https://www.wikidata.org/wiki/Special:EntityData/{Uri.EscapeDataString(qid)}.json";
                using var response = await _httpClient.GetAsync(url, ct);

                if (!response.IsSuccessStatusCode)
                    return null;

                await using var stream = await response.Content.ReadAsStreamAsync(ct);
                using var doc = await JsonDocument.ParseAsync(stream, cancellationToken: ct);

                if (!doc.RootElement.TryGetProperty("entities", out var entities) ||
                    !entities.TryGetProperty(qid, out var entity))
                    return null;

                if (entity.TryGetProperty("claims", out var claims))
                {
                    info.MinPlayers = ExtractQuantityInt(claims, "P1872");
                    info.MaxPlayers = ExtractQuantityInt(claims, "P1873");
                    info.PlayTimeMinutes = ExtractQuantityInt(claims, "P2047");
                }

                if (entity.TryGetProperty("sitelinks", out var sitelinks) &&
                    sitelinks.TryGetProperty("enwiki", out var enWiki) &&
                    enWiki.TryGetProperty("title", out var enTitleEl))
                {
                    return enTitleEl.GetString();
                }
            }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "Wikidata bilgisi alınamadı: {Qid}", qid);
            }

            return null;
        }

        private static bool IsDisambiguation(JsonElement root) =>
            root.TryGetProperty("type", out var typeEl) &&
            string.Equals(typeEl.GetString(), "disambiguation", StringComparison.OrdinalIgnoreCase);

        private static string? ExtractImageUrl(JsonElement root)
        {
            if (root.TryGetProperty("originalimage", out var orig) &&
                orig.TryGetProperty("source", out var origSrc))
                return origSrc.GetString();

            if (root.TryGetProperty("thumbnail", out var thumb) &&
                thumb.TryGetProperty("source", out var thumbSrc))
                return thumbSrc.GetString();

            return null;
        }

        private static int? ExtractQuantityInt(JsonElement claims, string propertyId)
        {
            if (!claims.TryGetProperty(propertyId, out var propArray) || propArray.GetArrayLength() == 0)
                return null;

            var first = propArray[0];
            if (first.TryGetProperty("mainsnak", out var snak) &&
                snak.TryGetProperty("datavalue", out var dv) &&
                dv.TryGetProperty("value", out var val) &&
                val.TryGetProperty("amount", out var amountEl))
            {
                var raw = amountEl.GetString()?.TrimStart('+');
                if (decimal.TryParse(raw, NumberStyles.Any, CultureInfo.InvariantCulture, out var num))
                    return (int)Math.Round(num);
            }

            return null;
        }

        private sealed record FetchResult(WikiGameInfo Info, string? EnWikiTitle);
    }
}
