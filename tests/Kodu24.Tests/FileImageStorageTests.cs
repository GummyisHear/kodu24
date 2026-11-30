using Kodu24.Api.Storage;
using Microsoft.AspNetCore.Hosting;
using Moq;

namespace Kodu24.Tests;

/// <summary>Piltide salvestamine päris failidena ajutises kaustas.</summary>
public class FileImageStorageTests : IDisposable
{
    private readonly string _root = Directory.CreateTempSubdirectory("kodu24-test-").FullName;
    private readonly FileImageStorage _storage;

    public FileImageStorageTests()
    {
        var env = new Mock<IWebHostEnvironment>();
        env.Setup(e => e.ContentRootPath).Returns(_root);
        _storage = new FileImageStorage(env.Object);
    }

    private string PathOf(string fileName) => Path.Combine(_root, FileImageStorage.FolderName, fileName);

    [Fact]
    public async Task SaveAsync_WritesContentUnderNewName_AndDeleteRemovesOnlyThatFile()
    {
        var first = await _storage.SaveAsync(new MemoryStream([1, 2, 3]), ".jpg");
        var second = await _storage.SaveAsync(new MemoryStream([4]), ".jpg");

        Assert.NotEqual(first, second);
        Assert.EndsWith(".jpg", first);
        Assert.Equal([1, 2, 3], await File.ReadAllBytesAsync(PathOf(first)));

        _storage.Delete(first);
        Assert.False(File.Exists(PathOf(first)));
        Assert.True(File.Exists(PathOf(second)));
    }

    [Fact]
    public void Delete_CannotReachOutsideUploadsFolder()
    {
        var outside = Path.Combine(_root, "kodu24.db");
        File.WriteAllText(outside, "oluline");

        _storage.Delete("../kodu24.db");

        Assert.True(File.Exists(outside));
    }

    [Fact]
    public void Delete_MissingFile_IsNotAnError()
    {
        Assert.Null(Record.Exception(() => _storage.Delete("pole-olemas.jpg")));
    }

    public void Dispose() => Directory.Delete(_root, recursive: true);
}
