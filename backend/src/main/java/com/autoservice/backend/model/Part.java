package com.autoservice.backend.model;

import com.autoservice.backend.enums.PartCategory;
import jakarta.persistence.*;
import lombok.Data;
import org.hibernate.annotations.BatchSize;

import java.util.ArrayList;
import java.util.List;

@Entity
@Data
@Table(name = "Parts")
public class Part {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    private String code;
    private String name;
    private String manufacturer;
    @Enumerated(EnumType.STRING)
    private PartCategory category;
    private Double price;
    private boolean active = true;

    private String thumbnailUrl;
    @OneToMany(mappedBy = "part", cascade = CascadeType.ALL, orphanRemoval = true)
    @BatchSize(size = 50)
    private List<PartImage> imageList = new ArrayList<>();
}
