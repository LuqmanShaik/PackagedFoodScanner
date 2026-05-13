using PFS_Major.DTOs;
using PFS_Major.Helpers;
using PFS_Major.Models;
using PFS_Major.Repositories;

namespace PFS_Major.Services
{
    public interface IAuthService
    {
        Task<ApiResponse<AuthResponseDto>> RegisterAsync(RegisterDto dto);
        Task<ApiResponse<AuthResponseDto>> LoginAsync(LoginDto dto);
    }

    public interface IFoodService
    {
        Task<ApiResponse<List<Food>>> GetAllAsync();
        Task<ApiResponse<Food>> GetByIdAsync(int id);
        Task<ApiResponse<Food>> CreateAsync(FoodDto dto);
        Task<ApiResponse<Food>> UpdateAsync(int id, FoodDto dto);
        Task<ApiResponse<bool>> DeleteAsync(int id);
    }

    public interface IAnalysisService
    {
        Task<ApiResponse<AnalysisResultDto>> AnalyzeAsync(AnalyzeRequestDto dto);
    }

    public interface IFeedbackService
    {
        Task<ApiResponse<List<FeedbackResponseDto>>> GetAllAsync();
        Task<ApiResponse<FeedbackResponseDto>> CreateAsync(FeedbackDto dto, int userId);
        Task<ApiResponse<bool>> DeleteAsync(int id);
    }

    public class AuthService : IAuthService
    {
        private readonly IUserRepository _repo;
        private readonly JwtHelper _jwt;

        public AuthService(IUserRepository repo, JwtHelper jwt)
        {
            _repo = repo;
            _jwt  = jwt;
        }

        public async Task<ApiResponse<AuthResponseDto>> RegisterAsync(RegisterDto dto)
        {
            if (await _repo.EmailExistsAsync(dto.Email))
                return ApiResponse<AuthResponseDto>.Fail("Email already exists");

            var user = new User
            {
                Name         = dto.Name,
                Email        = dto.Email,
                PasswordHash = BCrypt.Net.BCrypt.HashPassword(dto.Password),
                Role         = "User"
            };

            await _repo.CreateAsync(user);
            var token = _jwt.GenerateToken(user);
            return ApiResponse<AuthResponseDto>.Ok(new AuthResponseDto
            {
                Token = token, Name = user.Name, Email = user.Email, Role = user.Role
            });
        }

        public async Task<ApiResponse<AuthResponseDto>> LoginAsync(LoginDto dto)
        {
            var user = await _repo.GetByEmailAsync(dto.Email);
            if (user == null || !BCrypt.Net.BCrypt.Verify(dto.Password, user.PasswordHash))
                return ApiResponse<AuthResponseDto>.Fail("Invalid email or password");

            var token = _jwt.GenerateToken(user);
            return ApiResponse<AuthResponseDto>.Ok(new AuthResponseDto
            {
                Token = token, Name = user.Name, Email = user.Email, Role = user.Role
            });
        }
    }

    public class FoodService : IFoodService
    {
        private readonly IFoodRepository _repo;
        public FoodService(IFoodRepository repo) { _repo = repo; }

        public async Task<ApiResponse<List<Food>>> GetAllAsync() =>
            ApiResponse<List<Food>>.Ok(await _repo.GetAllAsync());

        public async Task<ApiResponse<Food>> GetByIdAsync(int id)
        {
            var food = await _repo.GetByIdAsync(id);
            return food == null ? ApiResponse<Food>.Fail("Food not found") : ApiResponse<Food>.Ok(food);
        }

        public async Task<ApiResponse<Food>> CreateAsync(FoodDto dto)
        {
            var food = new Food
            {
                ProductName   = dto.ProductName,
                Brand         = dto.Brand,
                Barcode       = dto.Barcode,
                Calories      = dto.Calories,
                Protein       = dto.Protein,
                Fat           = dto.Fat,
                Carbohydrates = dto.Carbohydrates,
                Sugar         = dto.Sugar,
                Salt          = dto.Salt,
                Category      = dto.Category,
                HealthScore   = CalculateHealthScore(dto)
            };
            return ApiResponse<Food>.Ok(await _repo.CreateAsync(food));
        }

        public async Task<ApiResponse<Food>> UpdateAsync(int id, FoodDto dto)
        {
            var food = await _repo.GetByIdAsync(id);
            if (food == null) return ApiResponse<Food>.Fail("Food not found");
            food.ProductName   = dto.ProductName;
            food.Brand         = dto.Brand;
            food.Barcode       = dto.Barcode;
            food.Calories      = dto.Calories;
            food.Protein       = dto.Protein;
            food.Fat           = dto.Fat;
            food.Carbohydrates = dto.Carbohydrates;
            food.Sugar         = dto.Sugar;
            food.Salt          = dto.Salt;
            food.Category      = dto.Category;
            food.HealthScore   = CalculateHealthScore(dto);
            return ApiResponse<Food>.Ok(await _repo.UpdateAsync(food));
        }

