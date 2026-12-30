package com.autoservice.backend.config;

import com.autoservice.backend.enums.Role;
import com.autoservice.backend.model.Inventory;
import com.autoservice.backend.model.Part;
import com.autoservice.backend.model.ServiceLocation;
import com.autoservice.backend.model.User;
import com.autoservice.backend.repository.InventoryRepository;
import com.autoservice.backend.repository.PartRepository;
import com.autoservice.backend.repository.ServiceLocationRepository;
import com.autoservice.backend.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.util.List;

@Component
@RequiredArgsConstructor
public class DataInitializer implements CommandLineRunner {

    private final PartRepository partRepository;
    private final ServiceLocationRepository serviceLocationRepository;
    private final InventoryRepository inventoryRepository;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Override
    public void run(String... args) {
        seedDefaultUsers();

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

    private void seedDefaultUsers() {
        createUserIfMissing("admin@autoservice.ro", "admin123", "Admin", "AutoService", "0700000001", Role.ADMIN);
        createUserIfMissing("angajat@autoservice.ro", "angajat123", "Andrei", "Popescu", "0700000002", Role.STOCK_MANAGER);
        createUserIfMissing("client@autoservice.ro", "client123", "Maria", "Ionescu", "0700000003", Role.CLIENT);
    }

    private void createUserIfMissing(String email, String rawPassword, String first, String last, String phone, Role role) {
        if (!userRepository.existsByEmail(email)) {
            User user = new User();
            user.setEmail(email);
            user.setPassword(passwordEncoder.encode(rawPassword));
            user.setFirstName(first);
            user.setLastName(last);
            user.setPhoneNumber(phone);
            user.setRole(role);
            userRepository.save(user);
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
