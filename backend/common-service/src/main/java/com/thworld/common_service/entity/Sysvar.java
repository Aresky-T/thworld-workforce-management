package com.thworld.common_service.entity;

import jakarta.persistence.*;
import lombok.*;

import java.io.Serial;
import java.io.Serializable;
import java.util.UUID;

/**
 * Entity for sysvars table - System Variables Table
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "sysvars")
public class Sysvar implements Serializable {

    @Serial
    private static final long serialVersionUID = 1L;

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(name = "id", columnDefinition = "uuid")
    private UUID id;

    @Column(name = "var_name", unique = true, nullable = false)
    private String varName;

    @Column(name = "var_value", length = 2000, nullable = false)
    private String varValue;

    @Column(name = "var_description", length = 300)
    private String varDescription;

}
