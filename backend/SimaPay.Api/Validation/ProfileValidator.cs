using System.Globalization;
using System.Text.RegularExpressions;

namespace SimaPay.Api.Validation;

/// <summary>Validates and normalizes profile fields.</summary>
public static partial class ProfileValidator
{
    private const int MaxNameLength = 100;
    private const int MaxEmailLength = 254;

    [GeneratedRegex(@"^[A-Za-zÀ-ÿА-яЁёƏəŞşÇçĞğİıÖöÜü\s'\-]{1,100}$")]
    private static partial Regex NameRegex();

    [GeneratedRegex(@"^[^@\s]+@[^@\s]+\.[A-Za-z]{2,}$")]
    private static partial Regex EmailRegex();

    [GeneratedRegex(@"^\+[1-9]\d{7,14}$")]
    private static partial Regex PhoneRegex();

    /// <summary>
    /// Returns a dictionary of field → error; empty when the input is valid.
    /// When <paramref name="partial"/> is true, empty fields are skipped because
    /// an update may omit them (the existing value is kept).
    /// </summary>
    public static Dictionary<string, string> Validate(
        string firstName, string lastName, string email, string phone, bool partial = false)
    {
        var errors = new Dictionary<string, string>();

        ValidateName(firstName, "firstName", "First name", partial, errors);
        ValidateName(lastName, "lastName", "Last name", partial, errors);

        var normalizedEmail = NormalizeEmail(email);
        if (normalizedEmail.Length == 0)
        {
            if (!partial) errors["email"] = "Email is required.";
        }
        else if (normalizedEmail.Length > MaxEmailLength) errors["email"] = $"Email must be at most {MaxEmailLength} characters.";
        else if (!EmailRegex().IsMatch(normalizedEmail)) errors["email"] = "Email format is invalid.";

        var normalizedPhone = NormalizePhone(phone);
        if (normalizedPhone.Length == 0)
        {
            if (!partial) errors["phone"] = "Phone is required.";
        }
        else if (!PhoneRegex().IsMatch(normalizedPhone)) errors["phone"] = "Phone must be in E.164 format, e.g. +994501234567.";

        return errors;
    }

    private static void ValidateName(string value, string field, string label, bool partial, Dictionary<string, string> errors)
    {
        var name = (value ?? string.Empty).Trim();
        if (name.Length == 0)
        {
            if (!partial) errors[field] = $"{label} is required.";
        }
        else if (name.Length > MaxNameLength) errors[field] = $"{label} must be at most {MaxNameLength} characters.";
        else if (!NameRegex().IsMatch(name)) errors[field] = $"{label} must contain only letters, spaces, hyphens or apostrophes.";
    }

    public static string NormalizeEmail(string? email) =>
        (email ?? string.Empty).Trim().ToLowerInvariant();

    /// <summary>Strips spaces, dashes and parentheses; keeps a leading '+'.</summary>
    public static string NormalizePhone(string? phone)
    {
        if (string.IsNullOrWhiteSpace(phone)) return string.Empty;
        var raw = phone.Trim();
        var hasPlus = raw.StartsWith('+');
        var digits = new string(raw.Where(char.IsDigit).ToArray());
        return hasPlus ? "+" + digits : digits;
    }

    public static string NormalizeName(string? name) =>
        CultureInfo.InvariantCulture.TextInfo.ToTitleCase((name ?? string.Empty).Trim().ToLowerInvariant());
}
