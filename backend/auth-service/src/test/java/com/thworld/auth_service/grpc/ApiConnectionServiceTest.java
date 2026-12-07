package com.thworld.auth_service.grpc;

import com.thworld.auth_service.entity.ApiConnection;
import com.thworld.auth_service.enumerate.AccessLevel;
import com.thworld.auth_service.enumerate.ActiveStatus;
import com.thworld.auth_service.enumerate.ApiMethod;
import com.thworld.auth_service.grpc.services.ApiConnectionGrpcProvider;
import com.thworld.auth_service.repository.ApiConnectionRepository;
import com.thworld.grpc.service.v1.apiconnection.ApiConnectionListResponse;
import com.thworld.grpc.service.v1.apiconnection.ApiConnectionServiceGrpc;
import com.thworld.grpc.service.v1.apiconnection.GetAllApiConnectionsRequest;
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
import org.springframework.transaction.support.TransactionCallback;
import org.springframework.transaction.support.TransactionTemplate;

import java.util.Arrays;
import java.util.Collections;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.TimeUnit;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
public class ApiConnectionServiceTest {

    @Mock
    private ApiConnectionRepository apiConnectionRepository;

    private Server server;
    private ManagedChannel channel;
    private ApiConnectionServiceGrpc.ApiConnectionServiceBlockingStub blockingStub;

