using System.Security.Cryptography;
using System.Text;

namespace Novira.Backend.Services;

// The 6-digit sign-in code (docs/product/App-Review.md A4, added 2026-12-06) — see
// MagicLinkToken.CodeHash for why it exists and what protects it.
public static class SignInCode
{
    public const int MaxAttempts = 5;

    public static string Generate() => RandomNumberGenerator.GetInt32(0, 1_000_000).ToString("D6");

    // Bound to the token's id, so the same code on two tokens hashes
    // differently.
    public static string Hash(Guid tokenId, string code) => TokenGenerator.Hash($"{tokenId:N}:{code}");

    // Accepts "123456", "123 456", "123-456"; anything else is null.
    public static string? Normalize(string? input)
    {
        if (input is null)
        {
            return null;
        }
        var digits = new StringBuilder();
        foreach (var c in input)
        {
            if (char.IsAsciiDigit(c))
            {
                digits.Append(c);
            }
            else if (c is not (' ' or '-'))
            {
                return null;
            }
        }
        return digits.Length == 6 ? digits.ToString() : null;
    }

    public static bool Matches(Guid tokenId, string code, string codeHash) =>
        CryptographicOperations.FixedTimeEquals(
            Encoding.ASCII.GetBytes(Hash(tokenId, code)),
            Encoding.ASCII.GetBytes(codeHash));

    // "123 456" — easier to read off an email and type.
    public static string Display(string code) => $"{code[..3]} {code[3..]}";
}
