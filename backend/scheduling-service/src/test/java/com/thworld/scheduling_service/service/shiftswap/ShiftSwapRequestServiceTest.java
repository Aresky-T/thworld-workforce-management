package com.thworld.scheduling_service.service.shiftswap;

import com.thworld.scheduling_service.entity.ShiftSwapRequest;
import com.thworld.scheduling_service.enumerate.ShiftSwapStatus;
import com.thworld.scheduling_service.event.publisher.RedisEventPublisher;
import com.thworld.scheduling_service.exception.SchedulingException;
import com.thworld.scheduling_service.repository.ScheduleAssignmentRepository;
import com.thworld.scheduling_service.repository.ShiftSwapRequestRepository;
import com.thworld.scheduling_service.service.common.CommonGrpcService;
import com.thworld.scheduling_service.utils.Messages;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;

import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ShiftSwapRequestServiceTest {

    @Mock
    private ShiftSwapRequestRepository shiftSwapRequestRepository;

    @Mock
    private ScheduleAssignmentRepository scheduleAssignmentRepository;

    @Mock
    private CommonGrpcService commonGrpcService;

    @Mock
    private RedisEventPublisher redisEventPublisher;

    @Mock
    private Messages messages;

    @InjectMocks
    private ShiftSwapRequestServiceImpl shiftSwapRequestService;

    private UUID requestId;
    private ShiftSwapRequest existingRequest;

    @BeforeEach
    void setUp() {
        requestId = UUID.randomUUID();
        existingRequest = ShiftSwapRequest.builder()
                .id(requestId)
                .version(1)
                .status(ShiftSwapStatus.OPEN)
                .requesterId(UUID.randomUUID())
                .build();

        lenient().when(messages.get(eq("com.thworld.scheduling_service/error.shift_swap_request_version_conflict")))
                .thenReturn("Version conflict message");
    }

    @Test
    @DisplayName("accept - throw CONFLICT when version is null")
    void accept_shouldThrowConflict_whenVersionIsNull() {
        when(shiftSwapRequestRepository.findByIdForUpdate(requestId)).thenReturn(Optional.of(existingRequest));

        SchedulingException ex = assertThrows(SchedulingException.class, () ->
                shiftSwapRequestService.accept(requestId, null, UUID.randomUUID())
        );

        assertEquals(HttpStatus.CONFLICT, ex.getStatus());
        assertEquals("CONFLICT_VERSION", ex.getCode());
        assertEquals("Version conflict message", ex.getMessage());
    }

    @Test
    @DisplayName("accept - throw CONFLICT when version does not match")
    void accept_shouldThrowConflict_whenVersionDoesNotMatch() {
        when(shiftSwapRequestRepository.findByIdForUpdate(requestId)).thenReturn(Optional.of(existingRequest));

        SchedulingException ex = assertThrows(SchedulingException.class, () ->
                shiftSwapRequestService.accept(requestId, 0, UUID.randomUUID())
        );

        assertEquals(HttpStatus.CONFLICT, ex.getStatus());
        assertEquals("CONFLICT_VERSION", ex.getCode());
    }

    @Test
    @DisplayName("cancel - throw CONFLICT when version is null")
    void cancel_shouldThrowConflict_whenVersionIsNull() {
        when(shiftSwapRequestRepository.findByIdForUpdate(requestId)).thenReturn(Optional.of(existingRequest));

        SchedulingException ex = assertThrows(SchedulingException.class, () ->
                shiftSwapRequestService.cancel(requestId, null, UUID.randomUUID())
        );

        assertEquals(HttpStatus.CONFLICT, ex.getStatus());
        assertEquals("CONFLICT_VERSION", ex.getCode());
    }

    @Test
    @DisplayName("cancel - throw CONFLICT when version does not match")
    void cancel_shouldThrowConflict_whenVersionDoesNotMatch() {
        when(shiftSwapRequestRepository.findByIdForUpdate(requestId)).thenReturn(Optional.of(existingRequest));

        SchedulingException ex = assertThrows(SchedulingException.class, () ->
                shiftSwapRequestService.cancel(requestId, 2, UUID.randomUUID())
        );

        assertEquals(HttpStatus.CONFLICT, ex.getStatus());
        assertEquals("CONFLICT_VERSION", ex.getCode());
    }

    @Test
    @DisplayName("approve - throw CONFLICT when version is null")
    void approve_shouldThrowConflict_whenVersionIsNull() {
        when(shiftSwapRequestRepository.findByIdForUpdate(requestId)).thenReturn(Optional.of(existingRequest));

        SchedulingException ex = assertThrows(SchedulingException.class, () ->
                shiftSwapRequestService.approve(requestId, null, UUID.randomUUID(), "manager")
        );

        assertEquals(HttpStatus.CONFLICT, ex.getStatus());
        assertEquals("CONFLICT_VERSION", ex.getCode());
    }

    @Test
    @DisplayName("approve - throw CONFLICT when version does not match")
    void approve_shouldThrowConflict_whenVersionDoesNotMatch() {
        when(shiftSwapRequestRepository.findByIdForUpdate(requestId)).thenReturn(Optional.of(existingRequest));

        SchedulingException ex = assertThrows(SchedulingException.class, () ->
                shiftSwapRequestService.approve(requestId, 0, UUID.randomUUID(), "manager")
        );

        assertEquals(HttpStatus.CONFLICT, ex.getStatus());
        assertEquals("CONFLICT_VERSION", ex.getCode());
    }

    @Test
    @DisplayName("reject - throw CONFLICT when version is null")
    void reject_shouldThrowConflict_whenVersionIsNull() {
        when(shiftSwapRequestRepository.findByIdForUpdate(requestId)).thenReturn(Optional.of(existingRequest));

        SchedulingException ex = assertThrows(SchedulingException.class, () ->
                shiftSwapRequestService.reject(requestId, null, UUID.randomUUID(), "manager")
        );

        assertEquals(HttpStatus.CONFLICT, ex.getStatus());
        assertEquals("CONFLICT_VERSION", ex.getCode());
    }

    @Test
    @DisplayName("reject - throw CONFLICT when version does not match")
    void reject_shouldThrowConflict_whenVersionDoesNotMatch() {
        when(shiftSwapRequestRepository.findByIdForUpdate(requestId)).thenReturn(Optional.of(existingRequest));

        SchedulingException ex = assertThrows(SchedulingException.class, () ->
                shiftSwapRequestService.reject(requestId, 5, UUID.randomUUID(), "manager")
        );

        assertEquals(HttpStatus.CONFLICT, ex.getStatus());
        assertEquals("CONFLICT_VERSION", ex.getCode());
    }

    @Test
    @DisplayName("delete - throw CONFLICT when version is null")
    void delete_shouldThrowConflict_whenVersionIsNull() {
        when(shiftSwapRequestRepository.findByIdForUpdate(requestId)).thenReturn(Optional.of(existingRequest));

        SchedulingException ex = assertThrows(SchedulingException.class, () ->
                shiftSwapRequestService.delete(requestId, null)
        );

        assertEquals(HttpStatus.CONFLICT, ex.getStatus());
        assertEquals("CONFLICT_VERSION", ex.getCode());
        verify(shiftSwapRequestRepository, never()).delete(any());
    }

    @Test
    @DisplayName("delete - throw CONFLICT when version does not match")
    void delete_shouldThrowConflict_whenVersionDoesNotMatch() {
        when(shiftSwapRequestRepository.findByIdForUpdate(requestId)).thenReturn(Optional.of(existingRequest));

        SchedulingException ex = assertThrows(SchedulingException.class, () ->
                shiftSwapRequestService.delete(requestId, 0)
        );

        assertEquals(HttpStatus.CONFLICT, ex.getStatus());
        assertEquals("CONFLICT_VERSION", ex.getCode());
        verify(shiftSwapRequestRepository, never()).delete(any());
    }

    @Test
    @DisplayName("delete - successfully delete when version matches")
    void delete_shouldSucceed_whenVersionMatches() {
        when(shiftSwapRequestRepository.findByIdForUpdate(requestId)).thenReturn(Optional.of(existingRequest));

        assertDoesNotThrow(() -> shiftSwapRequestService.delete(requestId, 1));

        verify(shiftSwapRequestRepository).delete(existingRequest);
    }
}
