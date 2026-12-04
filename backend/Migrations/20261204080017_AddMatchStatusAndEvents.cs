using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Novira.Backend.Migrations
{
    /// <inheritdoc />
    public partial class AddMatchStatusAndEvents : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AlterColumn<DateTime>(
                name: "AppliedAt",
                table: "MatchActivities",
                type: "timestamp with time zone",
                nullable: true,
                oldClrType: typeof(DateTime),
                oldType: "timestamp with time zone");

            migrationBuilder.AddColumn<DateTime>(
                name: "CreatedAt",
                table: "MatchActivities",
                type: "timestamp with time zone",
                nullable: false,
                defaultValue: new DateTime(1, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified));

            migrationBuilder.AddColumn<string>(
                name: "Reason",
                table: "MatchActivities",
                type: "character varying(32)",
                maxLength: 32,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "ReasonNote",
                table: "MatchActivities",
                type: "character varying(200)",
                maxLength: 200,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "Status",
                table: "MatchActivities",
                type: "character varying(32)",
                maxLength: 32,
                nullable: false,
                // Every existing row is an "I applied" marker from before
                // statuses existed.
                defaultValue: "Applied");

            migrationBuilder.AddColumn<DateTime>(
                name: "StatusChangedAt",
                table: "MatchActivities",
                type: "timestamp with time zone",
                nullable: false,
                defaultValue: new DateTime(1, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified));

            // Existing rows: the only date they have is AppliedAt.
            migrationBuilder.Sql(
                "UPDATE \"MatchActivities\" SET \"CreatedAt\" = \"AppliedAt\", \"StatusChangedAt\" = \"AppliedAt\" WHERE \"AppliedAt\" IS NOT NULL;");

            migrationBuilder.CreateTable(
                name: "MatchEvents",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    UserId = table.Column<Guid>(type: "uuid", nullable: false),
                    OpportunityId = table.Column<Guid>(type: "uuid", nullable: false),
                    FromStatus = table.Column<string>(type: "character varying(32)", maxLength: 32, nullable: true),
                    ToStatus = table.Column<string>(type: "character varying(32)", maxLength: 32, nullable: true),
                    Reason = table.Column<string>(type: "character varying(32)", maxLength: 32, nullable: true),
                    ReasonNote = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: true),
                    OccurredAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    FitLabel = table.Column<string>(type: "character varying(32)", maxLength: 32, nullable: true),
                    FitFactorsJson = table.Column<string>(type: "text", nullable: true),
                    ProfileSnapshotJson = table.Column<string>(type: "text", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_MatchEvents", x => x.Id);
                    table.ForeignKey(
                        name: "FK_MatchEvents_Opportunities_OpportunityId",
                        column: x => x.OpportunityId,
                        principalTable: "Opportunities",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_MatchEvents_Users_UserId",
                        column: x => x.UserId,
                        principalTable: "Users",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_MatchEvents_OpportunityId",
                table: "MatchEvents",
                column: "OpportunityId");

            migrationBuilder.CreateIndex(
                name: "IX_MatchEvents_UserId_OccurredAt",
                table: "MatchEvents",
                columns: new[] { "UserId", "OccurredAt" });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "MatchEvents");

            migrationBuilder.DropColumn(
                name: "CreatedAt",
                table: "MatchActivities");

            migrationBuilder.DropColumn(
                name: "Reason",
                table: "MatchActivities");

            migrationBuilder.DropColumn(
                name: "ReasonNote",
                table: "MatchActivities");

            migrationBuilder.DropColumn(
                name: "Status",
                table: "MatchActivities");

            migrationBuilder.DropColumn(
                name: "StatusChangedAt",
                table: "MatchActivities");

            migrationBuilder.AlterColumn<DateTime>(
                name: "AppliedAt",
                table: "MatchActivities",
                type: "timestamp with time zone",
                nullable: false,
                defaultValue: new DateTime(1, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified),
                oldClrType: typeof(DateTime),
                oldType: "timestamp with time zone",
                oldNullable: true);
        }
    }
}
