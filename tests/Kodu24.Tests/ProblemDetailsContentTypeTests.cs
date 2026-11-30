using System.Net;
using System.Net.Http.Json;
using Kodu24.Api.Controllers;
using Kodu24.Api.Dtos;
using Kodu24.Api.Errors;
using Kodu24.Api.Services;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Moq;

namespace Kodu24.Tests;

/// <summary>Päris kontroller läbi MVC: vead on application/problem+json, tavalised vastused application/json.</summary>
public class ProblemDetailsContentTypeTests : IAsyncLifetime
{
    private readonly Mock<IAuthService> _auth = new();
    private IHost _host = null!;

    public async Task InitializeAsync()
    {
        _host = await new HostBuilder()
            .ConfigureWebHost(web => web
                .UseTestServer()
                .ConfigureServices(services =>
                {
                    services.AddSingleton(_auth.Object);
                    services.AddAuthorization();
                    services.AddControllers(options => options.Filters.Add(new ProblemDetailsContentTypeFilter()))
                        .AddApplicationPart(typeof(AuthController).Assembly);
                })
                .Configure(app => app.UseRouting().UseAuthorization().UseEndpoints(e => e.MapControllers())))
            .StartAsync();
    }

    public async Task DisposeAsync()
    {
        await _host.StopAsync();
        _host.Dispose();
    }

    [Fact]
    public async Task InvalidInput_ReturnsProblemJson()
    {
        var response = await _host.GetTestClient().PostAsJsonAsync("/api/auth/login", new { email = "", password = "" });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Equal("application/problem+json", response.Content.Headers.ContentType?.MediaType);
        _auth.Verify(a => a.LoginAsync(It.IsAny<LoginRequestDto>()), Times.Never);
    }

    [Fact]
    public async Task UnsupportedMediaType_ReturnsProblemJson()
    {
        var response = await _host.GetTestClient().PostAsync("/api/auth/login", new StringContent("tekst"));

        Assert.Equal(HttpStatusCode.UnsupportedMediaType, response.StatusCode);
        Assert.Equal("application/problem+json", response.Content.Headers.ContentType?.MediaType);
    }

    [Fact]
    public async Task SuccessfulResponse_StaysPlainJson()
    {
        _auth.Setup(a => a.LoginAsync(It.IsAny<LoginRequestDto>())).ReturnsAsync(new AuthResponseDto(
            "token", DateTime.UtcNow, new UserDto(4, "liis@kodu24.ee", "Liis", null, "Seeker", DateTime.UtcNow)));

        var response = await _host.GetTestClient().PostAsJsonAsync("/api/auth/login",
            new { email = "liis@kodu24.ee", password = "Parool123!" });

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal("application/json", response.Content.Headers.ContentType?.MediaType);
    }
}
