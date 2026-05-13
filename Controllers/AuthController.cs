using Microsoft.AspNetCore.Mvc;
using PFS_Major.DTOs;
using PFS_Major.Services;

namespace PFS_Major.Controllers
{
    [ApiController]
    [Route("api/auth")]
    public class AuthController : ControllerBase
    {
        private readonly IAuthService _service;
        public AuthController(IAuthService service) { _service = service; }

        [HttpPost("register")]
        public async Task<IActionResult> Register(RegisterDto dto) =>
            Ok(await _service.RegisterAsync(dto));

        [HttpPost("login")]
        public async Task<IActionResult> Login(LoginDto dto) =>
            Ok(await _service.LoginAsync(dto));
    }
}