using MongoDB.Bson;
using MongoDB.Driver;
using SimaPay.Api.Contracts;
using SimaPay.Api.Models;
using SimaPay.Api.Validation;

namespace SimaPay.Api.Services;

/// <summary>Result of a write attempt, mapped to an HTTP status by the controller.</summary>
public enum ProfileWriteStatus
{
    Created,
    Updated,
    NotFound,
    Conflict,
}

public sealed record ProfileWriteResult(ProfileWriteStatus Status, Profile? Profile, string? ConflictField);

/// <summary>CRUD over the profiles collection.</summary>
public sealed class ProfileService
{
    private readonly IMongoCollection<Profile> _profiles;

    public ProfileService(IMongoDatabase database, ILogger<ProfileService> logger)
    {
        _profiles = database.GetCollection<Profile>("profiles");
        logger.LogInformation("ProfileService bound to collection {Collection}", _profiles.CollectionNamespace.CollectionName);
    }

    /// <summary>Creates the unique indexes required by the spec. Safe to call repeatedly.</summary>
    public async Task EnsureIndexesAsync(CancellationToken ct = default)
    {
        var emailIndex = new CreateIndexModel<Profile>(
            Builders<Profile>.IndexKeys.Ascending(p => p.Email),
            new CreateIndexOptions { Unique = true, Name = "ux_email" });
        var phoneIndex = new CreateIndexModel<Profile>(
            Builders<Profile>.IndexKeys.Ascending(p => p.Phone),
            new CreateIndexOptions { Unique = true, Name = "ux_phone" });
        await _profiles.Indexes.CreateManyAsync(new[] { emailIndex, phoneIndex }, ct);
    }

    public async Task<ProfileWriteResult> CreateAsync(CreateProfileRequest request, CancellationToken ct = default)
    {
        var now = DateTime.UtcNow;
        var profile = new Profile
        {
            Id = ObjectId.GenerateNewId().ToString(),
            FirstName = ProfileValidator.NormalizeName(request.FirstName),
            LastName = ProfileValidator.NormalizeName(request.LastName),
            Email = ProfileValidator.NormalizeEmail(request.Email),
            Phone = ProfileValidator.NormalizePhone(request.Phone),
            CreatedAt = now,
            UpdatedAt = now,
        };

        var conflict = await FindConflictAsync(profile.Email, profile.Phone, excludeId: null, ct);
        if (conflict is not null) return new ProfileWriteResult(ProfileWriteStatus.Conflict, null, conflict);

        try
        {
            await _profiles.InsertOneAsync(profile, cancellationToken: ct);
            return new ProfileWriteResult(ProfileWriteStatus.Created, profile, null);
        }
        catch (MongoWriteException ex) when (ex.WriteError?.Category == ServerErrorCategory.DuplicateKey)
        {
            // A concurrent insert won the race against the unique index.
            var field = ex.WriteError.Message.Contains("ux_phone", StringComparison.OrdinalIgnoreCase) ? "phone" : "email";
            return new ProfileWriteResult(ProfileWriteStatus.Conflict, null, field);
        }
    }

    public async Task<Profile?> GetAsync(string id, CancellationToken ct = default)
    {
        if (!ObjectId.TryParse(id, out _)) return null;
        return await _profiles.Find(p => p.Id == id).FirstOrDefaultAsync(ct);
    }

    public async Task<IReadOnlyList<Profile>> ListAsync(CancellationToken ct = default) =>
        await _profiles.Find(FilterDefinition<Profile>.Empty)
            .SortByDescending(p => p.CreatedAt)
            .ToListAsync(ct);

    public async Task<ProfileWriteResult> UpdateAsync(string id, UpdateProfileRequest request, CancellationToken ct = default)
    {
        if (!ObjectId.TryParse(id, out _)) return new ProfileWriteResult(ProfileWriteStatus.NotFound, null, null);

        var existing = await _profiles.Find(p => p.Id == id).FirstOrDefaultAsync(ct);
        if (existing is null) return new ProfileWriteResult(ProfileWriteStatus.NotFound, null, null);

        if (request.FirstName is not null) existing.FirstName = ProfileValidator.NormalizeName(request.FirstName);
        if (request.LastName is not null) existing.LastName = ProfileValidator.NormalizeName(request.LastName);
        if (request.Email is not null) existing.Email = ProfileValidator.NormalizeEmail(request.Email);
        if (request.Phone is not null) existing.Phone = ProfileValidator.NormalizePhone(request.Phone);
        existing.UpdatedAt = DateTime.UtcNow;

        var conflict = await FindConflictAsync(existing.Email, existing.Phone, excludeId: id, ct);
        if (conflict is not null) return new ProfileWriteResult(ProfileWriteStatus.Conflict, null, conflict);

        try
        {
            await _profiles.ReplaceOneAsync(p => p.Id == id, existing, cancellationToken: ct);
            return new ProfileWriteResult(ProfileWriteStatus.Updated, existing, null);
        }
        catch (MongoWriteException ex) when (ex.WriteError?.Category == ServerErrorCategory.DuplicateKey)
        {
            var field = ex.WriteError.Message.Contains("ux_phone", StringComparison.OrdinalIgnoreCase) ? "phone" : "email";
            return new ProfileWriteResult(ProfileWriteStatus.Conflict, null, field);
        }
    }

    public async Task<bool> DeleteAsync(string id, CancellationToken ct = default)
    {
        if (!ObjectId.TryParse(id, out _)) return false;
        var result = await _profiles.DeleteOneAsync(p => p.Id == id, ct);
        return result.DeletedCount > 0;
    }

    /// <summary>Returns the conflicting field name ("email"/"phone") or null.</summary>
    private async Task<string?> FindConflictAsync(string email, string phone, string? excludeId, CancellationToken ct)
    {
        var filter = Builders<Profile>.Filter.Or(
            Builders<Profile>.Filter.Eq(p => p.Email, email),
            Builders<Profile>.Filter.Eq(p => p.Phone, phone));
        if (excludeId is not null)
            filter = Builders<Profile>.Filter.And(filter, Builders<Profile>.Filter.Ne(p => p.Id, excludeId));

        var match = await _profiles.Find(filter).FirstOrDefaultAsync(ct);
        if (match is null) return null;
        return match.Email == email ? "email" : "phone";
    }
}
