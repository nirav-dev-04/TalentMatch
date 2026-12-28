using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace TalentMatch.Infrastructure.Migrations;

/// <inheritdoc />
public partial class _20261228055843_GoogleAuthenticationAndUserAvatars : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.AddColumn<string>(
            name: "AvatarPreference",
            table: "AspNetUsers",
            type: "character varying(24)",
            maxLength: 24,
            nullable: false,
            defaultValue: "Auto");

        migrationBuilder.AddColumn<DateTime>(
            name: "AvatarUpdatedAt",
            table: "AspNetUsers",
            type: "timestamp with time zone",
            nullable: true);

        migrationBuilder.AddColumn<string>(
            name: "CustomAvatarStorageKey",
            table: "AspNetUsers",
            type: "character varying(260)",
            maxLength: 260,
            nullable: true);

        migrationBuilder.AddColumn<string>(
            name: "GoogleAvatarUrl",
            table: "AspNetUsers",
            type: "character varying(1000)",
            maxLength: 1000,
            nullable: true);
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropColumn(
            name: "AvatarPreference",
            table: "AspNetUsers");

        migrationBuilder.DropColumn(
            name: "AvatarUpdatedAt",
            table: "AspNetUsers");

        migrationBuilder.DropColumn(
            name: "CustomAvatarStorageKey",
            table: "AspNetUsers");

        migrationBuilder.DropColumn(
            name: "GoogleAvatarUrl",
            table: "AspNetUsers");
    }
}
