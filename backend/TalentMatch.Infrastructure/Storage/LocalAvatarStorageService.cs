using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Hosting;
using TalentMatch.Application.Common;
using TalentMatch.Application.Interfaces;

namespace TalentMatch.Infrastructure.Storage;

public sealed class LocalAvatarStorageService : IAvatarStorageService
{
    public const long MaxAvatarBytes = 5 * 1024 * 1024; // 5 MB
    private const int MinDimension = 32;
    private const int MaxDimension = 4096;

    private readonly string _rootPath;

    public LocalAvatarStorageService(IConfiguration configuration, IHostEnvironment environment)
    {
        var configuredPath = configuration["Storage:AvatarPath"] ?? "App_Data/Avatars";
        _rootPath = Path.IsPathRooted(configuredPath)
            ? configuredPath
            : Path.GetFullPath(Path.Combine(environment.ContentRootPath, configuredPath));
        Directory.CreateDirectory(_rootPath);
    }

    public async Task<Result<StoredAvatarResult>> SaveAvatarAsync(
        Stream content,
        string originalFileName,
        long length,
        CancellationToken cancellationToken = default)
    {
        if (length <= 0 || length > MaxAvatarBytes)
        {
            return Result<StoredAvatarResult>.Failure(
                ErrorType.Validation,
                "Invalid image size",
                "Profile photo must be between 1 byte and 5 MB.");
        }

        using var ms = new MemoryStream();
        await content.CopyToAsync(ms, cancellationToken);
        var bytes = ms.ToArray();

        if (bytes.Length == 0 || bytes.Length > MaxAvatarBytes)
        {
            return Result<StoredAvatarResult>.Failure(
                ErrorType.Validation,
                "Invalid image size",
                "Profile photo must not exceed 5 MB.");
        }

        if (!TryInspectImage(bytes, out var ext, out var contentType, out var width, out var height))
        {
            return Result<StoredAvatarResult>.Failure(
                ErrorType.Validation,
                "Unsupported image format",
                "Please upload a valid JPEG, PNG, or WebP image.");
        }

        if (width < MinDimension || height < MinDimension || width > MaxDimension || height > MaxDimension)
        {
            return Result<StoredAvatarResult>.Failure(
                ErrorType.Validation,
                "Invalid image dimensions",
                $"Image dimensions must be between {MinDimension}x{MinDimension} and {MaxDimension}x{MaxDimension} pixels.");
        }

        var storageKey = $"{Guid.NewGuid():N}{ext}";
        var fullPath = Path.Combine(_rootPath, storageKey);
        await File.WriteAllBytesAsync(fullPath, bytes, cancellationToken);

        return Result<StoredAvatarResult>.Success(new StoredAvatarResult(storageKey, contentType));
    }

    public async Task<Result<(byte[] Bytes, string ContentType)>> ReadAvatarAsync(
        string storageKey,
        CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(storageKey) ||
            storageKey.IndexOfAny(Path.GetInvalidFileNameChars()) >= 0 ||
            storageKey.Contains(".."))
        {
            return Result<(byte[], string)>.Failure(
                ErrorType.NotFound,
                "Avatar not found",
                "Profile photo was not found.");
        }

        var fullPath = Path.Combine(_rootPath, Path.GetFileName(storageKey));
        if (!File.Exists(fullPath))
        {
            return Result<(byte[], string)>.Failure(
                ErrorType.NotFound,
                "Avatar not found",
                "Profile photo was not found.");
        }

        var bytes = await File.ReadAllBytesAsync(fullPath, cancellationToken);
        var ext = Path.GetExtension(fullPath).ToLowerInvariant();
        var contentType = ext switch
        {
            ".png" => "image/png",
            ".webp" => "image/webp",
            _ => "image/jpeg"
        };

        return Result<(byte[], string)>.Success((bytes, contentType));
    }

    public Task DeleteAvatarAsync(string? storageKey, CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(storageKey)) return Task.CompletedTask;
        var safeName = Path.GetFileName(storageKey);
        var fullPath = Path.Combine(_rootPath, safeName);
        if (File.Exists(fullPath))
        {
            File.Delete(fullPath);
        }
        return Task.CompletedTask;
    }

    internal static bool TryInspectImage(
        ReadOnlySpan<byte> data,
        out string extension,
        out string contentType,
        out int width,
        out int height)
    {
        extension = string.Empty;
        contentType = string.Empty;
        width = 0;
        height = 0;

        // PNG: 89 50 4E 47 0D 0A 1A 0A, IHDR at bytes 16..23
        if (data.Length >= 24 &&
            data[0] == 0x89 && data[1] == 0x50 && data[2] == 0x4E && data[3] == 0x47 &&
            data[4] == 0x0D && data[5] == 0x0A && data[6] == 0x1A && data[7] == 0x0A)
        {
            width = (data[16] << 24) | (data[17] << 16) | (data[18] << 8) | data[19];
            height = (data[20] << 24) | (data[21] << 16) | (data[22] << 8) | data[23];
            extension = ".png";
            contentType = "image/png";
            return width > 0 && height > 0;
        }

        // WebP: RIFF....WEBP
        if (data.Length >= 30 &&
            data[0] == (byte)'R' && data[1] == (byte)'I' && data[2] == (byte)'F' && data[3] == (byte)'F' &&
            data[8] == (byte)'W' && data[9] == (byte)'E' && data[10] == (byte)'B' && data[11] == (byte)'P')
        {
            if (data[12] == (byte)'V' && data[13] == (byte)'P' && data[14] == (byte)'8' && data[15] == (byte)' ')
            {
                width = ((data[27] & 0x3F) << 8) | data[26];
                height = ((data[29] & 0x3F) << 8) | data[28];
            }
            else if (data[12] == (byte)'V' && data[13] == (byte)'P' && data[14] == (byte)'8' && data[15] == (byte)'L')
            {
                uint b0 = data[21], b1 = data[22], b2 = data[23], b3 = data[24];
                width = (int)(((b1 & 0x3F) << 8) | b0) + 1;
                height = (int)(((b3 & 0x0F) << 10) | (b2 << 2) | ((b1 & 0xC0) >> 6)) + 1;
            }
            else if (data[12] == (byte)'V' && data[13] == (byte)'P' && data[14] == (byte)'8' && data[15] == (byte)'X')
            {
                width = 1 + (data[24] | (data[25] << 8) | (data[26] << 16));
                height = 1 + (data[27] | (data[28] << 8) | (data[29] << 16));
            }

            if (width > 0 && height > 0)
            {
                extension = ".webp";
                contentType = "image/webp";
                return true;
            }
        }

        // JPEG: FF D8 ... SOF0..SOF3 (FF C0..FF C3)
        if (data.Length >= 4 && data[0] == 0xFF && data[1] == 0xD8)
        {
            int i = 2;
            while (i + 9 < data.Length)
            {
                if (data[i] != 0xFF) break;
                byte marker = data[i + 1];
                if (marker == 0xD9 || marker == 0xDA) break;
                if (marker == 0x01 || (marker >= 0xD0 && marker <= 0xD7))
                {
                    i += 2;
                    continue;
                }
                int segLen = (data[i + 2] << 8) | data[i + 3];
                if (segLen < 2 || i + 2 + segLen > data.Length) break;
                if (marker >= 0xC0 && marker <= 0xC3)
                {
                    height = (data[i + 5] << 8) | data[i + 6];
                    width = (data[i + 7] << 8) | data[i + 8];
                    extension = ".jpg";
                    contentType = "image/jpeg";
                    return width > 0 && height > 0;
                }
                i += 2 + segLen;
            }
        }

        return false;
    }
}
