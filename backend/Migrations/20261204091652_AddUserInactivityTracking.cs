using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Novira.Backend.Migrations
{
    /// <inheritdoc />
    public partial class AddUserInactivityTracking : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<DateTime>(
                name: "InactivityWarnedAt",
                table: "Users",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "LastActiveAt",
                table: "Users",
                type: "timestamp with time zone",
                nullable: true);

            // Best available "last active" for existing accounts: their most
            // recent sign-in (session), welcome or profile update. GREATEST
            // skips nulls; a lead that never signed in stays null and
            // InactiveAccountService falls back to CreatedAt.
            migrationBuilder.Sql("""
                UPDATE "Users" u SET "LastActiveAt" = GREATEST(
                    u."WelcomedAt",
                    u."ProfileUpdatedAt",
                    (SELECT max(s."CreatedAt") FROM "Sessions" s WHERE s."UserId" = u."Id"));
                """);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "InactivityWarnedAt",
                table: "Users");

            migrationBuilder.DropColumn(
                name: "LastActiveAt",
                table: "Users");
        }
    }
}
