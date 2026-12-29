package com.autoservice.backend.config;

import com.autoservice.backend.model.Inventory;
import com.autoservice.backend.model.Part;
import com.autoservice.backend.model.ServiceLocation;
import com.autoservice.backend.repository.InventoryRepository;
import com.autoservice.backend.repository.PartRepository;
import com.autoservice.backend.repository.ServiceLocationRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import java.util.List;

@Component
@RequiredArgsConstructor
public class DataInitializer implements CommandLineRunner {

    private final PartRepository partRepository;
    private final ServiceLocationRepository serviceLocationRepository;
    private final InventoryRepository inventoryRepository;

    @Override
    public void run(String... args) {
        if (serviceLocationRepository.count() < 5) {
            seedExtraLocations();
        }

        List<Part> parts = partRepository.findAll();
        List<ServiceLocation> locations = serviceLocationRepository.findAll();

        if (!parts.isEmpty() && !locations.isEmpty() && inventoryRepository.count() == 0) {
            int[] sampleStocks = {24, 18, 12, 8, 5, 3, 2, 0, 15, 30, 4, 0, 9, 14, 1, 22};
            int idx = 0;

            for (Part part : parts) {
                if (!part.isActive()) {
                    part.setActive(true);
                    partRepository.save(part);
                }

                // Seed stock in 2 locations per part for a realistic distribution
                for (int offset = 0; offset < Math.min(2, locations.size()); offset++) {
                    ServiceLocation loc = locations.get((idx + offset) % locations.size());
                    if (inventoryRepository.findByPartIdAndServiceLocationId(part.getId(), loc.getId()).isEmpty()) {
                        Inventory inv = new Inventory();
                        inv.setPart(part);
                        inv.setServiceLocation(loc);
                        inv.setCurrentStock(sampleStocks[(idx + offset) % sampleStocks.length]);
                        inventoryRepository.save(inv);
                    }
                }
                idx++;
            }
        }
    }

    private void seedExtraLocations() {
        List<String[]> extras = List.of(
                new String[]{"AutoService Timișoara Vest", "Calea Șagului 104", "Timișoara"},
                new String[]{"AutoService Brașov Est", "Str. Hărmanului 52", "Brașov"}
        );

        List<ServiceLocation> existing = serviceLocationRepository.findAll();
        for (String[] item : extras) {
            boolean exists = existing.stream()
                    .anyMatch(loc -> item[0].equalsIgnoreCase(loc.getLocationName()));
            if (!exists) {
                ServiceLocation loc = new ServiceLocation();
                loc.setLocationName(item[0]);
                loc.setAddress(item[1]);
                loc.setCity(item[2]);
                serviceLocationRepository.save(loc);
            }
        }
    }
}
