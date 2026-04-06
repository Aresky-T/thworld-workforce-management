package com.thworld.common_service.enumerate;

public enum LocationLevel implements EnumClass<String> {
    COUNTRY("CTR"),      // Quốc gia
    PROVINCE("PRO"),     // Tỉnh
    CITY("CTY"),         // Thành phố trực thuộc TW hoặc thành phố nói chung
    DISTRICT("DST"),     // Quận / Huyện / Thị xã
    WARD("WRD"),         // Phường / Xã / Thị trấn
    STREET("STR"),       // Đường / phố
    HOUSE_NUMBER("HNO"); // Số nhà / địa chỉ chi tiết

    private final String id;

    LocationLevel(String id) {
        this.id = id;
    }

    @Override
    public String getId() {
        return id;
    }

    public static LocationLevel fromId(String id) {
        for (LocationLevel locationLevel : LocationLevel.values()) {
            if (locationLevel.getId().equals(id)) {
                return locationLevel;
            }
        }

        return null;
    }
}
