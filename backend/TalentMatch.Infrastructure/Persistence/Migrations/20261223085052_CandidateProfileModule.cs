using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace TalentMatch.Infrastructure.Persistence.Migrations;

/// <inheritdoc />
public partial class _20261223085052_CandidateProfileModule : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.CreateTable(
            name: "CandidateProfiles",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uuid", nullable: false),
                UserId = table.Column<Guid>(type: "uuid", nullable: false),
                PhoneNumber = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: true),
                ProfessionalHeadline = table.Column<string>(type: "character varying(160)", maxLength: 160, nullable: true),
                ProfessionalSummary = table.Column<string>(type: "character varying(2000)", maxLength: 2000, nullable: true),
                Location = table.Column<string>(type: "character varying(120)", maxLength: 120, nullable: true),
                LinkedInUrl = table.Column<string>(type: "character varying(300)", maxLength: 300, nullable: true),
                GitHubUrl = table.Column<string>(type: "character varying(300)", maxLength: 300, nullable: true),
                PortfolioUrl = table.Column<string>(type: "character varying(300)", maxLength: 300, nullable: true),
                PreferredJobType = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: true),
                PreferredWorkMode = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: true),
                PreferredLocation = table.Column<string>(type: "character varying(120)", maxLength: 120, nullable: true),
                ExperienceLevel = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: true),
                CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                UpdatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: true)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_CandidateProfiles", x => x.Id);
                table.ForeignKey(
                    name: "FK_CandidateProfiles_AspNetUsers_UserId",
                    column: x => x.UserId,
                    principalTable: "AspNetUsers",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "Skills",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uuid", nullable: false),
                Name = table.Column<string>(type: "character varying(80)", maxLength: 80, nullable: false),
                NormalizedName = table.Column<string>(type: "character varying(80)", maxLength: 80, nullable: false),
                Category = table.Column<string>(type: "character varying(60)", maxLength: 60, nullable: false),
                CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                UpdatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: true)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_Skills", x => x.Id);
            });

        migrationBuilder.CreateTable(
            name: "Certifications",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uuid", nullable: false),
                CandidateProfileId = table.Column<Guid>(type: "uuid", nullable: false),
                Name = table.Column<string>(type: "character varying(160)", maxLength: 160, nullable: false),
                IssuingOrganization = table.Column<string>(type: "character varying(160)", maxLength: 160, nullable: false),
                IssueDate = table.Column<DateOnly>(type: "date", nullable: true),
                ExpiryDate = table.Column<DateOnly>(type: "date", nullable: true),
                CredentialId = table.Column<string>(type: "character varying(120)", maxLength: 120, nullable: true),
                CredentialUrl = table.Column<string>(type: "character varying(300)", maxLength: 300, nullable: true),
                CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                UpdatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: true)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_Certifications", x => x.Id);
                table.ForeignKey(
                    name: "FK_Certifications_CandidateProfiles_CandidateProfileId",
                    column: x => x.CandidateProfileId,
                    principalTable: "CandidateProfiles",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "Educations",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uuid", nullable: false),
                CandidateProfileId = table.Column<Guid>(type: "uuid", nullable: false),
                Institution = table.Column<string>(type: "character varying(160)", maxLength: 160, nullable: false),
                Degree = table.Column<string>(type: "character varying(120)", maxLength: 120, nullable: false),
                FieldOfStudy = table.Column<string>(type: "character varying(120)", maxLength: 120, nullable: false),
                StartDate = table.Column<DateOnly>(type: "date", nullable: false),
                EndDate = table.Column<DateOnly>(type: "date", nullable: true),
                IsCurrentlyStudying = table.Column<bool>(type: "boolean", nullable: false),
                Grade = table.Column<string>(type: "character varying(40)", maxLength: 40, nullable: true),
                Description = table.Column<string>(type: "character varying(1000)", maxLength: 1000, nullable: true),
                CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                UpdatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: true)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_Educations", x => x.Id);
                table.ForeignKey(
                    name: "FK_Educations_CandidateProfiles_CandidateProfileId",
                    column: x => x.CandidateProfileId,
                    principalTable: "CandidateProfiles",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "Experiences",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uuid", nullable: false),
                CandidateProfileId = table.Column<Guid>(type: "uuid", nullable: false),
                CompanyName = table.Column<string>(type: "character varying(160)", maxLength: 160, nullable: false),
                JobTitle = table.Column<string>(type: "character varying(120)", maxLength: 120, nullable: false),
                EmploymentType = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                Location = table.Column<string>(type: "character varying(120)", maxLength: 120, nullable: true),
                StartDate = table.Column<DateOnly>(type: "date", nullable: false),
                EndDate = table.Column<DateOnly>(type: "date", nullable: true),
                IsCurrentlyWorking = table.Column<bool>(type: "boolean", nullable: false),
                Description = table.Column<string>(type: "character varying(2000)", maxLength: 2000, nullable: true),
                CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                UpdatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: true)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_Experiences", x => x.Id);
                table.ForeignKey(
                    name: "FK_Experiences_CandidateProfiles_CandidateProfileId",
                    column: x => x.CandidateProfileId,
                    principalTable: "CandidateProfiles",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "Projects",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uuid", nullable: false),
                CandidateProfileId = table.Column<Guid>(type: "uuid", nullable: false),
                Title = table.Column<string>(type: "character varying(160)", maxLength: 160, nullable: false),
                Description = table.Column<string>(type: "character varying(2000)", maxLength: 2000, nullable: false),
                Technologies = table.Column<string>(type: "character varying(400)", maxLength: 400, nullable: true),
                GitHubUrl = table.Column<string>(type: "character varying(300)", maxLength: 300, nullable: true),
                LiveUrl = table.Column<string>(type: "character varying(300)", maxLength: 300, nullable: true),
                StartDate = table.Column<DateOnly>(type: "date", nullable: true),
                EndDate = table.Column<DateOnly>(type: "date", nullable: true),
                CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                UpdatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: true)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_Projects", x => x.Id);
                table.ForeignKey(
                    name: "FK_Projects_CandidateProfiles_CandidateProfileId",
                    column: x => x.CandidateProfileId,
                    principalTable: "CandidateProfiles",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "Resumes",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uuid", nullable: false),
                CandidateProfileId = table.Column<Guid>(type: "uuid", nullable: false),
                OriginalFileName = table.Column<string>(type: "character varying(255)", maxLength: 255, nullable: false),
                StoredFileName = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                StoragePath = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: false),
                ContentType = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                FileSize = table.Column<long>(type: "bigint", nullable: false),
                IsActive = table.Column<bool>(type: "boolean", nullable: false),
                ParsingStatus = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                UploadedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                UpdatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: true)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_Resumes", x => x.Id);
                table.ForeignKey(
                    name: "FK_Resumes_CandidateProfiles_CandidateProfileId",
                    column: x => x.CandidateProfileId,
                    principalTable: "CandidateProfiles",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "CandidateSkills",
            columns: table => new
            {
                CandidateProfileId = table.Column<Guid>(type: "uuid", nullable: false),
                SkillId = table.Column<Guid>(type: "uuid", nullable: false),
                CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_CandidateSkills", x => new { x.CandidateProfileId, x.SkillId });
                table.ForeignKey(
                    name: "FK_CandidateSkills_CandidateProfiles_CandidateProfileId",
                    column: x => x.CandidateProfileId,
                    principalTable: "CandidateProfiles",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
                table.ForeignKey(
                    name: "FK_CandidateSkills_Skills_SkillId",
                    column: x => x.SkillId,
                    principalTable: "Skills",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateIndex(
            name: "IX_CandidateProfiles_UserId",
            table: "CandidateProfiles",
            column: "UserId",
            unique: true);

        migrationBuilder.CreateIndex(
            name: "IX_CandidateSkills_SkillId",
            table: "CandidateSkills",
            column: "SkillId");

        migrationBuilder.CreateIndex(
            name: "IX_Certifications_CandidateProfileId",
            table: "Certifications",
            column: "CandidateProfileId");

        migrationBuilder.CreateIndex(
            name: "IX_Educations_CandidateProfileId",
            table: "Educations",
            column: "CandidateProfileId");

        migrationBuilder.CreateIndex(
            name: "IX_Experiences_CandidateProfileId",
            table: "Experiences",
            column: "CandidateProfileId");

        migrationBuilder.CreateIndex(
            name: "IX_Projects_CandidateProfileId",
            table: "Projects",
            column: "CandidateProfileId");

        migrationBuilder.CreateIndex(
            name: "IX_Resumes_CandidateProfileId",
            table: "Resumes",
            column: "CandidateProfileId",
            unique: true,
            filter: "\"IsActive\" = true");

        migrationBuilder.CreateIndex(
            name: "IX_Skills_NormalizedName",
            table: "Skills",
            column: "NormalizedName",
            unique: true);
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropTable(
            name: "CandidateSkills");

        migrationBuilder.DropTable(
            name: "Certifications");

        migrationBuilder.DropTable(
            name: "Educations");

        migrationBuilder.DropTable(
            name: "Experiences");

        migrationBuilder.DropTable(
            name: "Projects");

        migrationBuilder.DropTable(
            name: "Resumes");

        migrationBuilder.DropTable(
            name: "Skills");

        migrationBuilder.DropTable(
            name: "CandidateProfiles");
    }
}
