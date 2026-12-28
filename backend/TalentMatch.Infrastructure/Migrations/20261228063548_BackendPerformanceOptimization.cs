using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace TalentMatch.Infrastructure.Migrations;

/// <inheritdoc />
public partial class _20261228063548_BackendPerformanceOptimization : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.CreateIndex(
            name: "IX_Resumes_CandidateProfileId_ContentHash",
            table: "Resumes",
            columns: new[] { "CandidateProfileId", "ContentHash" });

        migrationBuilder.CreateIndex(
            name: "IX_ResumeParseResults_ResumeId_ApprovedAt",
            table: "ResumeParseResults",
            columns: new[] { "ResumeId", "ApprovedAt" },
            descending: new[] { false, true });

        migrationBuilder.CreateIndex(
            name: "IX_RefreshTokens_UserId_Active",
            table: "RefreshTokens",
            columns: new[] { "UserId", "ExpiresAt" },
            filter: "\"RevokedAt\" IS NULL");

        migrationBuilder.CreateIndex(
            name: "IX_MatchResults_ApplicationId_CreatedAt",
            table: "MatchResults",
            columns: new[] { "ApplicationId", "CreatedAt" },
            descending: new[] { false, true });

        migrationBuilder.CreateIndex(
            name: "IX_MatchResults_JobId_CreatedAt",
            table: "MatchResults",
            columns: new[] { "JobId", "CreatedAt" },
            descending: new[] { false, true });

        migrationBuilder.CreateIndex(
            name: "IX_Jobs_CompanyId_Status_CreatedAt",
            table: "Jobs",
            columns: new[] { "CompanyId", "Status", "CreatedAt" },
            descending: new[] { false, false, true });

        migrationBuilder.CreateIndex(
            name: "IX_Jobs_Public_PublishedAt_CompanyId",
            table: "Jobs",
            columns: new[] { "PublishedAt", "CompanyId" },
            descending: new[] { true, false },
            filter: "\"Status\" = 'Published' AND \"ModerationStatus\" = 0");

        migrationBuilder.CreateIndex(
            name: "IX_job_reports_Status_CreatedAt",
            table: "job_reports",
            columns: new[] { "Status", "CreatedAt" },
            descending: new[] { false, true });

        migrationBuilder.CreateIndex(
            name: "IX_audit_logs_EntityType_CreatedAt",
            table: "audit_logs",
            columns: new[] { "EntityType", "CreatedAt" },
            descending: new[] { false, true });

        migrationBuilder.CreateIndex(
            name: "IX_ApplicationStatusHistory_ApplicationId_ChangedAt",
            table: "ApplicationStatusHistory",
            columns: new[] { "ApplicationId", "ChangedAt" });

        migrationBuilder.CreateIndex(
            name: "IX_ApplicationStatusHistory_NewStatus_ApplicationId",
            table: "ApplicationStatusHistory",
            columns: new[] { "NewStatus", "ApplicationId" });

        migrationBuilder.CreateIndex(
            name: "IX_Applications_CandidateProfileId_AppliedAt",
            table: "Applications",
            columns: new[] { "CandidateProfileId", "AppliedAt" },
            descending: new[] { false, true });

        migrationBuilder.CreateIndex(
            name: "IX_Applications_JobId_Status_AppliedAt",
            table: "Applications",
            columns: new[] { "JobId", "Status", "AppliedAt" },
            descending: new[] { false, false, true });
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropIndex(
            name: "IX_Resumes_CandidateProfileId_ContentHash",
            table: "Resumes");

        migrationBuilder.DropIndex(
            name: "IX_ResumeParseResults_ResumeId_ApprovedAt",
            table: "ResumeParseResults");

        migrationBuilder.DropIndex(
            name: "IX_RefreshTokens_UserId_Active",
            table: "RefreshTokens");

        migrationBuilder.DropIndex(
            name: "IX_MatchResults_ApplicationId_CreatedAt",
            table: "MatchResults");

        migrationBuilder.DropIndex(
            name: "IX_MatchResults_JobId_CreatedAt",
            table: "MatchResults");

        migrationBuilder.DropIndex(
            name: "IX_Jobs_CompanyId_Status_CreatedAt",
            table: "Jobs");

        migrationBuilder.DropIndex(
            name: "IX_Jobs_Public_PublishedAt_CompanyId",
            table: "Jobs");

        migrationBuilder.DropIndex(
            name: "IX_job_reports_Status_CreatedAt",
            table: "job_reports");

        migrationBuilder.DropIndex(
            name: "IX_audit_logs_EntityType_CreatedAt",
            table: "audit_logs");

        migrationBuilder.DropIndex(
            name: "IX_ApplicationStatusHistory_ApplicationId_ChangedAt",
            table: "ApplicationStatusHistory");

        migrationBuilder.DropIndex(
            name: "IX_ApplicationStatusHistory_NewStatus_ApplicationId",
            table: "ApplicationStatusHistory");

        migrationBuilder.DropIndex(
            name: "IX_Applications_CandidateProfileId_AppliedAt",
            table: "Applications");

        migrationBuilder.DropIndex(
            name: "IX_Applications_JobId_Status_AppliedAt",
            table: "Applications");
    }
}
