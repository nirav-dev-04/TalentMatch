using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace TalentMatch.Infrastructure.Persistence.Migrations;

/// <inheritdoc />
public partial class _20261223092443_ApplicationTrackingModule : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.CreateTable(
            name: "Applications",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uuid", nullable: false),
                CandidateProfileId = table.Column<Guid>(type: "uuid", nullable: false),
                JobId = table.Column<Guid>(type: "uuid", nullable: false),
                ResumeId = table.Column<Guid>(type: "uuid", nullable: false),
                CoverLetter = table.Column<string>(type: "character varying(3000)", maxLength: 3000, nullable: true),
                Status = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                AppliedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                WithdrawnAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                ConcurrencyStamp = table.Column<Guid>(type: "uuid", nullable: false),
                CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                UpdatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: true)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_Applications", x => x.Id);
                table.ForeignKey(
                    name: "FK_Applications_CandidateProfiles_CandidateProfileId",
                    column: x => x.CandidateProfileId,
                    principalTable: "CandidateProfiles",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Restrict);
                table.ForeignKey(
                    name: "FK_Applications_Jobs_JobId",
                    column: x => x.JobId,
                    principalTable: "Jobs",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Restrict);
                table.ForeignKey(
                    name: "FK_Applications_Resumes_ResumeId",
                    column: x => x.ResumeId,
                    principalTable: "Resumes",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Restrict);
            });

        migrationBuilder.CreateTable(
            name: "ApplicationStatusHistory",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uuid", nullable: false),
                ApplicationId = table.Column<Guid>(type: "uuid", nullable: false),
                PreviousStatus = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: true),
                NewStatus = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                ChangedByUserId = table.Column<Guid>(type: "uuid", nullable: false),
                ChangedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                PublicMessage = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: true),
                PrivateReason = table.Column<string>(type: "character varying(1000)", maxLength: 1000, nullable: true)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_ApplicationStatusHistory", x => x.Id);
                table.ForeignKey(
                    name: "FK_ApplicationStatusHistory_Applications_ApplicationId",
                    column: x => x.ApplicationId,
                    principalTable: "Applications",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "RecruiterNotes",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uuid", nullable: false),
                ApplicationId = table.Column<Guid>(type: "uuid", nullable: false),
                RecruiterProfileId = table.Column<Guid>(type: "uuid", nullable: false),
                Content = table.Column<string>(type: "character varying(2000)", maxLength: 2000, nullable: false),
                CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                UpdatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: true)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_RecruiterNotes", x => x.Id);
                table.ForeignKey(
                    name: "FK_RecruiterNotes_Applications_ApplicationId",
                    column: x => x.ApplicationId,
                    principalTable: "Applications",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
                table.ForeignKey(
                    name: "FK_RecruiterNotes_RecruiterProfiles_RecruiterProfileId",
                    column: x => x.RecruiterProfileId,
                    principalTable: "RecruiterProfiles",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Restrict);
            });

        migrationBuilder.CreateIndex(
            name: "IX_Applications_AppliedAt",
            table: "Applications",
            column: "AppliedAt");

        migrationBuilder.CreateIndex(
            name: "IX_Applications_CandidateProfileId_JobId",
            table: "Applications",
            columns: new[] { "CandidateProfileId", "JobId" },
            unique: true);

        migrationBuilder.CreateIndex(
            name: "IX_Applications_JobId",
            table: "Applications",
            column: "JobId");

        migrationBuilder.CreateIndex(
            name: "IX_Applications_ResumeId",
            table: "Applications",
            column: "ResumeId");

        migrationBuilder.CreateIndex(
            name: "IX_Applications_Status",
            table: "Applications",
            column: "Status");

        migrationBuilder.CreateIndex(
            name: "IX_ApplicationStatusHistory_ApplicationId",
            table: "ApplicationStatusHistory",
            column: "ApplicationId");

        migrationBuilder.CreateIndex(
            name: "IX_ApplicationStatusHistory_ChangedAt",
            table: "ApplicationStatusHistory",
            column: "ChangedAt");

        migrationBuilder.CreateIndex(
            name: "IX_RecruiterNotes_ApplicationId",
            table: "RecruiterNotes",
            column: "ApplicationId");

        migrationBuilder.CreateIndex(
            name: "IX_RecruiterNotes_RecruiterProfileId",
            table: "RecruiterNotes",
            column: "RecruiterProfileId");
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropTable(
            name: "ApplicationStatusHistory");

        migrationBuilder.DropTable(
            name: "RecruiterNotes");

        migrationBuilder.DropTable(
            name: "Applications");
    }
}
