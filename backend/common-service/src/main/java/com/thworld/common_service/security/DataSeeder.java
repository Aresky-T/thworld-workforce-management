package com.thworld.common_service.security;

import com.google.common.collect.Lists;
import com.thworld.common_service.entity.Group;
import com.thworld.common_service.entity.User;
import com.thworld.common_service.entity.UserGroupMapping;
import com.thworld.common_service.enumerate.ActiveStatus;
import com.thworld.common_service.repository.GroupRepository;
import com.thworld.common_service.repository.UserGroupMappingRepository;
import com.thworld.common_service.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.core.env.Environment;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;

@Slf4j
@Service
@RequiredArgsConstructor
public class DataSeeder {
    private static final String SUPER_ADMIN = "SUPER_ADMIN";

    private final UserRepository userRepository;
    private final GroupRepository groupRepository;
    private final UserGroupMappingRepository userGroupMappingRepository;
    private final PasswordEncoder passwordEncoder;

    @Value("${superadmin.username}")
    private String superAdminUsername;

    @Value("${superadmin.password}")
    private String superAdminPassword;

    @Value("${superadmin.email}")
    private String superAdminEmail;

    @EventListener(ApplicationReadyEvent.class)
    public void seed() {
        seedSuperAdminGroup();
        seedSuperAdminUser();
    }

    private void seedSuperAdminGroup() {
        if (groupRepository.findByCode(SUPER_ADMIN).isPresent()) return;
        Group superAdminGroup = Group.builder()
                .code(SUPER_ADMIN)
                .name("Super Admin")
                .fullAccessApi(true)
                .fullAccessView(true)
                .status(ActiveStatus.ACTIVE)
                .description("Super Admin for System")
                .build();

        groupRepository.save(superAdminGroup);
        log.info("Created SUPER_ADMIN group successfully!");
    }

    private void seedSuperAdminUser() {
        final String username = superAdminUsername;
        if (userRepository.findByUsername(username).isPresent()) return; // đã tồn tại thì bỏ qua

        Group superAdminGroup = groupRepository.findByCode(SUPER_ADMIN)
                .orElseThrow(() -> new RuntimeException("SUPER_ADMIN group not found"));

        User superAdminUser = User.builder()
                .username(username)
                .password(passwordEncoder.encode(superAdminPassword))
                .email(superAdminEmail)
                .status(ActiveStatus.ACTIVE)
                .build();

        User savedUser = userRepository.save(superAdminUser);

        UserGroupMapping userGroup = UserGroupMapping.builder()
                .id(new UserGroupMapping.UserGroupMappingId(savedUser.getId(), superAdminGroup.getId()))
                .user(savedUser)
                .group(superAdminGroup)
                .build();

        userGroupMappingRepository.save(userGroup);
        log.info("Created SUPER_ADMIN user successfully!");
    }
}
