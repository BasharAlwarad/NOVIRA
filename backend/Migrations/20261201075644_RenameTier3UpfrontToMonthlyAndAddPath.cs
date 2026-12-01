using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Novira.Backend.Migrations
{
    /// <inheritdoc />
    public partial class RenameTier3UpfrontToMonthlyAndAddPath : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            // EF's own diff initially mis-detected this as a rename of
            // UpfrontAmountEur -> Path (both int?, so the heuristic matched
            // them) — hand-corrected: UpfrontAmountEur really does become
            // MonthlyAmountEur (same column, same data, just renamed, per
            // Tier3Case.cs's own comment), and Path is a genuinely new,
            // unrelated column with no prior data to preserve.
            migrationBuilder.RenameColumn(
                name: "UpfrontAmountEur",
                table: "Tier3Cases",
                newName: "MonthlyAmountEur");

            migrationBuilder.AddColumn<int>(
                name: "Path",
                table: "Tier3Cases",
                type: "integer",
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "Path",
                table: "Tier3Cases");

            migrationBuilder.RenameColumn(
                name: "MonthlyAmountEur",
                table: "Tier3Cases",
                newName: "UpfrontAmountEur");
        }
    }
}
