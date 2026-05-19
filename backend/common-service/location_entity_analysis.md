# 🔍 Phân tích Entity Location — Tích hợp Elasticsearch

## Tổng quan

Bạn đề xuất thêm **6 field mới** vào `Location` entity và bổ sung database indexes. Dưới đây là phân tích chi tiết từng thay đổi.

---

## 1. Đánh giá từng field mới

### ✅ `@Enumerated(EnumType.STRING)` trên `level`

| Trước | Sau |
|---|---|
| Dùng `LocationLevelConverter` (implicit) lưu `"CTR"`, `"PRO"` | Dùng `EnumType.STRING` lưu `"COUNTRY"`, `"PROVINCE"` |

> [!WARNING]
> **Breaking Change** — Hiện tại bạn đang có [LocationLevelConverter](file:///home/aresky/Documents/git/thworld-wfm/backend/common-service/src/main/java/com/thworld/common_service/converter/LocationLevelConverter.java) lưu xuống DB bằng `getId()` (ví dụ `"CTR"`, `"PRO"`). Nếu chuyển sang `@Enumerated(EnumType.STRING)`, giá trị lưu DB sẽ thành `"COUNTRY"`, `"PROVINCE"` → **data cũ sẽ không đọc được**.
>
> **Giải pháp:** Nếu muốn `EnumType.STRING`, hãy viết migration đổi data cũ, hoặc tiếp tục dùng `@Convert(converter = LocationLevelConverter.class)` + bỏ `@Enumerated`.

---

### ✅ `nameNormalized` — Tên không dấu cho ES

```java
@Column(name = "name_normalized")
private String nameNormalized;
```

| Tiêu chí | Đánh giá |
|---|---|
| Phù hợp dự án? | ✅ Rất phù hợp — WFM cần search địa điểm Tiếng Việt |
| Cần cho ES? | ⚠️ **Không bắt buộc** — ES có `icu_folding` / `asciifolding` filter tự xử lý |
| Nên giữ? | ✅ Nên giữ — hữu ích cho cả JPA query (không cần ES vẫn search được) |

> [!TIP]
> Nên tự động generate `nameNormalized` trong `@PrePersist` / `@PreUpdate` thay vì yêu cầu caller truyền vào. Sử dụng thư viện như `java.text.Normalizer` hoặc `com.ibm.icu`.

---

### ✅ `path` — Materialized Path

```java
@Column(name = "path")
private String path;   // Ví dụ: "/vn/hn/hbt/"
```

| Tiêu chí | Đánh giá |
|---|---|
| Phù hợp dự án? | ✅ Rất phù hợp — cây địa điểm đệ quy, cần query con cháu nhanh |
| Cần cho ES? | ✅ ES prefix query trên `path` rất hiệu quả |
| Lợi ích JPA? | ✅ `WHERE path LIKE '/vn/hn/%'` thay vì recursive CTE |

> [!IMPORTANT]
> Cần logic tự động tính `path` khi tạo/update location. Ví dụ:
> ```java
> // Trong service layer
> if (parent != null) {
>     location.setPath(parent.getPath() + slug + "/");
> } else {
>     location.setPath("/" + slug + "/");
> }
> ```
> **Phải cập nhật `path` của tất cả con cháu** khi parent thay đổi (cascading update).

---

### ✅ `depth` — Độ sâu trong cây

```java
@Column(name = "depth", nullable = false)
private int depth;   // 0 = root (COUNTRY)
```

| Tiêu chí | Đánh giá |
|---|---|
| Phù hợp dự án? | ✅ Phù hợp — filter nhanh theo cấp |
| Cần cho ES? | ✅ Dùng `range` query hoặc `terms` aggregation |
| Có thể derive? | ⚠️ Có thể tính từ `level` enum hoặc `path.split("/").length` |

> [!NOTE]
> `depth` hơi **redundant** vì bạn đã có `level` enum với thứ tự rõ ràng (COUNTRY=0, PROVINCE=1, ...). Tuy nhiên giữ `depth` cũng không sai nếu muốn hệ thống linh hoạt hơn (ví dụ cho phép user tự thêm level mới).

---

### ✅ `parentName` — Denormalized tên cha

```java
@Column(name = "parent_name")
private String parentName;
```

| Tiêu chí | Đánh giá |
|---|---|
| Phù hợp dự án? | ✅ Giảm JOIN khi hiển thị danh sách |
| Cần cho ES? | ✅ Rất phù hợp — ES là document store, không có JOIN |
| Trade-off? | ⚠️ Phải sync khi parent đổi tên |

> [!TIP]
> Trong ES, ngoài `parentName` có thể cần thêm `fullPath` dạng `"Việt Nam > Hà Nội > Hoàn Kiếm"` cho breadcrumb display.

---

### ✅ `active` — Soft filter flag

```java
@Column(name = "active", nullable = false)
@Builder.Default
private boolean active = true;
```

| Tiêu chí | Đánh giá |
|---|---|
| Phù hợp dự án? | ✅ Rất cần — không nên hard delete locations |
| Nhất quán? | ⚠️ Các entity khác (`Branch`, `Staff`, `Zone`) dùng `ActiveStatus` enum |

> [!WARNING]
> **Inconsistency** — Các entity khác trong dự án dùng `ActiveStatus` enum (có thể có nhiều trạng thái hơn ACTIVE/INACTIVE). Nên thống nhất:
> ```java
> // Option A: Thống nhất dùng enum như các entity khác
> @Column(name = "status", length = 50, nullable = false)
> private ActiveStatus status;
> 
> // Option B: Giữ boolean nếu Location chỉ cần 2 trạng thái
> private boolean active = true;
> ```

---

### ✅ `slug` — URL-friendly identifier

```java
@Column(name = "slug", unique = true)
private String slug;   // Ví dụ: "ha-noi", "quan-hoan-kiem"
```

| Tiêu chí | Đánh giá |
|---|---|
| Phù hợp dự án? | ✅ Hữu ích cho URL routing, ES term query |
| Cần cho ES? | ✅ `keyword` field, exact match rất nhanh |
| Trade-off? | Phải generate + đảm bảo unique |

---

## 2. Database Indexes — Đánh giá

```java
@Table(
    name = "locations",
    indexes = {
        @Index(name = "idx_location_level", columnList = "level"),
        @Index(name = "idx_location_parent_id", columnList = "parent_id"),
        @Index(name = "idx_location_path", columnList = "path")
    }
)
```

| Index | Đánh giá |
|---|---|
| `idx_location_level` | ✅ Hữu ích — filter by level là query phổ biến |
| `idx_location_parent_id` | ✅ Rất cần — đã có `findByParentId()` trong repository |
| `idx_location_path` | ✅ Tốt cho `LIKE 'path%'` query (cần thêm `varchar_pattern_ops` trên PostgreSQL) |

> [!TIP]
> Thêm index cho `slug` và `name_normalized` nếu query thường xuyên:
> ```java
> @Index(name = "idx_location_slug", columnList = "slug"),
> @Index(name = "idx_location_name_norm", columnList = "name_normalized")
> ```

---

## 3. Khả năng tích hợp Elasticsearch

### Có tích hợp được không?

**✅ CÓ — rất phù hợp.** Entity này được thiết kế theo đúng pattern **"CQRS-lite"**: JPA (PostgreSQL) làm source of truth, ES làm read-optimized search index.

### ES Index Mapping đề xuất

```json
{
  "mappings": {
    "properties": {
      "id":             { "type": "keyword" },
      "name":           { "type": "text", "analyzer": "vietnamese_analyzer" },
      "nameNormalized": { "type": "text", "analyzer": "standard" },
      "level":          { "type": "keyword" },
      "path":           { "type": "keyword" },
      "depth":          { "type": "integer" },
      "parentId":       { "type": "keyword" },
      "parentName":     { "type": "text" },
      "active":         { "type": "boolean" },
      "slug":           { "type": "keyword" },
      "suggest": {
        "type": "completion",
        "analyzer": "simple"
      }
    }
  }
}
```

### Các ES query sẽ hỗ trợ được

| Use case | ES Query | Field sử dụng |
|---|---|---|
| Tìm kiếm tên không dấu | `match` query | `nameNormalized` |
| Tìm kiếm tên Tiếng Việt | `match` query + `vietnamese_analyzer` | `name` |
| Lọc theo cấp | `term` query | `level` |
| Tìm tất cả con cháu | `prefix` query | `path` |
| Auto-suggest / autocomplete | `completion` suggester | `suggest` |
| Truy vấn trực tiếp bằng slug | `term` query | `slug` |
| Lọc active/inactive | `term` filter | `active` |

---

## 4. Impact lên các layer khác

Nếu áp dụng thay đổi, các file sau cần cập nhật:

### Service Layer
- [LocationServiceImp.java](file:///home/aresky/Documents/git/thworld-wfm/backend/common-service/src/main/java/com/thworld/common_service/service/location/LocationServiceImp.java) — Thêm logic auto-generate `nameNormalized`, `slug`, `path`, `depth`, `parentName` trong `create()` và `update()`

### DTO Layer
- [LocationCreateForm.java](file:///home/aresky/Documents/git/thworld-wfm/backend/common-service/src/main/java/com/thworld/common_service/dto/location/LocationCreateForm.java) — Không cần thêm field mới (auto-generate bởi service)
- [LocationResponse.java](file:///home/aresky/Documents/git/thworld-wfm/backend/common-service/src/main/java/com/thworld/common_service/dto/location/LocationResponse.java) — Thêm `slug`, `parentName`, `active`
- [LocationDetails.java](file:///home/aresky/Documents/git/thworld-wfm/backend/common-service/src/main/java/com/thworld/common_service/dto/location/LocationDetails.java) — Thêm `path`, `depth`, `slug`, `parentName`, `active`
- [LocationFilter.java](file:///home/aresky/Documents/git/thworld-wfm/backend/common-service/src/main/java/com/thworld/common_service/dto/location/LocationFilter.java) — Thêm `active`, `parentId` filter

### Repository Layer
- [LocationRepository.java](file:///home/aresky/Documents/git/thworld-wfm/backend/common-service/src/main/java/com/thworld/common_service/repository/LocationRepository.java) — Thêm `findBySlug()`, `findByPathStartingWith()`

### Converter Layer
- [LocationLevelConverter.java](file:///home/aresky/Documents/git/thworld-wfm/backend/common-service/src/main/java/com/thworld/common_service/converter/LocationLevelConverter.java) — **Giữ hoặc bỏ** tùy quyết định `@Enumerated` vs `@Convert`

### Build Config
- [build.gradle](file:///home/aresky/Documents/git/thworld-wfm/backend/common-service/build.gradle) — Thêm dependency `spring-boot-starter-data-elasticsearch` khi tích hợp ES

---

## 5. Tóm tắt đề xuất

| Thay đổi | Đề xuất | Lý do |
|---|---|---|
| `@Enumerated(EnumType.STRING)` | ⚠️ **Cẩn thận** | Breaking change với data cũ. Nên giữ `@Convert` hoặc migration |
| `nameNormalized` | ✅ **Giữ** | Hữu ích cả JPA lẫn ES |
| `path` | ✅ **Giữ** | Rất cần cho hierarchical query |
| `depth` | 🤔 **Optional** | Có thể derive từ `level`, nhưng giữ cũng ok |
| `parentName` | ✅ **Giữ** | ES cần, giảm JOIN |
| `active` | ✅ **Giữ, nhưng xem xét dùng `ActiveStatus`** | Để nhất quán với Branch/Staff/Zone |
| `slug` | ✅ **Giữ** | Cần cho URL routing + ES term query |
| Database indexes | ✅ **Giữ** | Tất cả đều hợp lý |

### Bản đề xuất cuối cùng (refined)

```java
@Getter
@Setter
@SuperBuilder
@NoArgsConstructor
@AllArgsConstructor(access = AccessLevel.PACKAGE)
@Entity
@Table(
    name = "locations",
    indexes = {
        @Index(name = "idx_location_level", columnList = "level"),
        @Index(name = "idx_location_parent_id", columnList = "parent_id"),
        @Index(name = "idx_location_path", columnList = "path"),
        @Index(name = "idx_location_slug", columnList = "slug")
    }
)
public class Location extends AuditableEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(name = "id", columnDefinition = "uuid")
    private UUID id;

    @Column(name = "name", nullable = false)
    private String name;

    @Column(name = "name_normalized")
    private String nameNormalized;

    // Giữ converter hiện tại, không dùng @Enumerated để tránh breaking change
    @Column(name = "level", length = 50, nullable = false)
    private LocationLevel level;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "parent_id", referencedColumnName = "id")
    private Location parent;

    @Column(name = "path")
    private String path;

    @Column(name = "depth", nullable = false)
    @Builder.Default
    private int depth = 0;

    @Column(name = "parent_name")
    private String parentName;

    // Thống nhất với Branch/Staff/Zone
    @Column(name = "status", length = 50, nullable = false)
    @Builder.Default
    private ActiveStatus status = ActiveStatus.ACTIVE;  // hoặc giá trị tương ứng

    @Column(name = "slug", unique = true)
    private String slug;
}
```

> [!IMPORTANT]
> **Lưu ý quan trọng:** `name` hiện có `unique = true`. Trong thực tế, tên địa điểm **có thể trùng** ở các level khác nhau (ví dụ: "Phường 1" ở nhiều Quận). Nên đổi thành `unique constraint` phức hợp `(name, level, parent_id)` hoặc bỏ unique trên `name`.
