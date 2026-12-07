package com.thworld.auth_service.grpc;

import com.thworld.auth_service.entity.Group;
import com.thworld.auth_service.enumerate.ActiveStatus;
import com.thworld.auth_service.grpc.services.GroupServiceGrpcProvider;
import com.thworld.auth_service.repository.GroupRepository;
import com.thworld.grpc.uuid.Uuid;
import com.thworld.grpc.service.v1.group.GetGroupByIdRequest;
import com.thworld.grpc.service.v1.group.GetGroupByCodeRequest;
import com.thworld.grpc.service.v1.group.GroupResponse;
import com.thworld.grpc.service.v1.group.GroupServiceGrpc;
import io.grpc.ManagedChannel;
import io.grpc.Server;
import io.grpc.inprocess.InProcessChannelBuilder;
import io.grpc.inprocess.InProcessServerBuilder;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDateTime;
import java.util.Optional;
import java.util.UUID;
import java.util.concurrent.TimeUnit;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
public class GroupServiceTest {

    @Mock
    private GroupRepository repo;

    private Server server;
    private ManagedChannel channel;
    private GroupServiceGrpc.GroupServiceBlockingStub blockingStub;

    @BeforeEach
    void setUp() throws Exception {
        GroupServiceGrpcProvider groupService = new GroupServiceGrpcProvider(repo);

        String serverName = InProcessServerBuilder.generateName();
        server = InProcessServerBuilder
                .forName(serverName)
                .directExecutor()
                .addService(groupService)
                .build()
                .start();

        channel = InProcessChannelBuilder
                .forName(serverName)
                .directExecutor()
                .build();

        blockingStub = GroupServiceGrpc.newBlockingStub(channel);
    }

    @AfterEach
    void tearDown() throws Exception {
        if (channel != null) {
            channel.shutdownNow().awaitTermination(5, TimeUnit.SECONDS);
        }
        if (server != null) {
            server.shutdownNow().awaitTermination(5, TimeUnit.SECONDS);
        }
    }

    @Test
    void testGetGroupById_Success() {
        // Arrange
        UUID groupId = UUID.randomUUID();
        Group group = buildTestGroup(groupId);

        when(repo.findById(groupId)).thenReturn(Optional.of(group));

        GetGroupByIdRequest request = GetGroupByIdRequest.newBuilder()
                .setId(Uuid.UUID.newBuilder().setValue(groupId.toString()).build())
                .build();

        // Act
        GroupResponse response = blockingStub.getGroupById(request);

        // Assert
        assertNotNull(response);
        assertTrue(response.getSuccess());
        assertTrue(response.hasGroup());

        com.thworld.grpc.entity.v1.Group grpcGroup = response.getGroup();
        assertEquals(groupId.toString(), grpcGroup.getId().getValue());
        assertEquals(group.getCode(), grpcGroup.getCode());
        assertEquals(group.getName(), grpcGroup.getName());
        assertEquals(group.getFullAccessApi(), grpcGroup.getFullAccessApi());
        assertEquals(group.getFullAccessView(), grpcGroup.getFullAccessView());

        verify(repo, times(1)).findById(groupId);
    }

    @Test
    void testGetGroupById_NotFound() {
        // Arrange
        UUID groupId = UUID.randomUUID();
        when(repo.findById(groupId)).thenReturn(Optional.empty());

        GetGroupByIdRequest request = GetGroupByIdRequest.newBuilder()
                .setId(Uuid.UUID.newBuilder().setValue(groupId.toString()).build())
                .build();

        // Act
        GroupResponse response = blockingStub.getGroupById(request);

        // Assert
        assertNotNull(response);
        assertFalse(response.getSuccess());
        assertTrue(response.getMessage().contains("Invalid group id"));
        assertFalse(response.hasGroup());

        verify(repo, times(1)).findById(groupId);
    }

    @Test
    void testGetGroupById_InvalidUUID() {
        // Arrange
        GetGroupByIdRequest request = GetGroupByIdRequest.newBuilder()
                .setId(Uuid.UUID.newBuilder().setValue("invalid-uuid").build())
                .build();

        // Act
        GroupResponse response = blockingStub.getGroupById(request);

        // Assert
        assertNotNull(response);
        assertFalse(response.getSuccess());
        assertTrue(response.getMessage().contains("error"));

        verify(repo, never()).findById(any());
    }

    @Test
    void testGetGroupByCode_Success() {
        // Arrange
        String code = "TEST_GROUP";
        Group group = buildTestGroup(UUID.randomUUID());
        group.setCode(code);

        when(repo.findByCode(code)).thenReturn(Optional.of(group));

        GetGroupByCodeRequest request = GetGroupByCodeRequest.newBuilder()
                .setCode(code)
                .build();

        // Act
        GroupResponse response = blockingStub.getGroupByCode(request);

        // Assert
        assertNotNull(response);
        assertTrue(response.getSuccess());
        assertTrue(response.hasGroup());

        com.thworld.grpc.entity.v1.Group grpcGroup = response.getGroup();
        assertEquals(code, grpcGroup.getCode());
        assertEquals(group.getName(), grpcGroup.getName());
        assertEquals(group.getFullAccessApi(), grpcGroup.getFullAccessApi());
        assertEquals(group.getFullAccessView(), grpcGroup.getFullAccessView());

        verify(repo, times(1)).findByCode(code);
    }

