namespace Finance.Api.Data;

public static class DefaultCategories
{
    // Fixed ids: seeded through migrations, so never renumber an existing entry
    public static readonly Category[] All =
    [
        Make(1, "Ăn uống", CategoryKind.Expense, "🍜", "highlands,phuc long,starbucks,cafe,coffee,grabfood,shopeefood,baemin"),
        Make(2, "Di chuyển", CategoryKind.Expense, "🛵", "grab,xanh sm,gojek,petrolimex,gui xe,vetc,epass"),
        Make(3, "Mua sắm", CategoryKind.Expense, "🛍️", "shopee,lazada,tiki,tiktok shop,uniqlo,winmart,bach hoa xanh,coopmart"),
        Make(4, "Hoá đơn", CategoryKind.Expense, "🧾", "evn,dien,nuoc,internet,fpt telecom,viettel,vnpt,mobifone,cuoc"),
        Make(5, "Nhà cửa", CategoryKind.Expense, "🏠", "tien nha,thue nha,chung cu"),
        Make(6, "Sức khoẻ", CategoryKind.Expense, "💊", "nha thuoc,pharmacity,long chau,benh vien,phong kham"),
        Make(7, "Giải trí", CategoryKind.Expense, "🎬", "cgv,lotte cinema,netflix,spotify,youtube,steam"),
        Make(8, "Giáo dục", CategoryKind.Expense, "📚", "hoc phi,khoa hoc,udemy,fahasa"),
        Make(9, "Quà tặng", CategoryKind.Expense, "🎁", "mung cuoi,sinh nhat"),
        Make(10, "Khác", CategoryKind.Expense, "📦", null),
        Make(11, "Thu nhập", CategoryKind.Income, "💰", "luong,salary,thuong,bonus"),
        Make(12, "Đầu tư", CategoryKind.Income, "📈", "co tuc,lai tien gui"),
    ];

    private static Category Make(int id, string name, CategoryKind kind, string icon, string? keywords) => new()
    {
        Id = id,
        Name = name,
        Kind = kind,
        Icon = icon,
        IsDefault = true,
        Keywords = keywords,
        SortOrder = id,
    };
}
