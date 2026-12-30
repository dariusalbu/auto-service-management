package com.autoservice.backend.service;

import com.autoservice.backend.dto.OrderDTO;
import com.autoservice.backend.enums.OrderStatus;
import com.autoservice.backend.model.*;
import com.autoservice.backend.repository.*;
import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class OrderService {
    private final UserRepository userRepository;
    private final CartRepository cartRepository;
    private final CartItemRepository cartItemRepository;
    private final OrderRepository orderRepository;
    private final InventoryRepository inventoryRepository;

    public void deleteOrder(Long id) {
        if (!orderRepository.existsById(id)) {
            throw new RuntimeException("The order you are trying to delete does not exist!");
        }
        orderRepository.deleteById(id);
    }

    @Transactional
    public OrderDTO placeOrder(String mail) {
        User user = userRepository.findUserByEmail(mail)
                .orElseThrow(() -> new RuntimeException("User not found."));

        Cart cart = cartRepository.findCartByUserId(user.getId())
                .orElseThrow(() -> new RuntimeException("Cart not found"));

        if (cart.getCartItemList().isEmpty()) {
            throw new RuntimeException("Cannot place order with an empty cart!");
        }

        Order order = new Order();
        order.setUserId(cart.getUserId());
        order.setCreatedAt(LocalDateTime.now());
        order.setStatus(OrderStatus.PENDING);

        Double totalSum = 0.0;
        List<OrderItem> orderItemList = new ArrayList<>();

        for (CartItem cartItem : cart.getCartItemList()) {
            Inventory inventory = inventoryRepository
                    .findByPartIdAndServiceLocationId(cartItem.getPart().getId(), cartItem.getServiceLocation().getId())
                    .orElseThrow(() -> new RuntimeException("No inventory for these ids"));

            if (inventory.getCurrentStock() < cartItem.getQuantity()) {
                throw new RuntimeException("Insufficient stock for " + cartItem.getPart().getName() +
                        " at location " + cartItem.getServiceLocation().getLocationName());
            }

            inventory.setCurrentStock(inventory.getCurrentStock() - cartItem.getQuantity());
            inventoryRepository.save(inventory);

            OrderItem orderItem = new OrderItem();
            orderItem.setOrder(order);
            orderItem.setQuantity(cartItem.getQuantity());
            orderItem.setPart(cartItem.getPart());
            orderItem.setPriceAtPurchase(cartItem.getPart().getPrice());

            totalSum += orderItem.getPriceAtPurchase() * orderItem.getQuantity();
            orderItemList.add(orderItem);
        }

        order.setTotalPrice(totalSum);
        order.setOrderItemList(orderItemList);

        Order saved = orderRepository.save(order);

        cartItemRepository.deleteAll(cart.getCartItemList());
        cart.getCartItemList().clear();

        OrderDTO dto = OrderDTO.mapToDTO(saved);
        dto.setUserEmail(user.getEmail());
        return dto;
    }

    @Transactional
    public List<OrderDTO> getOrdersByUser(String mail) {
        User user = userRepository.findUserByEmail(mail)
                .orElseThrow(() -> new RuntimeException("User not found"));
        return orderRepository.getOrdersByUserId(user.getId()).stream()
                .sorted(Comparator.comparing(Order::getCreatedAt, Comparator.nullsLast(Comparator.reverseOrder())))
                .map(order -> {
                    OrderDTO dto = OrderDTO.mapToDTO(order);
                    dto.setUserEmail(user.getEmail());
                    return dto;
                })
                .toList();
    }

    @Transactional
    public List<OrderDTO> getAllOrders() {
        Map<Long, String> emailByUserId = userRepository.findAll().stream()
                .collect(Collectors.toMap(User::getId, User::getEmail, (a, b) -> a));

        return orderRepository.findAll().stream()
                .sorted(Comparator.comparing(Order::getCreatedAt, Comparator.nullsLast(Comparator.reverseOrder())))
                .map(order -> {
                    OrderDTO dto = OrderDTO.mapToDTO(order);
                    dto.setUserEmail(emailByUserId.getOrDefault(order.getUserId(), "User #" + order.getUserId()));
                    return dto;
                })
                .toList();
    }

    @Transactional
    public OrderDTO updateOrderStatus(Long id, OrderStatus status) {
        Order order = orderRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Order not found."));
        order.setStatus(status);
        Order saved = orderRepository.save(order);
        OrderDTO dto = OrderDTO.mapToDTO(saved);
        userRepository.findById(saved.getUserId()).ifPresent(u -> dto.setUserEmail(u.getEmail()));
        return dto;
    }
}
