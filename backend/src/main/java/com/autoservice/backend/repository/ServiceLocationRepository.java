package com.autoservice.backend.repository;

import com.autoservice.backend.model.ServiceLocation;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ServiceLocationRepository extends JpaRepository<ServiceLocation, Long> {
    @Query("SELECT s FROM ServiceLocation s WHERE " +
            "(:locationName IS NULL OR LOWER(s.locationName) LIKE LOWER(CONCAT('%', CAST(:locationName AS string), '%'))) AND " +
            "(:address IS NULL OR LOWER(s.address) LIKE LOWER(CONCAT('%', CAST(:address AS string), '%'))) AND " +
            "(:city IS NULL OR LOWER(s.city) LIKE LOWER(CONCAT('%', CAST(:city AS string), '%')))")
    Page<ServiceLocation> filterLocations(@Param("locationName") String locationName,
                                          @Param("address") String address,
                                          @Param("city") String city,
                                          Pageable pageable);
}