        public async Task<ApiResponse<bool>> DeleteAsync(int id)
        {
            await _repo.DeleteAsync(id);
            return ApiResponse<bool>.Ok(true);
        }

        private int CalculateHealthScore(FoodDto dto)
        {
            int score = 100;
            if (dto.Sugar > 20) score -= 30;
            else if (dto.Sugar > 10) score -= 15;
            if (dto.Salt > 2) score -= 25;
            else if (dto.Salt > 1) score -= 10;
            if (dto.Fat > 30) score -= 20;
            else if (dto.Fat > 15) score -= 10;
            if (dto.Protein > 10) score += 10;
            else if (dto.Protein > 5) score += 5;
            return Math.Max(0, Math.Min(100, score));
        }
    }

    public class AnalysisService : IAnalysisService
    {
        private readonly IFoodRepository _repo;
        public AnalysisService(IFoodRepository repo) { _repo = repo; }

        public async Task<ApiResponse<AnalysisResultDto>> AnalyzeAsync(AnalyzeRequestDto dto)
        {
            Food? food = null;
            if (!string.IsNullOrEmpty(dto.Barcode))
                food = await _repo.GetByBarcodeAsync(dto.Barcode);
            else if (!string.IsNullOrEmpty(dto.ProductName))
                food = await _repo.GetByNameAsync(dto.ProductName);

            if (food == null)
                return ApiResponse<AnalysisResultDto>.Fail("Product not found in database");

            var warnings = new List<string>();
            if (food.Sugar > 10)  warnings.Add("⚠ High sugar content");
            if (food.Salt > 2)    warnings.Add("⚠ High salt content");
            if (food.Fat > 30)    warnings.Add("⚠ High fat content");
            if (food.Calories > 500) warnings.Add("⚠ High calorie content");

            int riskLevel = food.HealthScore >= 80 ? 1 :
                            food.HealthScore >= 60 ? 2 :
                            food.HealthScore >= 40 ? 3 :
                            food.HealthScore >= 20 ? 4 : 5;

            string recommendation = food.HealthScore >= 80 ? "Healthy food choice. Safe to consume regularly." :
                                    food.HealthScore >= 60 ? "Moderately healthy. Consume in moderation." :
                                    food.HealthScore >= 40 ? "Unhealthy. Limit your intake." :
                                    "Avoid frequent consumption. Very unhealthy.";

            return ApiResponse<AnalysisResultDto>.Ok(new AnalysisResultDto
            {
                ProductName    = food.ProductName,
                Brand          = food.Brand,
                Calories       = food.Calories,
                Protein        = food.Protein,
                Fat            = food.Fat,
                Carbohydrates  = food.Carbohydrates,
                Sugar          = food.Sugar,
                Salt           = food.Salt,
                HealthScore    = food.HealthScore,
                RiskLevel      = riskLevel,
                Recommendation = recommendation,
                Warnings       = warnings
            });
        }
    }

    public class FeedbackService : IFeedbackService
    {
        private readonly IFeedbackRepository _repo;
        public FeedbackService(IFeedbackRepository repo) { _repo = repo; }

        public async Task<ApiResponse<List<FeedbackResponseDto>>> GetAllAsync()
        {
            var feedbacks = await _repo.GetAllAsync();
            return ApiResponse<List<FeedbackResponseDto>>.Ok(feedbacks.Select(f => new FeedbackResponseDto
            {
                Id        = f.Id,
                UserName  = f.User?.Name ?? "Unknown",
                Message   = f.Message,
                Rating    = f.Rating,
                CreatedAt = f.CreatedAt
            }).ToList());
        }

        public async Task<ApiResponse<FeedbackResponseDto>> CreateAsync(FeedbackDto dto, int userId)
        {
            var fb = new Feedback { UserId = userId, Message = dto.Message, Rating = dto.Rating };
            await _repo.CreateAsync(fb);
            return ApiResponse<FeedbackResponseDto>.Ok(new FeedbackResponseDto
            {
                Id = fb.Id, Message = fb.Message, Rating = fb.Rating, CreatedAt = fb.CreatedAt
            });
        }

        public async Task<ApiResponse<bool>> DeleteAsync(int id)
        {
            await _repo.DeleteAsync(id);
            return ApiResponse<bool>.Ok(true);
        }
    }
}