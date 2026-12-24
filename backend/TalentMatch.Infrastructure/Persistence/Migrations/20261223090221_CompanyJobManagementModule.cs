using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace TalentMatch.Infrastructure.Persistence.Migrations;

/// <inheritdoc />
public partial class _20261223090221_CompanyJobManagementModule : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.CreateTable(
            name: "Companies",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uuid", nullable: false),
                Name = table.Column<string>(type: "character varying(160)", maxLength: 160, nullable: false),
                Description = table.Column<string>(type: "character varying(2000)", maxLength: 2000, nullable: true),
                Industry = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                Website = table.Column<string>(type: "character varying(300)", maxLength: 300, nullable: true),
                Location = table.Column<string>(type: "character varying(120)", maxLength: 120, nullable: false),
                CompanySize = table.Column<string>(type: "character varying(60)", maxLength: 60, nullable: true),
                ContactEmail = table.Column<string>(type: "character varying(256)", maxLength: 256, nullable: false),
                LogoStoragePath = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: true),
                VerificationStatus = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                UpdatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: true)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_Companies", x => x.Id);
            });

        migrationBuilder.CreateTable(
            name: "RecruiterProfiles",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uuid", nullable: false),
                UserId = table.Column<Guid>(type: "uuid", nullable: false),
                CompanyId = table.Column<Guid>(type: "uuid", nullable: true),
                Designation = table.Column<string>(type: "character varying(120)", maxLength: 120, nullable: true),
                PhoneNumber = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: true),
                CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                UpdatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: true)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_RecruiterProfiles", x => x.Id);
                table.ForeignKey(
                    name: "FK_RecruiterProfiles_AspNetUsers_UserId",
                    column: x => x.UserId,
                    principalTable: "AspNetUsers",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
                table.ForeignKey(
                    name: "FK_RecruiterProfiles_Companies_CompanyId",
                    column: x => x.CompanyId,
                    principalTable: "Companies",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Restrict);
            });

        migrationBuilder.CreateTable(
            name: "Jobs",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uuid", nullable: false),
                CompanyId = table.Column<Guid>(type: "uuid", nullable: false),
                CreatedByRecruiterId = table.Column<Guid>(type: "uuid", nullable: false),
                Title = table.Column<string>(type: "character varying(160)", maxLength: 160, nullable: false),
                Department = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: true),
                Description = table.Column<string>(type: "character varying(5000)", maxLength: 5000, nullable: false),
                Responsibilities = table.Column<string>(type: "character varying(4000)", maxLength: 4000, nullable: true),
                Qualifications = table.Column<string>(type: "character varying(3000)", maxLength: 3000, nullable: true),
                JobType = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                WorkMode = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                ExperienceLevel = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                MinimumExperienceYears = table.Column<int>(type: "integer", nullable: true),
                MaximumExperienceYears = table.Column<int>(type: "integer", nullable: true),
                Location = table.Column<string>(type: "character varying(120)", maxLength: 120, nullable: false),
                MinimumSalary = table.Column<decimal>(type: "numeric(18,2)", precision: 18, scale: 2, nullable: true),
                MaximumSalary = table.Column<decimal>(type: "numeric(18,2)", precision: 18, scale: 2, nullable: true),
                SalaryCurrency = table.Column<string>(type: "character varying(10)", maxLength: 10, nullable: false),
                SalaryPeriod = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: true),
                NumberOfVacancies = table.Column<int>(type: "integer", nullable: false),
                ApplicationDeadline = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                Status = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                PublishedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                UpdatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: true)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_Jobs", x => x.Id);
                table.ForeignKey(
                    name: "FK_Jobs_Companies_CompanyId",
                    column: x => x.CompanyId,
                    principalTable: "Companies",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Restrict);
                table.ForeignKey(
                    name: "FK_Jobs_RecruiterProfiles_CreatedByRecruiterId",
                    column: x => x.CreatedByRecruiterId,
                    principalTable: "RecruiterProfiles",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Restrict);
            });

        migrationBuilder.CreateTable(
            name: "JobSkills",
            columns: table => new
            {
                JobId = table.Column<Guid>(type: "uuid", nullable: false),
                SkillId = table.Column<Guid>(type: "uuid", nullable: false),
                IsRequired = table.Column<bool>(type: "boolean", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_JobSkills", x => new { x.JobId, x.SkillId });
                table.ForeignKey(
                    name: "FK_JobSkills_Jobs_JobId",
                    column: x => x.JobId,
                    principalTable: "Jobs",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
                table.ForeignKey(
                    name: "FK_JobSkills_Skills_SkillId",
                    column: x => x.SkillId,
                    principalTable: "Skills",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "SavedJobs",
            columns: table => new
            {
                CandidateProfileId = table.Column<Guid>(type: "uuid", nullable: false),
                JobId = table.Column<Guid>(type: "uuid", nullable: false),
                SavedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_SavedJobs", x => new { x.CandidateProfileId, x.JobId });
                table.ForeignKey(
                    name: "FK_SavedJobs_CandidateProfiles_CandidateProfileId",
                    column: x => x.CandidateProfileId,
                    principalTable: "CandidateProfiles",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
                table.ForeignKey(
                    name: "FK_SavedJobs_Jobs_JobId",
                    column: x => x.JobId,
                    principalTable: "Jobs",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateIndex(
            name: "IX_Companies_Name",
            table: "Companies",
            column: "Name");

        migrationBuilder.CreateIndex(
            name: "IX_Companies_VerificationStatus",
            table: "Companies",
            column: "VerificationStatus");

        migrationBuilder.CreateIndex(
            name: "IX_Jobs_CompanyId",
            table: "Jobs",
            column: "CompanyId");

        migrationBuilder.CreateIndex(
            name: "IX_Jobs_CreatedByRecruiterId",
            table: "Jobs",
            column: "CreatedByRecruiterId");

        migrationBuilder.CreateIndex(
            name: "IX_Jobs_Location",
            table: "Jobs",
            column: "Location");

        migrationBuilder.CreateIndex(
            name: "IX_Jobs_PublishedAt",
            table: "Jobs",
            column: "PublishedAt");

        migrationBuilder.CreateIndex(
            name: "IX_Jobs_Status",
            table: "Jobs",
            column: "Status");

        migrationBuilder.CreateIndex(
            name: "IX_JobSkills_SkillId",
            table: "JobSkills",
            column: "SkillId");

        migrationBuilder.CreateIndex(
            name: "IX_RecruiterProfiles_CompanyId",
            table: "RecruiterProfiles",
            column: "CompanyId");

        migrationBuilder.CreateIndex(
            name: "IX_RecruiterProfiles_UserId",
            table: "RecruiterProfiles",
            column: "UserId",
            unique: true);

        migrationBuilder.CreateIndex(
            name: "IX_SavedJobs_JobId",
            table: "SavedJobs",
            column: "JobId");

        migrationBuilder.CreateIndex(
            name: "IX_SavedJobs_SavedAt",
            table: "SavedJobs",
            column: "SavedAt");
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropTable(
            name: "JobSkills");

        migrationBuilder.DropTable(
            name: "SavedJobs");

        migrationBuilder.DropTable(
            name: "Jobs");

        migrationBuilder.DropTable(
            name: "RecruiterProfiles");

        migrationBuilder.DropTable(
            name: "Companies");
    }
}
