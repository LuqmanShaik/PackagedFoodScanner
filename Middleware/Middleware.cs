using System.Net;
using System.Text.Json;

namespace PFS_Major.Middleware
{
    public class ExceptionMiddleware
    {
        private readonly RequestDelegate _next;
        private readonly ILogger<ExceptionMiddleware> _logger;

        public ExceptionMiddleware(RequestDelegate next, ILogger<ExceptionMiddleware> logger)
        {
            _next   = next;
            _logger = logger;
        }

        public async Task InvokeAsync(HttpContext context)
        {
            try { await _next(context); }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Unhandled exception");
                context.Response.StatusCode  = (int)HttpStatusCode.InternalServerError;
                context.Response.ContentType = "application/json";
                await context.Response.WriteAsync(JsonSerializer.Serialize(new
                {
                    success = false,
                    message = "An internal server error occurred."
                }));
            }
        }
    }

    public class LoggingMiddleware
    {
        private readonly RequestDelegate _next;
        private readonly ILogger<LoggingMiddleware> _logger;

        public LoggingMiddleware(RequestDelegate next, ILogger<LoggingMiddleware> logger)
        {
            _next   = next;
            _logger = logger;
        }

        public async Task InvokeAsync(HttpContext context)
        {
            var start = DateTime.UtcNow;
            _logger.LogInformation("➡️  {Method} {Path} started at {Time}",
                context.Request.Method, context.Request.Path, start.ToString("HH:mm:ss"));
            await _next(context);
            var ms = (DateTime.UtcNow - start).TotalMilliseconds;
            _logger.LogInformation("✅ {Method} {Path} → {Status} in {Ms}ms",
                context.Request.Method, context.Request.Path, context.Response.StatusCode, (int)ms);
        }
    }
}