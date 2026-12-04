using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Novira.Backend.Migrations
{
    /// <inheritdoc />
    public partial class AddMatchInteractions : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "MatchInteractions",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    UserId = table.Column<Guid>(type: "uuid", nullable: false),
                    OpportunityId = table.Column<Guid>(type: "uuid", nullable: false),
                    FirstShownAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    FirstOpenedSourceAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    LastOpenedSourceAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    OpenedSourceCount = table.Column<int>(type: "integer", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_MatchInteractions", x => x.Id);
                    table.ForeignKey(
                        name: "FK_MatchInteractions_Opportunities_OpportunityId",
                        column: x => x.OpportunityId,
                        principalTable: "Opportunities",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_MatchInteractions_Users_UserId",
                        column: x => x.UserId,
                        principalTable: "Users",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_MatchInteractions_OpportunityId",
                table: "MatchInteractions",
                column: "OpportunityId");

            migrationBuilder.CreateIndex(
                name: "IX_MatchInteractions_UserId_OpportunityId",
                table: "MatchInteractions",
                columns: new[] { "UserId", "OpportunityId" },
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "MatchInteractions");
        }
    }
}
