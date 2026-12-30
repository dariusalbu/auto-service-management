package com.autoservice.backend.repository;

import com.autoservice.backend.model.Part;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface PartRepository extends JpaRepository<Part, Long> {
    @Override
    @EntityGraph(attributePaths = "imageList")
    List<Part> findAll();
}
