using Kodu24.Api.Data;
using Kodu24.Api.Entities;
using Kodu24.Api.Repositories;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;

namespace Kodu24.Tests;

/// <summary>
/// Isiklike andmete päringud (päringud, otsingud, teavitused) päris SQLite'iga. Teenuste testides on
/// repositooriumid mockitud, seega ainult siin on näha, kas SQL tagastab tõesti ainult õige kasutaja andmed.
/// </summary>
public class UserDataRepositoryTests : IDisposable
{
    private static readonly DateTime Now = new(2026, 11, 30, 12, 0, 0, DateTimeKind.Utc);

    private readonly SqliteConnection _connection;
    private readonly AppDbContext _db;
    private readonly User _mari = NewUser("mari@kodu24.ee", UserRole.Landlord);
    private readonly User _jaan = NewUser("jaan@kodu24.ee", UserRole.Landlord);
    private readonly User _liis = NewUser("liis@kodu24.ee", UserRole.Seeker);
    private readonly User _toomas = NewUser("toomas@kodu24.ee", UserRole.Seeker);
    private readonly SavedSearch _liisSearch;
    private readonly SavedSearch _toomasSearch;
    private readonly Listing _mariListing;
    private readonly Listing _jaanListing;

    public UserDataRepositoryTests()
    {
        _connection = new SqliteConnection("DataSource=:memory:");
        _connection.Open();
        _db = new AppDbContext(new DbContextOptionsBuilder<AppDbContext>().UseSqlite(_connection).Options);
        _db.Database.EnsureCreated();

        var district = new District { Name = "Kesklinn" };
        Listing NewListing(User landlord, string title, bool deleted = false) => new()
        {
            Landlord = landlord, District = district, Title = title, Address = "Tänav 1", Price = 500, Rooms = 2, AreaM2 = 40,
            CreatedAt = Now, ExpiresAt = Now.AddDays(30), IsDeleted = deleted,
        };
        _mariListing = NewListing(_mari, "Mari kuulutus");
        _jaanListing = NewListing(_jaan, "Jaani kuulutus");
        var deletedListing = NewListing(_mari, "Mari kustutatud kuulutus", deleted: true);

        SavedSearch NewSearch(User user, string name, int daysAgo, District? d = null) =>
            new() { User = user, Name = name, District = d, CreatedAt = Now.AddDays(-daysAgo), LastNotifiedAt = Now };
        _liisSearch = NewSearch(_liis, "Liisi vana", 2, district);
        _toomasSearch = NewSearch(_toomas, "Toomase otsing", 0);

        Inquiry NewInquiry(Listing listing, string message, int hoursAgo) =>
            new() { Listing = listing, Seeker = _liis, Message = message, CreatedAt = Now.AddHours(-hoursAgo) };
        Notification NewNotification(SavedSearch search, Listing listing, string message, int hoursAgo) =>
            new() { User = search.User, SavedSearch = search, Listing = listing, Message = message, CreatedAt = Now.AddHours(-hoursAgo) };

        // Järjekord on meelega segi: ID järgi sortimine annaks vale tulemuse.
        _db.AddRange(
            NewSearch(_liis, "Liisi uus", 1),
            NewInquiry(_mariListing, "uuem", 1),
            NewInquiry(_mariListing, "vanem", 5),
            NewInquiry(_jaanListing, "Jaanile", 3),
            NewInquiry(deletedListing, "kustutatud kuulutusele", 2),
            NewNotification(_liisSearch, _jaanListing, "uuem teade", 1),
            NewNotification(_liisSearch, _mariListing, "vanem teade", 5),
            NewNotification(_liisSearch, deletedListing, "kustutatud kuulutuse teade", 2),
            NewNotification(_toomasSearch, _mariListing, "Toomase teade", 3));
        _db.SaveChanges();
        _db.ChangeTracker.Clear();
    }

    private static User NewUser(string email, UserRole role) =>
        new() { Email = email, FullName = email, PasswordHash = "x", Role = role };

