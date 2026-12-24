using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace TalentMatch.Infrastructure.Persistence.Migrations;

/// <inheritdoc />
public partial class _20261223095045_InterviewNotificationModule : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.CreateTable(
            name: "Interviews",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uuid", nullable: false),
                ApplicationId = table.Column<Guid>(type: "uuid", nullable: false),
                ScheduledByRecruiterId = table.Column<Guid>(type: "uuid", nullable: false),
                InterviewerName = table.Column<string>(type: "character varying(120)", maxLength: 120, nullable: false),
                InterviewerEmail = table.Column<string>(type: "character varying(256)", maxLength: 256, nullable: true),
                NormalizedInterviewerKey = table.Column<string>(type: "character varying(256)", maxLength: 256, nullable: false),
                RoundName = table.Column<string>(type: "character varying(80)", maxLength: 80, nullable: false),
                RoundNumber = table.Column<int>(type: "integer", nullable: false),
                InterviewType = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                ScheduledStartAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                ScheduledEndAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                TimeZoneId = table.Column<string>(type: "character varying(80)", maxLength: 80, nullable: false),
                MeetingUrl = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: true),
                PhysicalLocation = table.Column<string>(type: "character varying(300)", maxLength: 300, nullable: true),
                Instructions = table.Column<string>(type: "character varying(2000)", maxLength: 2000, nullable: true),
                Status = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                CancellationReason = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: true),
                ReminderSentAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                ConcurrencyStamp = table.Column<Guid>(type: "uuid", nullable: false),
                CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                UpdatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: true)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_Interviews", x => x.Id);
                table.ForeignKey(
                    name: "FK_Interviews_Applications_ApplicationId",
                    column: x => x.ApplicationId,
                    principalTable: "Applications",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Restrict);
                table.ForeignKey(
                    name: "FK_Interviews_RecruiterProfiles_ScheduledByRecruiterId",
                    column: x => x.ScheduledByRecruiterId,
                    principalTable: "RecruiterProfiles",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Restrict);
            });

        migrationBuilder.CreateTable(
            name: "Notifications",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uuid", nullable: false),
                UserId = table.Column<Guid>(type: "uuid", nullable: false),
                Type = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: false),
                Title = table.Column<string>(type: "character varying(160)", maxLength: 160, nullable: false),
                Message = table.Column<string>(type: "character varying(1000)", maxLength: 1000, nullable: false),
                RelatedEntityType = table.Column<string>(type: "character varying(60)", maxLength: 60, nullable: true),
                RelatedEntityId = table.Column<Guid>(type: "uuid", nullable: true),
                DeduplicationKey = table.Column<string>(type: "character varying(160)", maxLength: 160, nullable: true),
                IsRead = table.Column<bool>(type: "boolean", nullable: false),
                ReadAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                UpdatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: true)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_Notifications", x => x.Id);
                table.ForeignKey(
                    name: "FK_Notifications_AspNetUsers_UserId",
                    column: x => x.UserId,
                    principalTable: "AspNetUsers",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "Offers",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uuid", nullable: false),
                ApplicationId = table.Column<Guid>(type: "uuid", nullable: false),
                IssuedByRecruiterId = table.Column<Guid>(type: "uuid", nullable: false),
                PositionTitle = table.Column<string>(type: "character varying(160)", maxLength: 160, nullable: false),
                SalaryAmount = table.Column<decimal>(type: "numeric(18,2)", precision: 18, scale: 2, nullable: true),
                SalaryCurrency = table.Column<string>(type: "character varying(10)", maxLength: 10, nullable: false),
                SalaryPeriod = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: true),
                ProposedJoiningDate = table.Column<DateOnly>(type: "date", nullable: true),
                ResponseDeadline = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                OfferMessage = table.Column<string>(type: "character varying(2000)", maxLength: 2000, nullable: true),
                Status = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                IssuedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                RespondedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                ConcurrencyStamp = table.Column<Guid>(type: "uuid", nullable: false),
                CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                UpdatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: true)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_Offers", x => x.Id);
                table.ForeignKey(
                    name: "FK_Offers_Applications_ApplicationId",
                    column: x => x.ApplicationId,
                    principalTable: "Applications",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Restrict);
                table.ForeignKey(
                    name: "FK_Offers_RecruiterProfiles_IssuedByRecruiterId",
                    column: x => x.IssuedByRecruiterId,
                    principalTable: "RecruiterProfiles",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Restrict);
            });

        migrationBuilder.CreateTable(
            name: "InterviewFeedbacks",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uuid", nullable: false),
                InterviewId = table.Column<Guid>(type: "uuid", nullable: false),
                RecruiterProfileId = table.Column<Guid>(type: "uuid", nullable: false),
                TechnicalRating = table.Column<int>(type: "integer", nullable: true),
                CommunicationRating = table.Column<int>(type: "integer", nullable: true),
                OverallRating = table.Column<int>(type: "integer", nullable: true),
                Strengths = table.Column<string>(type: "character varying(2000)", maxLength: 2000, nullable: false),
                ImprovementAreas = table.Column<string>(type: "character varying(2000)", maxLength: 2000, nullable: false),
                Comments = table.Column<string>(type: "character varying(2000)", maxLength: 2000, nullable: false),
                Recommendation = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                UpdatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: true)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_InterviewFeedbacks", x => x.Id);
                table.ForeignKey(
                    name: "FK_InterviewFeedbacks_Interviews_InterviewId",
                    column: x => x.InterviewId,
                    principalTable: "Interviews",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
                table.ForeignKey(
                    name: "FK_InterviewFeedbacks_RecruiterProfiles_RecruiterProfileId",
                    column: x => x.RecruiterProfileId,
                    principalTable: "RecruiterProfiles",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Restrict);
            });

        migrationBuilder.CreateIndex(
            name: "IX_InterviewFeedbacks_InterviewId_RecruiterProfileId",
            table: "InterviewFeedbacks",
            columns: new[] { "InterviewId", "RecruiterProfileId" },
            unique: true);

        migrationBuilder.CreateIndex(
            name: "IX_InterviewFeedbacks_RecruiterProfileId",
            table: "InterviewFeedbacks",
            column: "RecruiterProfileId");

        migrationBuilder.CreateIndex(
            name: "IX_Interviews_ApplicationId",
            table: "Interviews",
            column: "ApplicationId");

        migrationBuilder.CreateIndex(
            name: "IX_Interviews_NormalizedInterviewerKey",
            table: "Interviews",
            column: "NormalizedInterviewerKey");

        migrationBuilder.CreateIndex(
            name: "IX_Interviews_ScheduledByRecruiterId",
            table: "Interviews",
            column: "ScheduledByRecruiterId");

        migrationBuilder.CreateIndex(
            name: "IX_Interviews_Status_ScheduledStartAt",
            table: "Interviews",
            columns: new[] { "Status", "ScheduledStartAt" });

        migrationBuilder.CreateIndex(
            name: "IX_Notifications_UserId_DeduplicationKey",
            table: "Notifications",
            columns: new[] { "UserId", "DeduplicationKey" },
            unique: true,
            filter: "\"DeduplicationKey\" IS NOT NULL");

        migrationBuilder.CreateIndex(
            name: "IX_Notifications_UserId_IsRead_CreatedAt",
            table: "Notifications",
            columns: new[] { "UserId", "IsRead", "CreatedAt" });

        migrationBuilder.CreateIndex(
            name: "IX_Offers_ApplicationId",
            table: "Offers",
            column: "ApplicationId",
            unique: true,
            filter: "\"Status\" = 'Issued'");

        migrationBuilder.CreateIndex(
            name: "IX_Offers_IssuedByRecruiterId",
            table: "Offers",
            column: "IssuedByRecruiterId");
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropTable(
            name: "InterviewFeedbacks");

        migrationBuilder.DropTable(
            name: "Notifications");

        migrationBuilder.DropTable(
            name: "Offers");

        migrationBuilder.DropTable(
            name: "Interviews");
    }
}
