using Microsoft.AspNetCore.Mvc;
using PFS_Major.DTOs;
using PFS_Major.Services;

namespace PFS_Major.Controllers
{
    [ApiController]
    [Route("api/analysis")]
    public class AnalysisController : ControllerBase
    {
        private readonly IAnalysisService _service;
        public AnalysisController(IAnalysisService service) { _service = service; }

        [HttpPost("analyze")]
        public async Task<IActionResult> Analyze(AnalyzeRequestDto dto) =>
            Ok(await _service.AnalyzeAsync(dto));
    }
}