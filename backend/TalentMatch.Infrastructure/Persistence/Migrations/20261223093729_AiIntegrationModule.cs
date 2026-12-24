using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace TalentMatch.Infrastructure.Persistence.Migrations;

/// <inheritdoc />
public partial class _20261223093729_AiIntegrationModule : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.AddColumn<int>(
            name: "RequirementsVersion",
            table: "Jobs",
            type: "integer",
            nullable: false,
            defaultValue: 0);

        migrationBuilder.CreateTable(
            name: "AiProcessingJobs",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uuid", nullable: false),
                ResumeId = table.Column<Guid>(type: "uuid", nullable: true),
                JobId = table.Column<Guid>(type: "uuid", nullable: true),
                JobType = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                Status = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                AttemptCount = table.Column<int>(type: "integer", nullable: false),
                StartedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                CompletedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                SafeErrorCode = table.Column<string>(type: "character varying(80)", maxLength: 80, nullable: true),
                RetryAfter = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                UpdatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: true)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_AiProcessingJobs", x => x.Id);
            });

        migrationBuilder.CreateTable(
            name: "MatchResults",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uuid", nullable: false),
                ApplicationId = table.Column<Guid>(type: "uuid", nullable: false),
                JobId = table.Column<Guid>(type: "uuid", nullable: false),
                ResumeId = table.Column<Guid>(type: "uuid", nullable: false),
                Score = table.Column<decimal>(type: "numeric(5,2)", precision: 5, scale: 2, nullable: true),
                ComponentScoresJson = table.Column<string>(type: "text", nullable: false),
                MatchedSkillsJson = table.Column<string>(type: "text", nullable: false),
                UnconfirmedSkillsJson = table.Column<string>(type: "text", nullable: false),
                EvidenceJson = table.Column<string>(type: "text", nullable: false),
                EvidenceCompleteness = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                Explanation = table.Column<string>(type: "character varying(2000)", maxLength: 2000, nullable: false),
                AlgorithmVersion = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                JobRequirementsVersion = table.Column<int>(type: "integer", nullable: false),
                CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                UpdatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: true)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_MatchResults", x => x.Id);
                table.ForeignKey(
                    name: "FK_MatchResults_Applications_ApplicationId",
                    column: x => x.ApplicationId,
                    principalTable: "Applications",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
                table.ForeignKey(
                    name: "FK_MatchResults_Jobs_JobId",
                    column: x => x.JobId,
                    principalTable: "Jobs",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Restrict);
                table.ForeignKey(
                    name: "FK_MatchResults_Resumes_ResumeId",
                    column: x => x.ResumeId,
                    principalTable: "Resumes",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Restrict);
            });

        migrationBuilder.CreateTable(
            name: "ResumeParseResults",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uuid", nullable: false),
                ResumeId = table.Column<Guid>(type: "uuid", nullable: false),
                ExtractedDataJson = table.Column<string>(type: "text", nullable: false),
                ProviderName = table.Column<string>(type: "character varying(60)", maxLength: 60, nullable: false),
                ModelName = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                ProcessingStatus = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                ReviewedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                ApprovedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                UpdatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: true)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_ResumeParseResults", x => x.Id);
                table.ForeignKey(
                    name: "FK_ResumeParseResults_Resumes_ResumeId",
                    column: x => x.ResumeId,
                    principalTable: "Resumes",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateIndex(
            name: "IX_AiProcessingJobs_JobId",
            table: "AiProcessingJobs",
            column: "JobId");

        migrationBuilder.CreateIndex(
            name: "IX_AiProcessingJobs_ResumeId",
            table: "AiProcessingJobs",
            column: "ResumeId");

        migrationBuilder.CreateIndex(
            name: "IX_AiProcessingJobs_Status_RetryAfter",
            table: "AiProcessingJobs",
            columns: new[] { "Status", "RetryAfter" });

        migrationBuilder.CreateIndex(
            name: "IX_MatchResults_ApplicationId",
            table: "MatchResults",
            column: "ApplicationId");

        migrationBuilder.CreateIndex(
            name: "IX_MatchResults_JobId",
            table: "MatchResults",
            column: "JobId");

        migrationBuilder.CreateIndex(
            name: "IX_MatchResults_ResumeId",
            table: "MatchResults",
            column: "ResumeId");

        migrationBuilder.CreateIndex(
            name: "IX_ResumeParseResults_ResumeId",
            table: "ResumeParseResults",
            column: "ResumeId");
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropTable(
            name: "AiProcessingJobs");

        migrationBuilder.DropTable(
            name: "MatchResults");

        migrationBuilder.DropTable(
            name: "ResumeParseResults");

        migrationBuilder.DropColumn(
            name: "RequirementsVersion",
            table: "Jobs");
    }
}
