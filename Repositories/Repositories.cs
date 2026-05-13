using Microsoft.EntityFrameworkCore;
using PFS_Major.Data;
using PFS_Major.Models;

namespace PFS_Major.Repositories
{
    public interface IUserRepository
    {
        Task<User?> GetByEmailAsync(string email);
        Task<User?> GetByIdAsync(int id);
        Task<User> CreateAsync(User user);
        Task<bool> EmailExistsAsync(string email);
    }

    public interface IFoodRepository
    {
        Task<List<Food>> GetAllAsync();
        Task<Food?> GetByIdAsync(int id);
        Task<Food?> GetByNameAsync(string name);
        Task<Food?> GetByBarcodeAsync(string barcode);
        Task<Food> CreateAsync(Food food);
        Task<Food> UpdateAsync(Food food);
        Task DeleteAsync(int id);
    }

    public interface IFeedbackRepository
    {
        Task<List<Feedback>> GetAllAsync();
        Task<Feedback> CreateAsync(Feedback feedback);
        Task DeleteAsync(int id);
    }

    public class UserRepository : IUserRepository
    {
        private readonly AppDbContext _db;
        public UserRepository(AppDbContext db) { _db = db; }

        public async Task<User?> GetByEmailAsync(string email) =>
            await _db.Users.FirstOrDefaultAsync(u => u.Email == email);

        public async Task<User?> GetByIdAsync(int id) =>
            await _db.Users.FindAsync(id);

        public async Task<User> CreateAsync(User user)
        {
            _db.Users.Add(user);
            await _db.SaveChangesAsync();
            return user;
        }

        public async Task<bool> EmailExistsAsync(string email) =>
            await _db.Users.AnyAsync(u => u.Email == email);
    }

    public class FoodRepository : IFoodRepository
    {
        private readonly AppDbContext _db;
        public FoodRepository(AppDbContext db) { _db = db; }

        public async Task<List<Food>> GetAllAsync() => await _db.Foods.ToListAsync();

        public async Task<Food?> GetByIdAsync(int id) => await _db.Foods.FindAsync(id);

        public async Task<Food?> GetByNameAsync(string name) =>
            await _db.Foods.FirstOrDefaultAsync(f => f.ProductName.ToLower().Contains(name.ToLower()));

        public async Task<Food?> GetByBarcodeAsync(string barcode) =>
            await _db.Foods.FirstOrDefaultAsync(f => f.Barcode == barcode);

        public async Task<Food> CreateAsync(Food food)
        {
            _db.Foods.Add(food);
            await _db.SaveChangesAsync();
            return food;
        }

        public async Task<Food> UpdateAsync(Food food)
        {
            _db.Foods.Update(food);
            await _db.SaveChangesAsync();
            return food;
        }

        public async Task DeleteAsync(int id)
        {
            var food = await _db.Foods.FindAsync(id);
            if (food != null) { _db.Foods.Remove(food); await _db.SaveChangesAsync(); }
        }
    }

    public class FeedbackRepository : IFeedbackRepository
    {
        private readonly AppDbContext _db;
        public FeedbackRepository(AppDbContext db) { _db = db; }

        public async Task<List<Feedback>> GetAllAsync() =>
            await _db.Feedbacks.Include(f => f.User).ToListAsync();

        public async Task<Feedback> CreateAsync(Feedback feedback)
        {
            _db.Feedbacks.Add(feedback);
            await _db.SaveChangesAsync();
            return feedback;
        }

        public async Task DeleteAsync(int id)
        {
            var fb = await _db.Feedbacks.FindAsync(id);
            if (fb != null) { _db.Feedbacks.Remove(fb); await _db.SaveChangesAsync(); }
        }
    }
}