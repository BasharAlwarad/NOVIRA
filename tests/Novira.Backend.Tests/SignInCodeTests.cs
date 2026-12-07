using Novira.Backend.Endpoints;
using Novira.Backend.Services;
using Xunit;

namespace Novira.Backend.Tests;

// The 6-digit sign-in code (docs/product/App-Review.md A4, added 2026-12-06).
public class SignInCodeTests
{
    [Fact]
    public void Generate_is_always_six_digits()
    {
        for (var i = 0; i < 1000; i++)
        {
            var code = SignInCode.Generate();
            Assert.Matches("^[0-9]{6}$", code);
        }
    }

    [Theory]
    [InlineData("123456", "123456")]
    [InlineData("123 456", "123456")]
    [InlineData(" 123-456 ", "123456")]
    [InlineData("012345", "012345")]
    [InlineData("12345", null)]
    [InlineData("1234567", null)]
    [InlineData("12a456", null)]
    [InlineData("١٢٣٤٥٦", null)] // Arabic-Indic digits aren't accepted (the email shows 0-9)
    [InlineData("", null)]
    [InlineData(null, null)]
    public void Normalize_accepts_spaces_and_dashes_only(string? input, string? expected)
    {
        Assert.Equal(expected, SignInCode.Normalize(input));
    }

    [Fact]
    public void Matches_only_the_same_code_on_the_same_token()
    {
        var tokenId = Guid.NewGuid();
        var hash = SignInCode.Hash(tokenId, "042137");

        Assert.True(SignInCode.Matches(tokenId, "042137", hash));
        Assert.False(SignInCode.Matches(tokenId, "042138", hash));
        Assert.False(SignInCode.Matches(Guid.NewGuid(), "042137", hash));
    }

    [Fact]
    public void Display_groups_three_and_three()
    {
        Assert.Equal("042 137", SignInCode.Display("042137"));
    }

    [Fact]
    public void Email_has_both_the_link_and_the_grouped_code()
    {
        var html = AuthEndpoints.BuildMagicLinkEmailHtml("http://localhost:3000/auth/verify?token=abc", "042137");

        Assert.Contains("href=\"http://localhost:3000/auth/verify?token=abc\"", html);
        Assert.Contains(">042 137<", html);
    }
}
