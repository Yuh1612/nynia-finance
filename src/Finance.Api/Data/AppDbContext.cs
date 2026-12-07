using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage.ValueConversion;

namespace Finance.Api.Data;

public class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options)
{
    public DbSet<Account> Accounts => Set<Account>();
    public DbSet<Category> Categories => Set<Category>();
    public DbSet<Transaction> Transactions => Set<Transaction>();

    protected override void ConfigureConventions(ModelConfigurationBuilder b)
    {
        // SQLite drops DateTimeKind; everything is stored and read back as UTC
        b.Properties<DateTime>().HaveConversion<UtcConverter>();
    }

    protected override void OnModelCreating(ModelBuilder b)
    {
        b.Entity<Account>(e =>
        {
            e.Property(x => x.Name).HasMaxLength(100);
            e.Property(x => x.Type).HasConversion<string>().HasMaxLength(20);
            e.Property(x => x.Currency).HasMaxLength(3);
        });

        b.Entity<Category>(e =>
        {
            e.Property(x => x.Name).HasMaxLength(60);
            e.Property(x => x.Kind).HasConversion<string>().HasMaxLength(10);
            e.Property(x => x.Icon).HasMaxLength(16);
            e.Property(x => x.Keywords).HasMaxLength(500);
            e.HasData(DefaultCategories.All);
        });

        b.Entity<Transaction>(e =>
        {
            e.Property(x => x.Description).HasMaxLength(200);
            e.Property(x => x.Note).HasMaxLength(1000);
            e.Property(x => x.Source).HasConversion<string>().HasMaxLength(10);
            e.Property(x => x.Status).HasConversion<string>().HasMaxLength(10);
            e.HasOne(x => x.Account).WithMany().OnDelete(DeleteBehavior.Restrict);
            e.HasOne(x => x.Category).WithMany().OnDelete(DeleteBehavior.SetNull);
            e.HasIndex(x => x.OccurredAt);
            e.HasIndex(x => new { x.AccountId, x.OccurredAt });
            e.HasIndex(x => x.TransferGroupId);
        });
    }

    private class UtcConverter() : ValueConverter<DateTime, DateTime>(
        v => v.Kind == DateTimeKind.Utc ? v : v.ToUniversalTime(),
        v => DateTime.SpecifyKind(v, DateTimeKind.Utc));
}
