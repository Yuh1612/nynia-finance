using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

#pragma warning disable CA1814 // Prefer jagged arrays over multidimensional

namespace Finance.Api.Data.Migrations
{
    /// <inheritdoc />
    public partial class Phase1Ledger : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "Accounts",
                columns: table => new
                {
                    Id = table.Column<int>(type: "INTEGER", nullable: false)
                        .Annotation("Sqlite:Autoincrement", true),
                    Name = table.Column<string>(type: "TEXT", maxLength: 100, nullable: false),
                    Type = table.Column<string>(type: "TEXT", maxLength: 20, nullable: false),
                    Currency = table.Column<string>(type: "TEXT", maxLength: 3, nullable: false),
                    OpeningBalance = table.Column<long>(type: "INTEGER", nullable: false),
                    OpeningAt = table.Column<DateTime>(type: "TEXT", nullable: false),
                    Archived = table.Column<bool>(type: "INTEGER", nullable: false),
                    SortOrder = table.Column<int>(type: "INTEGER", nullable: false),
                    CreatedAt = table.Column<DateTime>(type: "TEXT", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Accounts", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "Categories",
                columns: table => new
                {
                    Id = table.Column<int>(type: "INTEGER", nullable: false)
                        .Annotation("Sqlite:Autoincrement", true),
                    Name = table.Column<string>(type: "TEXT", maxLength: 60, nullable: false),
                    Kind = table.Column<string>(type: "TEXT", maxLength: 10, nullable: false),
                    Icon = table.Column<string>(type: "TEXT", maxLength: 16, nullable: true),
                    IsDefault = table.Column<bool>(type: "INTEGER", nullable: false),
                    Keywords = table.Column<string>(type: "TEXT", maxLength: 500, nullable: true),
                    SortOrder = table.Column<int>(type: "INTEGER", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Categories", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "Transactions",
                columns: table => new
                {
                    Id = table.Column<long>(type: "INTEGER", nullable: false)
                        .Annotation("Sqlite:Autoincrement", true),
                    AccountId = table.Column<int>(type: "INTEGER", nullable: false),
                    Amount = table.Column<long>(type: "INTEGER", nullable: false),
                    OccurredAt = table.Column<DateTime>(type: "TEXT", nullable: false),
                    Description = table.Column<string>(type: "TEXT", maxLength: 200, nullable: false),
                    CategoryId = table.Column<int>(type: "INTEGER", nullable: true),
                    ExcludeFromStats = table.Column<bool>(type: "INTEGER", nullable: false),
                    TransferGroupId = table.Column<Guid>(type: "TEXT", nullable: true),
                    Source = table.Column<string>(type: "TEXT", maxLength: 10, nullable: false),
                    Status = table.Column<string>(type: "TEXT", maxLength: 10, nullable: false),
                    Note = table.Column<string>(type: "TEXT", maxLength: 1000, nullable: true),
                    CreatedAt = table.Column<DateTime>(type: "TEXT", nullable: false),
                    UpdatedAt = table.Column<DateTime>(type: "TEXT", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Transactions", x => x.Id);
                    table.ForeignKey(
                        name: "FK_Transactions_Accounts_AccountId",
                        column: x => x.AccountId,
                        principalTable: "Accounts",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_Transactions_Categories_CategoryId",
                        column: x => x.CategoryId,
                        principalTable: "Categories",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.InsertData(
                table: "Categories",
                columns: new[] { "Id", "Icon", "IsDefault", "Keywords", "Kind", "Name", "SortOrder" },
                values: new object[,]
                {
                    { 1, "🍜", true, "highlands,phuc long,starbucks,cafe,coffee,grabfood,shopeefood,baemin", "Expense", "Ăn uống", 1 },
                    { 2, "🛵", true, "grab,xanh sm,gojek,petrolimex,gui xe,vetc,epass", "Expense", "Di chuyển", 2 },
                    { 3, "🛍️", true, "shopee,lazada,tiki,tiktok shop,uniqlo,winmart,bach hoa xanh,coopmart", "Expense", "Mua sắm", 3 },
                    { 4, "🧾", true, "evn,dien,nuoc,internet,fpt telecom,viettel,vnpt,mobifone,cuoc", "Expense", "Hoá đơn", 4 },
                    { 5, "🏠", true, "tien nha,thue nha,chung cu", "Expense", "Nhà cửa", 5 },
                    { 6, "💊", true, "nha thuoc,pharmacity,long chau,benh vien,phong kham", "Expense", "Sức khoẻ", 6 },
                    { 7, "🎬", true, "cgv,lotte cinema,netflix,spotify,youtube,steam", "Expense", "Giải trí", 7 },
                    { 8, "📚", true, "hoc phi,khoa hoc,udemy,fahasa", "Expense", "Giáo dục", 8 },
                    { 9, "🎁", true, "mung cuoi,sinh nhat", "Expense", "Quà tặng", 9 },
                    { 10, "📦", true, null, "Expense", "Khác", 10 },
                    { 11, "💰", true, "luong,salary,thuong,bonus", "Income", "Thu nhập", 11 },
                    { 12, "📈", true, "co tuc,lai tien gui", "Income", "Đầu tư", 12 }
                });

            migrationBuilder.CreateIndex(
                name: "IX_Transactions_AccountId_OccurredAt",
                table: "Transactions",
                columns: new[] { "AccountId", "OccurredAt" });

            migrationBuilder.CreateIndex(
                name: "IX_Transactions_CategoryId",
                table: "Transactions",
                column: "CategoryId");

            migrationBuilder.CreateIndex(
                name: "IX_Transactions_OccurredAt",
                table: "Transactions",
                column: "OccurredAt");

            migrationBuilder.CreateIndex(
                name: "IX_Transactions_TransferGroupId",
                table: "Transactions",
                column: "TransferGroupId");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "Transactions");

            migrationBuilder.DropTable(
                name: "Accounts");

            migrationBuilder.DropTable(
                name: "Categories");
        }
    }
}
