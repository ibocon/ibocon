using Xunit;

namespace Blog.PlaywrightTests;

public sealed class ProfileAvatarAssetTests
{
    [Fact]
    public void PublishedProfilePagesReferenceTheSameStaticImage()
    {
        var site = Path.GetFullPath(Path.Combine(AppContext.BaseDirectory, "../../../../../site"));
        var output = Path.Combine(site, "dist");
        const string image = "profile-avatar.png";

        var expectedImage = File.ReadAllBytes(Path.Combine(site, "public", image));
        var publishedImage = File.ReadAllBytes(Path.Combine(output, image));
        Assert.True(expectedImage.AsSpan().SequenceEqual(publishedImage), "Published image bytes differ.");

        foreach (var route in new[] { "about", "en/about", "resume", "en/resume" })
        {
            var html = File.ReadAllText(Path.Combine(output, route, "index.html"));
            Assert.True(html.Contains($"src=\"/{image}\"", StringComparison.Ordinal),
                $"The profile image is absent from the generated {route} page.");
        }
    }
}
