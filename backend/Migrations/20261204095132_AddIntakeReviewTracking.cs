using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Novira.Backend.Migrations
{
    /// <inheritdoc />
    public partial class AddIntakeReviewTracking : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<DateTime>(
                name: "ReviewedAt",
                table: "IntakeProfiles",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "SubmittedAt",
                table: "IntakeProfiles",
                type: "timestamp with time zone",
                nullable: true);

            // Profiles already submitted before this existed count as
            // submitted when they were last saved, and as not yet reviewed
            // (nobody ever marked them) — so they show up for review.
            migrationBuilder.Sql("""UPDATE "IntakeProfiles" SET "SubmittedAt" = "UpdatedAt" WHERE "Status" = 2;""");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "ReviewedAt",
                table: "IntakeProfiles");

            migrationBuilder.DropColumn(
                name: "SubmittedAt",
                table: "IntakeProfiles");
        }
    }
}