    [Fact]
    public async Task Inquiries_LandlordGetsOnlyOwn_NewestFirst_WithoutDeletedListings()
    {
        var inquiries = await new InquiryRepository(_db).GetReceivedAsync(_mari.Id);

        Assert.Equal(["uuem", "vanem"], inquiries.Select(i => i.Message));
        // DTO vajab kuulutust ja saatjat, seega peavad need olema kaasa loetud.
        Assert.All(inquiries, i => Assert.Equal("liis@kodu24.ee", i.Seeker.Email));
        Assert.All(inquiries, i => Assert.Equal("Mari kuulutus", i.Listing.Title));
    }

    [Fact]
    public async Task Inquiries_WithoutLandlordFilter_ReturnsAllLandlords()
    {
        var inquiries = await new InquiryRepository(_db).GetReceivedAsync(null);

        Assert.Equal(["uuem", "Jaanile", "vanem"], inquiries.Select(i => i.Message));
    }

    [Fact]
    public async Task Notifications_UserGetsOnlyOwn_NewestFirst_WithoutDeletedListings()
    {
        var notifications = await new NotificationRepository(_db).GetByUserAsync(_liis.Id);

        Assert.Equal(["uuem teade", "vanem teade"], notifications.Select(n => n.Message));
    }

    [Fact]
    public async Task Notifications_AlreadyNotifiedIds_AreLimitedToTheSameSearch()
    {
        // Sama kuulutus võib sobida mitme otsinguga; topeltteadet kontrollitakse otsingu kaupa.
        var ids = await new NotificationRepository(_db)
            .GetNotifiedListingIdsAsync(_toomasSearch.Id, [_mariListing.Id, _jaanListing.Id]);

        Assert.Equal([_mariListing.Id], ids);
    }

    [Fact]
    public async Task SavedSearches_UserGetsOnlyOwn_NewestFirst()
    {
        var repo = new SavedSearchRepository(_db);

        var searches = await repo.GetByUserAsync(_liis.Id);

        Assert.Equal(["Liisi uus", "Liisi vana"], searches.Select(s => s.Name));
        Assert.Equal("Kesklinn", searches[1].District?.Name);
        Assert.Equal(2, await repo.CountByUserAsync(_liis.Id));
    }

    [Fact]
    public async Task SavedSearches_WorkerGetsEveryonesSearches()
    {
        var searches = await new SavedSearchRepository(_db).GetAllWithDistrictAsync();

        Assert.Equal(3, searches.Count);
    }

    [Fact]
    public async Task DeletingSavedSearch_DeletesItsNotifications_ButNotOthers()
    {
        var repo = new SavedSearchRepository(_db);
        repo.Remove((await repo.GetWithDistrictAsync(_liisSearch.Id))!);
        await repo.SaveChangesAsync();

        var left = await _db.Notifications.IgnoreQueryFilters().Select(n => n.Message).ToListAsync();
        Assert.Equal(["Toomase teade"], left);
    }

    [Fact]
    public async Task DateTimes_AreReadBackAsUtc()
    {
        // Ilma UTC märgita puuduks JSON-is "Z" ja brauser näitaks aega 2–3 tundi valesti.
        var inquiry = (await new InquiryRepository(_db).GetReceivedAsync(_mari.Id))[0];

        Assert.Equal(DateTimeKind.Utc, inquiry.CreatedAt.Kind);
        Assert.Equal(Now.AddHours(-1), inquiry.CreatedAt);
    }

    [Theory]
    [InlineData("liis@kodu24.ee")]
    [InlineData("  LIIS@Kodu24.ee ")]
    public async Task Users_AreFoundByEmail_IgnoringCaseAndSpaces(string email)
    {
        var user = await new UserRepository(_db).GetByEmailAsync(email);

        Assert.Equal(_liis.Id, user?.Id);
    }

    public void Dispose()
    {
        _db.Dispose();
        _connection.Dispose();
    }
}
