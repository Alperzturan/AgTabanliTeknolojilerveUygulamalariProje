using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

#pragma warning disable CA1814 // Prefer jagged arrays over multidimensional

namespace Michelangelo_s_Board_Game_Cafe.Migrations
{
    /// <inheritdoc />
    public partial class MoveSeedDataToInitializer : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DeleteData(
                table: "BoardGames",
                keyColumn: "Id",
                keyValue: 1);

            migrationBuilder.DeleteData(
                table: "BoardGames",
                keyColumn: "Id",
                keyValue: 2);

            migrationBuilder.DeleteData(
                table: "BoardGames",
                keyColumn: "Id",
                keyValue: 3);

            migrationBuilder.DeleteData(
                table: "CafeTables",
                keyColumn: "Id",
                keyValue: 1);

            migrationBuilder.DeleteData(
                table: "CafeTables",
                keyColumn: "Id",
                keyValue: 2);

            migrationBuilder.DeleteData(
                table: "CafeTables",
                keyColumn: "Id",
                keyValue: 3);

            migrationBuilder.DeleteData(
                table: "CafeTables",
                keyColumn: "Id",
                keyValue: 4);

            migrationBuilder.DeleteData(
                table: "Categories",
                keyColumn: "Id",
                keyValue: 4);

            migrationBuilder.DeleteData(
                table: "Categories",
                keyColumn: "Id",
                keyValue: 1);

            migrationBuilder.DeleteData(
                table: "Categories",
                keyColumn: "Id",
                keyValue: 2);

            migrationBuilder.DeleteData(
                table: "Categories",
                keyColumn: "Id",
                keyValue: 3);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.InsertData(
                table: "CafeTables",
                columns: new[] { "Id", "Capacity", "IsActive", "TableNumber" },
                values: new object[,]
                {
                    { 1, 4, true, 1 },
                    { 2, 4, true, 2 },
                    { 3, 6, true, 3 },
                    { 4, 8, true, 4 }
                });

            migrationBuilder.InsertData(
                table: "Categories",
                columns: new[] { "Id", "Description", "Name" },
                values: new object[,]
                {
                    { 1, "Taktik ve derin düşünme gerektiren kutu oyunları.", "Strateji" },
                    { 2, "Kalabalık gruplar için hızlı ve eğlenceli oyunlar.", "Parti & Eğlence" },
                    { 3, "İpuçlarını birleştirip gizemi çözmeye dayalı oyunlar.", "Dedektiflik & Gizem" },
                    { 4, "Her yaştan oyuncunun keyifle oynayabileceği oyunlar.", "Aile" }
                });

            migrationBuilder.InsertData(
                table: "BoardGames",
                columns: new[] { "Id", "AvailableCopies", "CategoryId", "Description", "ImageUrl", "MaxPlayers", "MinPlayers", "PlayTimeMinutes", "Title", "TotalCopies", "WikiPageId" },
                values: new object[,]
                {
                    { 1, 3, 1, "Adada kaynak toplayıp ticaret yaparak yerleşim yerleri inşa etme strateji oyunu.", "https://upload.wikimedia.org/wikipedia/en/a/a3/Catan-2015-boxart.jpg", 4, 3, 90, "Catan", 3, null },
                    { 2, 2, 2, "İki casus liderinin kelime ipuçlarıyla takımlarına ajanlarını buldurma oyunu.", "https://upload.wikimedia.org/wikipedia/commons/b/b0/Codenames_board_game.jpg", 8, 4, 20, "Codenames", 2, null },
                    { 3, 2, 3, "Malikanedeki cinayeti, faili, suç aletini ve odayı ilk tahmin eden dedektiflik oyunu.", "https://upload.wikimedia.org/wikipedia/commons/4/4c/Cluedo_Clue_pack_logo.png", 6, 2, 45, "Cluedo", 2, null }
                });
        }
    }
}
