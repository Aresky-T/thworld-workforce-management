package com.thworld.common_service.grpc.services;

import com.thworld.common_service.enumerate.ActiveStatus;
import com.thworld.common_service.grpc.GeneralGrpcResources;
import com.thworld.common_service.repository.SkillRepository;
import com.thworld.common_service.utils.GeneralResources;
import com.thworld.grpc.entity.v1.Skill;
import com.thworld.grpc.service.v1.skill.*;
import com.thworld.grpc.uuid.Uuid;
import io.grpc.stub.StreamObserver;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import net.devh.boot.grpc.server.service.GrpcService;

import java.util.List;

@Slf4j
@GrpcService
@RequiredArgsConstructor
public class SkillServiceGrpcProvider extends SkillServiceGrpc.SkillServiceImplBase {
    private final SkillRepository skillRepository;

    @Override
    public void getSkillById(GetSkillByIdRequest request, StreamObserver<SkillResponse> responseObserver) {
        SkillResponse response;
        try {
            java.util.UUID skillId = GeneralResources.convertStringToUUID(request.getId().getValue());
            if (skillId == null) {
                response = buildErrorSkillResponse("Skill id not found in request.");
            } else {
                com.thworld.common_service.entity.Skill skill = skillRepository
                        .findByIdAndStatus(skillId, ActiveStatus.ACTIVE).orElse(null);
                if (skill == null) {
                    response = buildErrorSkillResponse("Skill not found with id: " + skillId.toString());
                } else {
                    response = buildSkillResponse(skill);
                }
            }
        } catch (Exception e) {
            log.error("[getSkillById] Error retrieved skill: {}", e.getMessage());
            response = buildErrorSkillResponse(e.getMessage());
        }
        responseObserver.onNext(response);
        responseObserver.onCompleted();
    }

    @Override
    public void getSkillByCode(GetSkillByCodeRequest request, StreamObserver<SkillResponse> responseObserver) {
        SkillResponse response;
        try {
            String skillCode = request.getCode();
            com.thworld.common_service.entity.Skill skill = skillRepository
                    .findByCodeAndStatus(skillCode, ActiveStatus.ACTIVE).orElse(null);
            if (skill == null) {
                response = buildErrorSkillResponse("Skill not found with code: " + skillCode);
            } else {
                response = buildSkillResponse(skill);
            }
        } catch (Exception e) {
            log.error("[getSkillByCode] Error retrieved skill: {}", e.getMessage());
            response = buildErrorSkillResponse(e.getMessage());
        }
        responseObserver.onNext(response);
        responseObserver.onCompleted();
    }

    @Override
    public void getSkillsByIds(GetSkillsByIdsRequest request, StreamObserver<SkillListResponse> responseObserver) {
        SkillListResponse response;
        try {
            List<java.util.UUID> skillIds = request.getIdsList().stream()
                    .map(Uuid.UUID::getValue)
                    .map(GeneralResources::convertStringToUUID)
                    .toList();
            List<com.thworld.common_service.entity.Skill> grpcSkills = skillRepository
                    .findAllByIdInAndStatus(skillIds, ActiveStatus.ACTIVE);
            response = buildSkillListResponse(grpcSkills);
        } catch (Exception e) {
            log.error("[getSkillsByIds] Error retrieved skills: {}", e.getMessage());
            response = buildErrorSkillListResponse(e.getMessage());
        }
        responseObserver.onNext(response);
        responseObserver.onCompleted();
    }

    @Override
    public void getSkillsByCodes(GetSkillsByCodesRequest request, StreamObserver<SkillListResponse> responseObserver) {
        SkillListResponse response;
        try {
            List<String> skillCodes = request.getCodesList();
            List<com.thworld.common_service.entity.Skill> grpcSkills = skillRepository
                    .findAllByCodeInAndStatus(skillCodes, ActiveStatus.ACTIVE);
            response = buildSkillListResponse(grpcSkills);
        } catch (Exception e) {
            log.error("[getSkillsByCodes] Error retrieved skills: {}", e.getMessage());
            response = buildErrorSkillListResponse(e.getMessage());
        }
        responseObserver.onNext(response);
        responseObserver.onCompleted();
    }

    private SkillResponse buildSkillResponse(com.thworld.common_service.entity.Skill dbSkill) {
        return SkillResponse.newBuilder()
                .setSkill(GeneralGrpcResources.convertSkillToProto(dbSkill))
                .setSuccess(true)
                .build();
    }

    private SkillResponse buildErrorSkillResponse(String error) {
        return SkillResponse.newBuilder().setSuccess(false).setMessage(error).build();
    }

    private SkillListResponse buildSkillListResponse(List<com.thworld.common_service.entity.Skill> dbSkills) {
        return SkillListResponse.newBuilder()
                .addAllSkills(dbSkills.stream().map(GeneralGrpcResources::convertSkillToProto).toList())
                .setSuccess(true)
                .build();
    }

    private SkillListResponse buildErrorSkillListResponse(String error) {
        return SkillListResponse.newBuilder()
                .setMessage(error)
                .setSuccess(false)
                .build();
    }
}