    @BeforeEach
    void setUp() throws Exception {
        TransactionTemplate passThroughTxTemplate = new TransactionTemplate() {
            @Override
            public <T> T execute(TransactionCallback<T> action) {
                return action.doInTransaction(null);
            }
        };
        ApiConnectionGrpcProvider apiConnectionService =
                new ApiConnectionGrpcProvider(apiConnectionRepository, passThroughTxTemplate);

        String serverName = InProcessServerBuilder.generateName();
        server = InProcessServerBuilder
                .forName(serverName)
                .directExecutor()
                .addService(apiConnectionService)
                .build()
                .start();

        channel = InProcessChannelBuilder
                .forName(serverName)
                .directExecutor()
                .build();

        blockingStub = ApiConnectionServiceGrpc.newBlockingStub(channel);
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
    void testGetAllApiConnections_Success() {
        // Arrange
        List<ApiConnection> apiConnections = Arrays.asList(
                buildTestApiConnection(UUID.randomUUID(), "/api/users", AccessLevel.PUBLIC, ApiMethod.GET, "Get all users"),
                buildTestApiConnection(UUID.randomUUID(), "/api/orders", AccessLevel.AUTHENTICATED, ApiMethod.POST, "Create new order"),
                buildTestApiConnection(UUID.randomUUID(), "/api/admin", AccessLevel.BASED_ROLE, ApiMethod.DELETE, "Delete resource")
        );

        when(apiConnectionRepository.findAllByActiveStatus(ActiveStatus.ACTIVE)).thenReturn(apiConnections);

        GetAllApiConnectionsRequest request = GetAllApiConnectionsRequest.newBuilder().build();

        // Act
        ApiConnectionListResponse response = blockingStub.getAllApiConnections(request);

        // Assert
        assertNotNull(response);
        assertTrue(response.getSuccess());
        assertEquals(3, response.getApiConnectionCount());

        // Verify first connection
        com.thworld.grpc.entity.v1.ApiConnection firstConn = response.getApiConnection(0);
        assertEquals("/api/users", firstConn.getEndpoint());
        assertEquals(com.thworld.grpc.enumerate.ApiAccessLevel.PUBLIC, firstConn.getAccessLevel());
        assertTrue(firstConn.hasMethod());
        assertEquals(com.thworld.grpc.enumerate.ApiMethod.GET, firstConn.getMethod().getValue());
        assertEquals("Get all users", firstConn.getDescription().getValue());

        // Verify second connection
        com.thworld.grpc.entity.v1.ApiConnection secondConn = response.getApiConnection(1);
        assertEquals("/api/orders", secondConn.getEndpoint());
        assertEquals(com.thworld.grpc.enumerate.ApiAccessLevel.AUTHENTICATED, secondConn.getAccessLevel());
        assertEquals(com.thworld.grpc.enumerate.ApiMethod.POST, secondConn.getMethod().getValue());

        // Verify third connection
        com.thworld.grpc.entity.v1.ApiConnection thirdConn = response.getApiConnection(2);
        assertEquals("/api/admin", thirdConn.getEndpoint());
        assertEquals(com.thworld.grpc.enumerate.ApiAccessLevel.BASED_ROLE, thirdConn.getAccessLevel());
        assertEquals(com.thworld.grpc.enumerate.ApiMethod.DELETE, thirdConn.getMethod().getValue());

        verify(apiConnectionRepository, times(1)).findAllByActiveStatus(ActiveStatus.ACTIVE);
    }

    @Test
    void testGetAllApiConnections_EmptyList() {
        // Arrange
        when(apiConnectionRepository.findAllByActiveStatus(ActiveStatus.ACTIVE)).thenReturn(Collections.emptyList());

        GetAllApiConnectionsRequest request = GetAllApiConnectionsRequest.newBuilder().build();

        // Act
        ApiConnectionListResponse response = blockingStub.getAllApiConnections(request);

        // Assert
        assertNotNull(response);
        assertTrue(response.getSuccess());
        assertEquals(0, response.getApiConnectionCount());

        verify(apiConnectionRepository, times(1)).findAllByActiveStatus(ActiveStatus.ACTIVE);
    }

    @Test
    void testGetAllApiConnections_WithPublicAccessLevel() {
        // Arrange
        ApiConnection apiConnection = buildTestApiConnection(
                UUID.randomUUID(),
                "/api/public/health",
                AccessLevel.PUBLIC,
                ApiMethod.GET,
                "Health check endpoint"
        );

        when(apiConnectionRepository.findAllByActiveStatus(ActiveStatus.ACTIVE)).thenReturn(List.of(apiConnection));

        GetAllApiConnectionsRequest request = GetAllApiConnectionsRequest.newBuilder().build();

        // Act
        ApiConnectionListResponse response = blockingStub.getAllApiConnections(request);

        // Assert
        assertNotNull(response);
        assertTrue(response.getSuccess());
        assertEquals(1, response.getApiConnectionCount());

        com.thworld.grpc.entity.v1.ApiConnection conn = response.getApiConnection(0);
        assertEquals("/api/public/health", conn.getEndpoint());
        assertEquals(com.thworld.grpc.enumerate.ApiAccessLevel.PUBLIC, conn.getAccessLevel());
        assertEquals("Health check endpoint", conn.getDescription().getValue());

        verify(apiConnectionRepository, times(1)).findAllByActiveStatus(ActiveStatus.ACTIVE);
    }

    @Test
    void testGetAllApiConnections_WithAuthenticatedAccessLevel() {
        // Arrange
        ApiConnection apiConnection = buildTestApiConnection(
                UUID.randomUUID(),
                "/api/auth/login",
                AccessLevel.AUTHENTICATED,
                ApiMethod.POST,
                "Login endpoint"
        );

        when(apiConnectionRepository.findAllByActiveStatus(ActiveStatus.ACTIVE)).thenReturn(List.of(apiConnection));

        GetAllApiConnectionsRequest request = GetAllApiConnectionsRequest.newBuilder().build();

        // Act
        ApiConnectionListResponse response = blockingStub.getAllApiConnections(request);

        // Assert
        assertNotNull(response);
        assertTrue(response.getSuccess());
        assertEquals(1, response.getApiConnectionCount());

        com.thworld.grpc.entity.v1.ApiConnection conn = response.getApiConnection(0);
        assertEquals("/api/auth/login", conn.getEndpoint());
        assertEquals(com.thworld.grpc.enumerate.ApiAccessLevel.AUTHENTICATED, conn.getAccessLevel());
        assertEquals(com.thworld.grpc.enumerate.ApiMethod.POST, conn.getMethod().getValue());

        verify(apiConnectionRepository, times(1)).findAllByActiveStatus(ActiveStatus.ACTIVE);
    }

    @Test
    void testGetAllApiConnections_WithBasedRoleAccessLevel() {
        // Arrange
        ApiConnection apiConnection = buildTestApiConnection(
                UUID.randomUUID(),
                "/api/admin/users",
                AccessLevel.BASED_ROLE,
                ApiMethod.PUT,
                "Update user by admin"
        );

        when(apiConnectionRepository.findAllByActiveStatus(ActiveStatus.ACTIVE)).thenReturn(List.of(apiConnection));

        GetAllApiConnectionsRequest request = GetAllApiConnectionsRequest.newBuilder().build();

        // Act
        ApiConnectionListResponse response = blockingStub.getAllApiConnections(request);

        // Assert
        assertNotNull(response);
        assertTrue(response.getSuccess());
        assertEquals(1, response.getApiConnectionCount());

        com.thworld.grpc.entity.v1.ApiConnection conn = response.getApiConnection(0);
        assertEquals("/api/admin/users", conn.getEndpoint());
        assertEquals(com.thworld.grpc.enumerate.ApiAccessLevel.BASED_ROLE, conn.getAccessLevel());
        assertEquals(com.thworld.grpc.enumerate.ApiMethod.PUT, conn.getMethod().getValue());

        verify(apiConnectionRepository, times(1)).findAllByActiveStatus(ActiveStatus.ACTIVE);
    }

    @Test
    void testGetAllApiConnections_WithNullMethod() {
        // Arrange
        ApiConnection apiConnection = ApiConnection.builder()
                .id(UUID.randomUUID())
                .endpoint("/api/legacy")
                .accessLevel(AccessLevel.PUBLIC)
                .method(null)
                .description("Legacy endpoint without method")
                .build();

        when(apiConnectionRepository.findAllByActiveStatus(ActiveStatus.ACTIVE)).thenReturn(List.of(apiConnection));

        GetAllApiConnectionsRequest request = GetAllApiConnectionsRequest.newBuilder().build();

        // Act
        ApiConnectionListResponse response = blockingStub.getAllApiConnections(request);

        // Assert
        assertNotNull(response);
        assertTrue(response.getSuccess());
        assertEquals(1, response.getApiConnectionCount());

        com.thworld.grpc.entity.v1.ApiConnection conn = response.getApiConnection(0);
        assertEquals("/api/legacy", conn.getEndpoint());
        // When method is null, OptionalApiMethod should have empty/default value
        assertEquals(com.thworld.grpc.enumerate.ApiMethod.API_METHOD_UNSPECIFIED, conn.getMethod().getValue());

        verify(apiConnectionRepository, times(1)).findAllByActiveStatus(ActiveStatus.ACTIVE);
    }

    @Test
    void testGetAllApiConnections_WithNullDescription() {
        // Arrange
        ApiConnection apiConnection = ApiConnection.builder()
                .id(UUID.randomUUID())
                .endpoint("/api/no-description")
                .accessLevel(AccessLevel.AUTHENTICATED)
                .method(ApiMethod.PATCH)
                .description(null)
                .build();

        when(apiConnectionRepository.findAllByActiveStatus(ActiveStatus.ACTIVE)).thenReturn(List.of(apiConnection));

        GetAllApiConnectionsRequest request = GetAllApiConnectionsRequest.newBuilder().build();

        // Act
        ApiConnectionListResponse response = blockingStub.getAllApiConnections(request);

        // Assert
        assertNotNull(response);
        assertTrue(response.getSuccess());
        assertEquals(1, response.getApiConnectionCount());

        com.thworld.grpc.entity.v1.ApiConnection conn = response.getApiConnection(0);
        assertEquals("/api/no-description", conn.getEndpoint());
        assertEquals(com.thworld.grpc.enumerate.ApiAccessLevel.AUTHENTICATED, conn.getAccessLevel());
        assertEquals(com.thworld.grpc.enumerate.ApiMethod.PATCH, conn.getMethod().getValue());
        // Description should be empty OptionalString
        assertTrue(conn.getDescription().getValue().isEmpty());

        verify(apiConnectionRepository, times(1)).findAllByActiveStatus(ActiveStatus.ACTIVE);
    }

    @Test
    void testGetAllApiConnections_WithAllHttpMethods() {
        // Arrange
        List<ApiConnection> apiConnections = Arrays.asList(
                buildTestApiConnection(UUID.randomUUID(), "/api/get", AccessLevel.PUBLIC, ApiMethod.GET, "GET endpoint"),
                buildTestApiConnection(UUID.randomUUID(), "/api/post", AccessLevel.AUTHENTICATED, ApiMethod.POST, "POST endpoint"),
                buildTestApiConnection(UUID.randomUUID(), "/api/put", AccessLevel.BASED_ROLE, ApiMethod.PUT, "PUT endpoint"),
                buildTestApiConnection(UUID.randomUUID(), "/api/patch", AccessLevel.PUBLIC, ApiMethod.PATCH, "PATCH endpoint"),
                buildTestApiConnection(UUID.randomUUID(), "/api/delete", AccessLevel.AUTHENTICATED, ApiMethod.DELETE, "DELETE endpoint"),
                buildTestApiConnection(UUID.randomUUID(), "/api/options", AccessLevel.BASED_ROLE, ApiMethod.OPTIONS, "OPTIONS endpoint")
        );

        when(apiConnectionRepository.findAllByActiveStatus(ActiveStatus.ACTIVE)).thenReturn(apiConnections);

        GetAllApiConnectionsRequest request = GetAllApiConnectionsRequest.newBuilder().build();

        // Act
        ApiConnectionListResponse response = blockingStub.getAllApiConnections(request);

        // Assert
        assertNotNull(response);
        assertTrue(response.getSuccess());
        assertEquals(6, response.getApiConnectionCount());

        // Verify all HTTP methods are correctly mapped
        assertEquals(com.thworld.grpc.enumerate.ApiMethod.GET, response.getApiConnection(0).getMethod().getValue());
        assertEquals(com.thworld.grpc.enumerate.ApiMethod.POST, response.getApiConnection(1).getMethod().getValue());
        assertEquals(com.thworld.grpc.enumerate.ApiMethod.PUT, response.getApiConnection(2).getMethod().getValue());
        assertEquals(com.thworld.grpc.enumerate.ApiMethod.PATCH, response.getApiConnection(3).getMethod().getValue());
        assertEquals(com.thworld.grpc.enumerate.ApiMethod.DELETE, response.getApiConnection(4).getMethod().getValue());
        assertEquals(com.thworld.grpc.enumerate.ApiMethod.OPTIONS, response.getApiConnection(5).getMethod().getValue());

        verify(apiConnectionRepository, times(1)).findAllByActiveStatus(ActiveStatus.ACTIVE);
    }

    @Test
    void testGetAllApiConnections_RepositoryThrowsException() {
        // Arrange
        when(apiConnectionRepository.findAllByActiveStatus(ActiveStatus.ACTIVE)).thenThrow(new RuntimeException("Database connection failed"));

        GetAllApiConnectionsRequest request = GetAllApiConnectionsRequest.newBuilder().build();

        // Act
        ApiConnectionListResponse response = blockingStub.getAllApiConnections(request);

        // Assert
        assertNotNull(response);
        assertFalse(response.getSuccess());
        assertTrue(response.getMessage().contains("Database connection failed"));
        assertEquals(0, response.getApiConnectionCount());

        verify(apiConnectionRepository, times(1)).findAllByActiveStatus(ActiveStatus.ACTIVE);
    }

    @Test
    void testGetAllApiConnections_RepositoryThrowsRuntimeException() {
        // Arrange
        when(apiConnectionRepository.findAllByActiveStatus(ActiveStatus.ACTIVE)).thenThrow(new RuntimeException("Unexpected error occurred"));

        GetAllApiConnectionsRequest request = GetAllApiConnectionsRequest.newBuilder().build();

        // Act
        ApiConnectionListResponse response = blockingStub.getAllApiConnections(request);

        // Assert
        assertNotNull(response);
        assertFalse(response.getSuccess());
        assertTrue(response.getMessage().contains("[getAllApiConnections] error"));
        assertTrue(response.getMessage().contains("Unexpected error occurred"));

        verify(apiConnectionRepository, times(1)).findAllByActiveStatus(ActiveStatus.ACTIVE);
    }

    @Test
    void testGetAllApiConnections_LargeDataset() {
        // Arrange
        int numberOfConnections = 100;
        List<ApiConnection> apiConnections = new java.util.ArrayList<>();
        for (int i = 0; i < numberOfConnections; i++) {
            apiConnections.add(buildTestApiConnection(
                    UUID.randomUUID(),
                    "/api/endpoint/" + i,
                    AccessLevel.values()[i % 3],
                    ApiMethod.values()[i % 6],
                    "Endpoint " + i
            ));
        }

        when(apiConnectionRepository.findAllByActiveStatus(ActiveStatus.ACTIVE)).thenReturn(apiConnections);

        GetAllApiConnectionsRequest request = GetAllApiConnectionsRequest.newBuilder().build();

        // Act
        ApiConnectionListResponse response = blockingStub.getAllApiConnections(request);

        // Assert
        assertNotNull(response);
        assertTrue(response.getSuccess());
        assertEquals(numberOfConnections, response.getApiConnectionCount());

        // Verify a few random entries
        assertEquals("/api/endpoint/0", response.getApiConnection(0).getEndpoint());
        assertEquals("/api/endpoint/50", response.getApiConnection(50).getEndpoint());
        assertEquals("/api/endpoint/99", response.getApiConnection(99).getEndpoint());

        verify(apiConnectionRepository, times(1)).findAllByActiveStatus(ActiveStatus.ACTIVE);
    }

    @Test
    void testGetAllApiConnections_VerifyAllFieldsMapped() {
        // Arrange
        UUID id = UUID.randomUUID();
        ApiConnection apiConnection = ApiConnection.builder()
                .id(id)
                .endpoint("/api/complete")
                .accessLevel(AccessLevel.BASED_ROLE)
                .method(ApiMethod.DELETE)
                .description("Complete endpoint")
                .build();

        when(apiConnectionRepository.findAllByActiveStatus(ActiveStatus.ACTIVE)).thenReturn(List.of(apiConnection));

        GetAllApiConnectionsRequest request = GetAllApiConnectionsRequest.newBuilder().build();

        // Act
        ApiConnectionListResponse response = blockingStub.getAllApiConnections(request);

        // Assert
        assertNotNull(response);
        assertTrue(response.getSuccess());
        assertEquals(1, response.getApiConnectionCount());

        com.thworld.grpc.entity.v1.ApiConnection conn = response.getApiConnection(0);
        assertEquals(id.toString(), conn.getId().getValue());
        assertEquals("/api/complete", conn.getEndpoint());
        assertEquals(com.thworld.grpc.enumerate.ApiAccessLevel.BASED_ROLE, conn.getAccessLevel());
        assertEquals(com.thworld.grpc.enumerate.ApiMethod.DELETE, conn.getMethod().getValue());
        assertEquals("Complete endpoint", conn.getDescription().getValue());

        verify(apiConnectionRepository, times(1)).findAllByActiveStatus(ActiveStatus.ACTIVE);
    }

    // Helper method to build a test ApiConnection entity
    private ApiConnection buildTestApiConnection(UUID id, String endpoint, AccessLevel accessLevel, ApiMethod method, String description) {
        return ApiConnection.builder()
                .id(id)
                .service("test-service")
                .controller("TestController")
                .endpoint(endpoint)
                .accessLevel(accessLevel)
                .method(method)
                .description(description)
                .build();
    }
}
