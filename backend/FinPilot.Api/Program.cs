using FinPilot.Api;
var builder = WebApplication.CreateBuilder(args);
builder.Services.AddSingleton<DebtCalculator>();
builder.Services.AddCors(options => options.AddPolicy("LocalExpo", policy =>
    policy.WithOrigins("http://localhost:8081", "http://localhost:19006").AllowAnyHeader().AllowAnyMethod()));
var app = builder.Build();
if (app.Environment.IsDevelopment()) app.UseCors("LocalExpo");
app.MapGet("/health", () => Results.Ok(new { status = "ok", mode = "stateless-planner" }));
app.MapPost("/api/strategy/debt", (DebtRequest request, DebtCalculator calculator) =>
{
    var errors = calculator.Validate(request);
    if (errors.Count > 0) return Results.ValidationProblem(errors);
    return Results.Ok(calculator.Calculate(request));
});
app.Run();
