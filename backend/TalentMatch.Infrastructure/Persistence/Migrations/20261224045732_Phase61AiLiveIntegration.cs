using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace TalentMatch.Infrastructure.Persistence.Migrations;

/// <inheritdoc />
public partial class _20261224045732_Phase61AiLiveIntegration : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.AddColumn<string>(
            name: "ContentHash",
            table: "Resumes",
            type: "text",
            nullable: true);

        migrationBuilder.CreateTable(
            name: "AiUsageLogs",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uuid", nullable: false),
                AiProcessingJobId = table.Column<Guid>(type: "uuid", nullable: true),
                ProviderName = table.Column<string>(type: "character varying(60)", maxLength: 60, nullable: false),
                ModelName = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                OperationType = table.Column<string>(type: "character varying(60)", maxLength: 60, nullable: false),
                PromptTokens = table.Column<int>(type: "integer", nullable: false),
                CompletionTokens = table.Column<int>(type: "integer", nullable: false),
                TotalTokens = table.Column<int>(type: "integer", nullable: false),
                DurationMs = table.Column<long>(type: "bigint", nullable: false),
                Success = table.Column<bool>(type: "boolean", nullable: false),
                ErrorCode = table.Column<string>(type: "character varying(80)", maxLength: 80, nullable: true),
                AttemptNumber = table.Column<int>(type: "integer", nullable: false),
                RequestedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                CompletedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                UpdatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: true)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_AiUsageLogs", x => x.Id);
            });

        migrationBuilder.CreateIndex(
            name: "IX_AiUsageLogs_AiProcessingJobId",
            table: "AiUsageLogs",
            column: "AiProcessingJobId");

        migrationBuilder.CreateIndex(
            name: "IX_AiUsageLogs_RequestedAt",
            table: "AiUsageLogs",
            column: "RequestedAt");
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropTable(
            name: "AiUsageLogs");

        migrationBuilder.DropColumn(
            name: "ContentHash",
            table: "Resumes");
    }
}
