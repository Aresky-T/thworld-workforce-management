package com.thworld.auth_service.service.device;

import com.thworld.auth_service.dto.device.UserDeviceResponse;
import com.thworld.auth_service.entity.User;
import com.thworld.auth_service.entity.UserDevice;
import com.thworld.auth_service.security.DeviceContext;

import java.util.List;
import java.util.UUID;

public interface UserDeviceService {
    /**
     * Đăng ký mới hoặc cập nhật thông tin thiết bị khi người dùng đăng nhập.
     * Ném AuthException nếu thiết bị đã bị khóa (isBlocked = true).
     */
    UserDevice registerOrUpdateDevice(User user, DeviceContext context);

    /**
     * Kiểm tra trạng thái khóa của thiết bị và cập nhật thời gian hoạt động gần nhất
     * khi người dùng làm mới token hoặc kiểm tra phiên.
     */
    void validateAndTouchDevice(UserDevice device, DeviceContext context);

    /**
     * Lấy danh sách thiết bị của người dùng hiện tại (Self-Service).
     */
    List<UserDeviceResponse> getMyDevices(UUID userId, String currentClientDeviceId);

    /**
     * Đổi tên gợi nhớ cho thiết bị của người dùng hiện tại.
     */
    UserDeviceResponse renameMyDevice(UUID userId, UUID devicePkId, String newName, String currentClientDeviceId);

    /**
     * Cập nhật trạng thái tin cậy (isTrusted) cho thiết bị của người dùng hiện tại.
     */
    UserDeviceResponse updateMyDeviceTrust(UUID userId, UUID devicePkId, boolean isTrusted, String currentClientDeviceId);

    /**
     * Đăng xuất từ xa một thiết bị cụ thể của người dùng hiện tại.
     */
    void revokeMyDeviceSessions(UUID userId, UUID devicePkId, String currentClientDeviceId);

    /**
     * Đăng xuất tất cả các thiết bị khác ngoại trừ thiết bị hiện tại.
     */
    int revokeOtherDevicesSessions(UUID userId, String currentClientDeviceId);

    /**
     * Xóa một thiết bị khỏi lịch sử đăng nhập của người dùng hiện tại (thu hồi phiên trước khi xóa).
     */
    void deleteMyDevice(UUID userId, UUID devicePkId, String currentClientDeviceId);

    /**
     * Admin xem danh sách thiết bị của một người dùng bất kỳ.
     */
    List<UserDeviceResponse> getUserDevicesForAdmin(UUID userId, UUID currentAdminUserId, String currentClientDeviceId);

    /**
     * Admin khóa hoặc mở khóa thiết bị của người dùng (tự động thu hồi phiên nếu khóa).
     * Không cho phép thao tác trên chính thiết bị hiện tại mà Admin đang sử dụng.
     */
    UserDeviceResponse updateDeviceBlockStatus(
            UUID userId,
            UUID devicePkId,
            boolean isBlocked,
            UUID currentAdminUserId,
            String currentClientDeviceId
    );

    /**
     * Admin cưỡng chế đăng xuất một thiết bị của người dùng.
     * Không cho phép cưỡng chế đăng xuất chính thiết bị hiện tại mà Admin đang sử dụng.
     */
    void revokeUserDeviceSessionsByAdmin(
            UUID userId,
            UUID devicePkId,
            UUID currentAdminUserId,
            String currentClientDeviceId
    );
}
