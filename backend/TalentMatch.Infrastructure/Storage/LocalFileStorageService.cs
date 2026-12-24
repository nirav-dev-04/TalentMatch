using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Hosting;
using TalentMatch.Application.Interfaces;

namespace TalentMatch.Infrastructure.Storage;

public sealed class LocalFileStorageService : IFileStorageService
{
    private readonly string _rootPath;

    public LocalFileStorageService(IConfiguration configuration, IHostEnvironment environment)
    {
        var configuredPath = configuration["Storage:ResumePath"];
        var basePath = string.IsNullOrWhiteSpace(configuredPath)
            ? Path.Combine(environment.ContentRootPath, "App_Data", "Resumes")
            : configuredPath;

        _rootPath = Path.GetFullPath(basePath);
        Directory.CreateDirectory(_rootPath);
    }

    public async Task<(string StoredFileName, string StoragePath)> SaveResumeAsync(
        Guid candidateProfileId,
        Stream content,
        CancellationToken cancellationToken = default)
    {
        var candidateFolder = Path.GetFullPath(Path.Combine(_rootPath, candidateProfileId.ToString("N")));
        EnsureWithinRoot(candidateFolder);
        Directory.CreateDirectory(candidateFolder);

        var storedFileName = $"{Guid.NewGuid():N}.pdf";
        var fullPath = Path.GetFullPath(Path.Combine(candidateFolder, storedFileName));
        EnsureWithinRoot(fullPath);

        if (content.CanSeek)
        {
            content.Position = 0;
        }

        await using var fileStream = new FileStream(
            fullPath,
            FileMode.CreateNew,
            FileAccess.Write,
            FileShare.None,
            bufferSize: 81920,
            useAsync: true);

        await content.CopyToAsync(fileStream, cancellationToken);

        var relativePath = Path.GetRelativePath(_rootPath, fullPath);
        return (storedFileName, relativePath);
    }

    public Task<Stream?> OpenReadAsync(string storagePath, CancellationToken cancellationToken = default)
    {
        var fullPath = ResolveSafePath(storagePath);
        if (!File.Exists(fullPath))
        {
            return Task.FromResult<Stream?>(null);
        }

        Stream stream = new FileStream(
            fullPath,
            FileMode.Open,
            FileAccess.Read,
            FileShare.Read,
            bufferSize: 81920,
            useAsync: true);

        return Task.FromResult<Stream?>(stream);
    }

    public Task DeleteAsync(string storagePath, CancellationToken cancellationToken = default)
    {
        var fullPath = ResolveSafePath(storagePath);
        if (File.Exists(fullPath))
        {
            File.Delete(fullPath);
        }

        return Task.CompletedTask;
    }

    private string ResolveSafePath(string storagePath)
    {
        var combined = Path.GetFullPath(Path.Combine(_rootPath, storagePath));
        EnsureWithinRoot(combined);
        return combined;
    }

    private void EnsureWithinRoot(string fullPath)
    {
        var rootWithSep = _rootPath.EndsWith(Path.DirectorySeparatorChar)
            ? _rootPath
            : _rootPath + Path.DirectorySeparatorChar;

        if (!fullPath.StartsWith(rootWithSep, StringComparison.OrdinalIgnoreCase) &&
            !string.Equals(fullPath, _rootPath, StringComparison.OrdinalIgnoreCase))
        {
            throw new InvalidOperationException("Invalid storage path.");
        }
    }
}
