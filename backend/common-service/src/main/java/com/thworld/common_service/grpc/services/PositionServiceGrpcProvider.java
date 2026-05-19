package com.thworld.common_service.grpc.services;

import com.thworld.common_service.grpc.GeneralGrpcResources;
import com.thworld.common_service.repository.PositionRepository;
import com.thworld.grpc.service.v1.position.GetPositionByCodeRequest;
import com.thworld.grpc.service.v1.position.GetPositionByIdRequest;
import com.thworld.grpc.service.v1.position.PositionResponse;
import com.thworld.grpc.service.v1.position.PositionServiceGrpc;
import io.grpc.stub.StreamObserver;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import net.devh.boot.grpc.server.service.GrpcService;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;
import java.util.UUID;

@Slf4j
@GrpcService
@RequiredArgsConstructor
public class PositionServiceGrpcProvider extends PositionServiceGrpc.PositionServiceImplBase {
    private final PositionRepository positionRepository;

    @Transactional
    @Override
    public void getPositionById(GetPositionByIdRequest request, StreamObserver<PositionResponse> responseObserver) {
        PositionResponse response;
        try {
            java.util.UUID positionId = UUID.fromString(request.getId().getValue());
            response = buildPositionResponse(
                    positionRepository.findById(positionId),
                    request.getWithSkills(),
                    "Position not found with id " + positionId
            );
        } catch (Exception e) {
            log.error("Error retrieving position by id: {}",  e.getMessage(), e);
            response = buildErrorPositionResponse("Error retrieving position by id: " + e.getMessage());
        }
        responseObserver.onNext(response);
        responseObserver.onCompleted();
    }

    @Transactional
    @Override
    public void getPositionByCode(GetPositionByCodeRequest request, StreamObserver<PositionResponse> responseObserver) {
        PositionResponse response;
        try {
            log.info("Getting position by code: {}", request.getCode());
            response = buildPositionResponse(
                    positionRepository.findByCode(request.getCode()),
                    request.getWithSkills(),
                    "Position not found with code: " + request.getCode()
            );
        } catch (Exception e) {
            log.error("Error retrieving position by code: {}",  e.getMessage(), e);
            response = buildErrorPositionResponse("Error retrieving position by code: " + e.getMessage());
        }
        responseObserver.onNext(response);
        responseObserver.onCompleted();
    }

    private PositionResponse buildPositionResponse(
            Optional<com.thworld.common_service.entity.Position> positionOpt,
            boolean withSkills, String errorMessage
    ) {
        return positionOpt
                .map(position -> buildPositionResponse(position, withSkills))
                .orElseGet(() -> buildErrorPositionResponse(errorMessage));
    }

    private PositionResponse buildPositionResponse(com.thworld.common_service.entity.Position position, boolean withSkills) {
        return PositionResponse.newBuilder()
                .setPosition(GeneralGrpcResources.convertPositionToProto(position, withSkills))
                .setSuccess(true)
                .build();
    }

    private PositionResponse buildErrorPositionResponse(String message) {
        return PositionResponse.newBuilder()
                .setSuccess(false)
                .setMessage(message)
                .build();
    }
}
