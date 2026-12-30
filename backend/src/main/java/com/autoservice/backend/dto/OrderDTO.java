package com.autoservice.backend.dto;

import com.autoservice.backend.enums.OrderStatus;
import com.autoservice.backend.model.Order;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class OrderDTO {
    private Long id;
    private Long userId;
    private String userEmail;
    private Double totalPrice;
    private LocalDateTime createdAt;
    private OrderStatus status;
    private List<OrderItemDTO> orderItemList;

    public static OrderDTO mapToDTO(Order order) {
        if (order == null) return null;
        OrderDTO dto = new OrderDTO();
        dto.setId(order.getId());
        dto.setCreatedAt(order.getCreatedAt());
        dto.setTotalPrice(order.getTotalPrice());
        dto.setUserId(order.getUserId());
        dto.setStatus(order.getStatus() != null ? order.getStatus() : OrderStatus.PENDING);
        dto.setOrderItemList(order.getOrderItemList().stream().map(OrderItemDTO::mapToDTO).toList());

        return dto;
    }
}
