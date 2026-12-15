using Microsoft.AspNetCore.Mvc;
using MongoDB.Bson;
using SimaPay.Api.Contracts;
using SimaPay.Api.Models;
using SimaPay.Api.Services;
using SimaPay.Api.Validation;

namespace SimaPay.Api.Controllers;

[ApiController]
[Route("api/profiles")]
public sealed class ProfilesController : ControllerBase
{
    private readonly ProfileService _profiles;

    public ProfilesController(ProfileService profiles)
    {
        _profiles = profiles;
    }

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] CreateProfileRequest request, CancellationToken ct)
    {
        var errors = ProfileValidator.Validate(request.FirstName, request.LastName, request.Email, request.Phone);
        if (errors.Count > 0) return BadRequest(new ValidationErrorResponse { Errors = errors });

        var result = await _profiles.CreateAsync(request, ct);
        return result.Status switch
        {
            ProfileWriteStatus.Created => CreatedAtAction(nameof(GetById), new { id = result.Profile!.Id }, ToResponse(result.Profile)),
            ProfileWriteStatus.Conflict => Conflict(new { message = $"A profile with this {result.ConflictField} already exists.", field = result.ConflictField }),
            _ => StatusCode(StatusCodes.Status503ServiceUnavailable, new { message = "Profile could not be created." }),
        };
    }

    [HttpGet("{id}")]
    public async Task<IActionResult> GetById(string id, CancellationToken ct)
    {
        if (!ObjectId.TryParse(id, out _))
            return BadRequest(new { message = "Profile id is not a valid ObjectId." });

        var profile = await _profiles.GetAsync(id, ct);
        return profile is null ? NotFound(new { message = "Profile not found." }) : Ok(ToResponse(profile));
    }

    [HttpGet]
    public async Task<IActionResult> List(CancellationToken ct)
    {
        var profiles = await _profiles.ListAsync(ct);
        return Ok(profiles.Select(ToResponse));
    }

    [HttpPut("{id}")]
    public async Task<IActionResult> Update(string id, [FromBody] UpdateProfileRequest request, CancellationToken ct)
    {
        if (!ObjectId.TryParse(id, out _))
            return BadRequest(new { message = "Profile id is not a valid ObjectId." });

        var errors = ProfileValidator.Validate(
            request.FirstName ?? string.Empty,
            request.LastName ?? string.Empty,
            request.Email ?? string.Empty,
            request.Phone ?? string.Empty,
            partial: true);
        if (errors.Count > 0) return BadRequest(new ValidationErrorResponse { Errors = errors });

        var result = await _profiles.UpdateAsync(id, request, ct);
        return result.Status switch
        {
            ProfileWriteStatus.Updated => Ok(ToResponse(result.Profile!)),
            ProfileWriteStatus.NotFound => NotFound(new { message = "Profile not found." }),
            ProfileWriteStatus.Conflict => Conflict(new { message = $"A profile with this {result.ConflictField} already exists.", field = result.ConflictField }),
            _ => StatusCode(StatusCodes.Status503ServiceUnavailable, new { message = "Profile could not be updated." }),
        };
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> Delete(string id, CancellationToken ct)
    {
        if (!ObjectId.TryParse(id, out _))
            return BadRequest(new { message = "Profile id is not a valid ObjectId." });

        var deleted = await _profiles.DeleteAsync(id, ct);
        return deleted ? NoContent() : NotFound(new { message = "Profile not found." });
    }

    private static ProfileResponse ToResponse(Profile profile) => new()
    {
        Id = profile.Id,
        FirstName = profile.FirstName,
        LastName = profile.LastName,
        Email = profile.Email,
        Phone = profile.Phone,
        CreatedAt = profile.CreatedAt,
        UpdatedAt = profile.UpdatedAt,
    };
}
