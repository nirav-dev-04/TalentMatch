using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace TalentMatch.Infrastructure.Persistence.Migrations;

/// <inheritdoc />
public partial class _20261223100422_AnalyticsAdministrationModule : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.AddColumn<DateTime>(
            name: "ModeratedAt",
            table: "Jobs",
            type: "timestamp with time zone",
            nullable: true);

        migrationBuilder.AddColumn<Guid>(
            name: "ModeratedByUserId",
            table: "Jobs",
            type: "uuid",
            nullable: true);

        migrationBuilder.AddColumn<string>(
            name: "ModerationReason",
            table: "Jobs",
            type: "text",
            nullable: true);

        migrationBuilder.AddColumn<int>(
            name: "ModerationStatus",
            table: "Jobs",
            type: "integer",
            nullable: false,
            defaultValue: 0);

        migrationBuilder.CreateTable(
            name: "audit_logs",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uuid", nullable: false),
                ActorUserId = table.Column<Guid>(type: "uuid", nullable: true),
                Action = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                EntityType = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                EntityId = table.Column<Guid>(type: "uuid", nullable: true),
                Summary = table.Column<string>(type: "character varying(1000)", maxLength: 1000, nullable: false),
                PreviousValue = table.Column<string>(type: "character varying(2000)", maxLength: 2000, nullable: true),
                NewValue = table.Column<string>(type: "character varying(2000)", maxLength: 2000, nullable: true),
                CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                CorrelationId = table.Column<string>(type: "character varying(128)", maxLength: 128, nullable: true)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_audit_logs", x => x.Id);
            });

        migrationBuilder.CreateTable(
            name: "job_reports",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uuid", nullable: false),
                JobId = table.Column<Guid>(type: "uuid", nullable: false),
                ReportedByUserId = table.Column<Guid>(type: "uuid", nullable: false),
                Reason = table.Column<string>(type: "character varying(64)", maxLength: 64, nullable: false),
                Description = table.Column<string>(type: "character varying(2000)", maxLength: 2000, nullable: false),
                Status = table.Column<string>(type: "character varying(32)", maxLength: 32, nullable: false),
                ReviewedByAdminId = table.Column<Guid>(type: "uuid", nullable: true),
                ResolutionMessage = table.Column<string>(type: "character varying(1000)", maxLength: 1000, nullable: true),
                ResolvedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                UpdatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: true)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_job_reports", x => x.Id);
                table.ForeignKey(
                    name: "FK_job_reports_Jobs_JobId",
                    column: x => x.JobId,
                    principalTable: "Jobs",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateIndex(
            name: "IX_audit_logs_Action",
            table: "audit_logs",
            column: "Action");

        migrationBuilder.CreateIndex(
            name: "IX_audit_logs_ActorUserId",
            table: "audit_logs",
            column: "ActorUserId");

        migrationBuilder.CreateIndex(
            name: "IX_audit_logs_CreatedAt",
            table: "audit_logs",
            column: "CreatedAt");

        migrationBuilder.CreateIndex(
            name: "IX_audit_logs_EntityType",
            table: "audit_logs",
            column: "EntityType");

        migrationBuilder.CreateIndex(
            name: "IX_job_reports_CreatedAt",
            table: "job_reports",
            column: "CreatedAt");

        migrationBuilder.CreateIndex(
            name: "IX_job_reports_JobId",
            table: "job_reports",
            column: "JobId");

        migrationBuilder.CreateIndex(
            name: "IX_job_reports_ReportedByUserId",
            table: "job_reports",
            column: "ReportedByUserId");

        migrationBuilder.CreateIndex(
            name: "IX_job_reports_Status",
            table: "job_reports",
            column: "Status");
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropTable(
            name: "audit_logs");

        migrationBuilder.DropTable(
            name: "job_reports");

        migrationBuilder.DropColumn(
            name: "ModeratedAt",
            table: "Jobs");

        migrationBuilder.DropColumn(
            name: "ModeratedByUserId",
            table: "Jobs");

        migrationBuilder.DropColumn(
            name: "ModerationReason",
            table: "Jobs");

        migrationBuilder.DropColumn(
            name: "ModerationStatus",
            table: "Jobs");
    }
}
