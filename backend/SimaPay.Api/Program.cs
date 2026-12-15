using MongoDB.Driver;
using SimaPay.Api.Services;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddControllers();
builder.Services.AddOpenApi();

// Connection settings come from configuration/environment only, never hard-coded.
var mongoConnection = builder.Configuration["Mongo:ConnectionString"]
    ?? Environment.GetEnvironmentVariable("MONGO_CONNECTION_STRING")
    ?? "mongodb://localhost:27017";
var mongoDatabase = builder.Configuration["Mongo:Database"]
    ?? Environment.GetEnvironmentVariable("MONGO_DATABASE")
    ?? "simapay";

builder.Services.AddSingleton<IMongoClient>(_ => new MongoClient(mongoConnection));
builder.Services.AddSingleton(sp =>
{
    var client = sp.GetRequiredService<IMongoClient>();
    return client.GetDatabase(mongoDatabase);
});
builder.Services.AddSingleton<ProfileService>();

var app = builder.Build();

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

app.UseAuthorization();
app.MapControllers();

app.MapGet("/health", async (IMongoDatabase database) =>
{
    try
    {
        await database.RunCommandAsync<MongoDB.Bson.BsonDocument>(
            new MongoDB.Bson.BsonDocument("ping", 1));
        return Results.Ok(new { status = "ok", database = database.DatabaseNamespace.DatabaseName });
    }
    catch (Exception ex)
    {
        return Results.Json(
            new { status = "degraded", error = ex.Message },
            statusCode: StatusCodes.Status503ServiceUnavailable);
    }
});

// Create the unique email/phone indexes once at startup; failures are logged, not fatal.
try
{
    var profiles = app.Services.GetRequiredService<ProfileService>();
    await profiles.EnsureIndexesAsync();
}
catch (Exception ex)
{
    app.Logger.LogWarning(ex, "Could not ensure MongoDB indexes at startup; they will be created on first write.");
}

app.Run();
