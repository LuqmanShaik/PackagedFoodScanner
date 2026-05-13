using Microsoft.EntityFrameworkCore;
using PFS_Major.Models;

namespace PFS_Major.Data
{
    public class AppDbContext : DbContext
    {
        public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) { }

        public DbSet<User> Users => Set<User>();
        public DbSet<Food> Foods => Set<Food>();
        public DbSet<NutritionAnalysis> NutritionAnalyses => Set<NutritionAnalysis>();
        public DbSet<Feedback> Feedbacks => Set<Feedback>();

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            base.OnModelCreating(modelBuilder);

            modelBuilder.Entity<User>().HasData(new User
            {
                Id = 1,
                Name = "Admin",
                Email = "admin@pfs.com",
                PasswordHash = "$2a$11$zE5WMHKpXBMHPJDelinqueTFBKpkTBORGBBYBDqFJHbhNDGQKG3Aq",
                Role = "Admin",
                CreatedAt = new DateTime(2025, 1, 1)
            });

            modelBuilder.Entity<Food>().HasData(
                new Food { Id=1, ProductName="Maggi Noodles", Brand="Nestle", Barcode="8901058001323", Calories=350, Protein=8, Fat=14, Carbohydrates=48, Sugar=2, Salt=2.5, HealthScore=45, Category="Instant Food" },
                new Food { Id=2, ProductName="Amul Butter", Brand="Amul", Barcode="8901063000018", Calories=720, Protein=1, Fat=81, Carbohydrates=1, Sugar=0.5, Salt=1.5, HealthScore=40, Category="Dairy" },
                new Food { Id=3, ProductName="Quaker Oats", Brand="PepsiCo", Barcode="8901072000027", Calories=370, Protein=13, Fat=7, Carbohydrates=66, Sugar=1, Salt=0.5, HealthScore=85, Category="Cereals" },
                new Food { Id=4, ProductName="Lays Classic", Brand="PepsiCo", Barcode="8901063000025", Calories=536, Protein=7, Fat=34, Carbohydrates=53, Sugar=0.5, Salt=1.8, HealthScore=25, Category="Snacks" },
                new Food { Id=5, ProductName="Greek Yogurt", Brand="Epigamia", Barcode="8901072000034", Calories=100, Protein=10, Fat=3, Carbohydrates=8, Sugar=6, Salt=0.1, HealthScore=80, Category="Dairy" },
                new Food { Id=6, ProductName="Britannia Marie Gold", Brand="Britannia", Barcode="8901063000032", Calories=423, Protein=8, Fat=10, Carbohydrates=74, Sugar=12, Salt=0.8, HealthScore=55, Category="Biscuits" },
                new Food { Id=7, ProductName="KitKat", Brand="Nestle", Barcode="8901058001330", Calories=518, Protein=6, Fat=27, Carbohydrates=63, Sugar=48, Salt=0.2, HealthScore=20, Category="Chocolate" },
                new Food { Id=8, ProductName="Tropicana Orange Juice", Brand="PepsiCo", Barcode="8901063000049", Calories=45, Protein=1, Fat=0, Carbohydrates=10, Sugar=9, Salt=0.1, HealthScore=60, Category="Beverages" }
            );
        }
    }
}