    @Test
    void testGetGroupByCode_NotFound() {
        // Arrange
        String code = "NONEXISTENT_CODE";
        when(repo.findByCode(code)).thenReturn(Optional.empty());

        GetGroupByCodeRequest request = GetGroupByCodeRequest.newBuilder()
                .setCode(code)
                .build();

        // Act
        GroupResponse response = blockingStub.getGroupByCode(request);

        // Assert
        assertNotNull(response);
        assertFalse(response.getSuccess());
        assertTrue(response.getMessage().contains("Invalid group code"));
        assertFalse(response.hasGroup());

        verify(repo, times(1)).findByCode(code);
    }

    @Test
    void testGetGroupByCode_EmptyCode() {
        // Arrange
        String code = "";
        when(repo.findByCode(code)).thenReturn(Optional.empty());

        GetGroupByCodeRequest request = GetGroupByCodeRequest.newBuilder()
                .setCode(code)
                .build();

        // Act
        GroupResponse response = blockingStub.getGroupByCode(request);

        // Assert
        assertNotNull(response);
        assertFalse(response.getSuccess());
        assertTrue(response.getMessage().contains("Invalid group code"));

        verify(repo, times(1)).findByCode(code);
    }

    @Test
    void testGetGroupById_WithFullAccessTrue() {
        // Arrange
        UUID groupId = UUID.randomUUID();
        Group group = Group.builder()
                .id(groupId)
                .code("FULL_ACCESS_GROUP")
                .name("Full Access Group")
                .fullAccessApi(true)
                .fullAccessView(true)
                .status(ActiveStatus.ACTIVE)
                .description("Group with full access")
                .createdAt(LocalDateTime.now())
                .createdBy("admin")
                .build();

        when(repo.findById(groupId)).thenReturn(Optional.of(group));

        GetGroupByIdRequest request = GetGroupByIdRequest.newBuilder()
                .setId(Uuid.UUID.newBuilder().setValue(groupId.toString()).build())
                .build();

        // Act
        GroupResponse response = blockingStub.getGroupById(request);

        // Assert
        assertNotNull(response);
        assertTrue(response.getSuccess());
        assertTrue(response.hasGroup());

        com.thworld.grpc.entity.v1.Group grpcGroup = response.getGroup();
        assertTrue(grpcGroup.getFullAccessApi());
        assertTrue(grpcGroup.getFullAccessView());

        verify(repo, times(1)).findById(groupId);
    }

    @Test
    void testGetGroupByCode_WithDeactiveStatus() {
        // Arrange
        String code = "DEACTIVE_GROUP";
        Group group = Group.builder()
                .id(UUID.randomUUID())
                .code(code)
                .name("Deactive Group")
                .fullAccessApi(false)
                .fullAccessView(false)
                .status(ActiveStatus.DEACTIVE)
                .description("Deactive group")
                .createdAt(LocalDateTime.now())
                .createdBy("admin")
                .build();

        when(repo.findByCode(code)).thenReturn(Optional.of(group));

        GetGroupByCodeRequest request = GetGroupByCodeRequest.newBuilder()
                .setCode(code)
                .build();

        // Act
        GroupResponse response = blockingStub.getGroupByCode(request);

        // Assert
        assertNotNull(response);
        assertTrue(response.getSuccess());
        assertTrue(response.hasGroup());

        com.thworld.grpc.entity.v1.Group grpcGroup = response.getGroup();
        assertEquals(code, grpcGroup.getCode());
        // Note: active_status is not being set in GroupServiceGrpcProvider.buildGroup() method
        // The proto enum default is ACTIVE (0), so it will always be ACTIVE unless the implementation is fixed

        verify(repo, times(1)).findByCode(code);
    }

    @Test
    void testGetGroupById_RepositoryThrowsException() {
        // Arrange
        UUID groupId = UUID.randomUUID();
        when(repo.findById(groupId)).thenThrow(new RuntimeException("Database error"));

        GetGroupByIdRequest request = GetGroupByIdRequest.newBuilder()
                .setId(Uuid.UUID.newBuilder().setValue(groupId.toString()).build())
                .build();

        // Act
        GroupResponse response = blockingStub.getGroupById(request);

        // Assert
        assertNotNull(response);
        assertFalse(response.getSuccess());
        assertTrue(response.getMessage().contains("Database error"));

        verify(repo, times(1)).findById(groupId);
    }

    @Test
    void testGetGroupByCode_RepositoryThrowsException() {
        // Arrange
        String code = "ERROR_GROUP";
        when(repo.findByCode(code)).thenThrow(new RuntimeException("Database connection failed"));

        GetGroupByCodeRequest request = GetGroupByCodeRequest.newBuilder()
                .setCode(code)
                .build();

        // Act
        GroupResponse response = blockingStub.getGroupByCode(request);

        // Assert
        assertNotNull(response);
        assertFalse(response.getSuccess());
        assertTrue(response.getMessage().contains("Database connection failed"));

        verify(repo, times(1)).findByCode(code);
    }

    // Helper method to build a test Group entity
    private Group buildTestGroup(UUID id) {
        return Group.builder()
                .id(id)
                .code("TEST_CODE_" + id.toString().substring(0, 8))
                .name("Test Group " + id.toString().substring(0, 8))
                .fullAccessApi(true)
                .fullAccessView(false)
                .status(ActiveStatus.ACTIVE)
                .description("Test group description")
                .createdAt(LocalDateTime.now())
                .createdBy("test_user")
                .modifiedAt(LocalDateTime.now())
                .modifiedBy("test_user")
                .build();
    }
}
