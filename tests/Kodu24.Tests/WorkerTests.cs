using Kodu24.Worker;
using Kodu24.Worker.Api;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Options;
using Moq;

namespace Kodu24.Tests;

/// <summary>Taustateenuse käivitaja: töö algab kohe ja viga ei peata teenust.</summary>
public class WorkerTests
{
    private readonly Mock<IKodu24ApiClient> _api = new();

    private Kodu24.Worker.Worker CreateWorker()
    {
        var services = new ServiceCollection();
        services.AddLogging();
        services.AddSingleton(_api.Object);
        services.AddScoped<HourlyJob>();
        return new Kodu24.Worker.Worker(
            services.BuildServiceProvider().GetRequiredService<IServiceScopeFactory>(),
            Options.Create(new ApiOptions { IntervalMinutes = 60 }),
            NullLogger<Kodu24.Worker.Worker>.Instance);
    }

    [Fact]
    public async Task Start_RunsJobImmediately_NotAfterFirstInterval()
    {
        var called = new TaskCompletionSource();
        _api.Setup(a => a.ExpireListingsAsync(It.IsAny<CancellationToken>()))
            .Callback(() => called.TrySetResult())
            .ReturnsAsync(new ExpireResult(0));
        _api.Setup(a => a.GetSavedSearchesAsync(It.IsAny<CancellationToken>())).ReturnsAsync([]);
        using var worker = CreateWorker();

        await worker.StartAsync(CancellationToken.None);

        await called.Task.WaitAsync(TimeSpan.FromSeconds(5));
        await worker.StopAsync(CancellationToken.None);
    }

    [Fact]
    public async Task FailedRun_DoesNotStopTheService()
    {
        // Nt API on maas: viga logitakse ja teenus jääb järgmist korda ootama.
        var called = new TaskCompletionSource();
        _api.Setup(a => a.ExpireListingsAsync(It.IsAny<CancellationToken>()))
            .Callback(() => called.TrySetResult())
            .ThrowsAsync(new HttpRequestException("API on maas"));
        using var worker = CreateWorker();

        await worker.StartAsync(CancellationToken.None);
        await called.Task.WaitAsync(TimeSpan.FromSeconds(5));

        // Kui viga pääseks välja, lõpeks ExecuteTask kohe; töötav teenus jääb taimerit ootama.
        var finished = await Task.WhenAny(worker.ExecuteTask!, Task.Delay(300));
        Assert.NotSame(worker.ExecuteTask, finished);
        await worker.StopAsync(CancellationToken.None);
    }
}
