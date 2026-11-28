package com.placementportal.service;

import com.placementportal.dto.NotificationDto;
import com.placementportal.dto.NotificationSummaryDto;
import com.placementportal.entity.Notification;
import com.placementportal.entity.User;
import com.placementportal.exception.ResourceNotFoundException;
import com.placementportal.repository.NotificationRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class NotificationService {

    private final NotificationRepository notificationRepository;

    public NotificationService(NotificationRepository notificationRepository) {
        this.notificationRepository = notificationRepository;
    }

    @Transactional
    public void createNotification(User recipient, String type, String title, String message, String linkUrl) {
        if (recipient == null) {
            return;
        }
        Notification n = new Notification();
        n.setRecipient(recipient);
        n.setType(type);
        n.setTitle(truncate(title, 180));
        n.setMessage(truncate(message, 500));
        n.setLinkUrl(truncate(linkUrl, 255));
        n.setRead(false);
        notificationRepository.save(n);
    }

    @Transactional(readOnly = true)
    public NotificationSummaryDto listForUser(Long userId) {
        long unread = notificationRepository.countByRecipientIdAndReadFalse(userId);
        List<NotificationDto> items = notificationRepository.findTop25ByRecipientIdOrderByCreatedAtDesc(userId)
            .stream()
            .map(NotificationService::toDto)
            .toList();
        return new NotificationSummaryDto(unread, items);
    }

    @Transactional
    public NotificationSummaryDto markRead(Long userId, Long notificationId) {
        Notification notification = notificationRepository.findByIdAndRecipientId(notificationId, userId)
            .orElseThrow(() -> new ResourceNotFoundException("Notification not found"));
        if (!notification.isRead()) {
            notification.setRead(true);
            notificationRepository.save(notification);
        }
        return listForUser(userId);
    }

    @Transactional
    public NotificationSummaryDto markAllRead(Long userId) {
        notificationRepository.markAllReadByRecipientId(userId);
        return listForUser(userId);
    }

    public static NotificationDto toDto(Notification n) {
        return new NotificationDto(
            n.getId(),
            n.getType(),
            n.getTitle(),
            n.getMessage(),
            n.getLinkUrl(),
            n.isRead(),
            n.getCreatedAt()
        );
    }

    private static String truncate(String val, int maxLen) {
        if (val == null) return null;
        return val.length() <= maxLen ? val : val.substring(0, maxLen - 3) + "...";
    }
}
