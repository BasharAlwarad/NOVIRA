using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Novira.Backend.Migrations
{
    /// <inheritdoc />
    public partial class AddUserWelcomedAt : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<DateTime>(
                name: "WelcomedAt",
                table: "Users",
                type: "timestamp with time zone",
                nullable: true);

            // Backfill: anyone who has already signed in (a used magic link
            // or a live session) counts as welcomed, so the new welcome
            // message only ever goes to genuinely new sign-ins. Lead-only
            // rows (email captured on the result page, never signed in) stay
            // null and get welcomed on their first real sign-in.
            migrationBuilder.Sql("""
                UPDATE "Users" u SET "WelcomedAt" = NOW()
                WHERE EXISTS (SELECT 1 FROM "MagicLinkTokens" t WHERE t."UserId" = u."Id" AND t."UsedAt" IS NOT NULL)
                   OR EXISTS (SELECT 1 FROM "Sessions" s WHERE s."UserId" = u."Id");
                """);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "WelcomedAt",
                table: "Users");
        }
    }
}
