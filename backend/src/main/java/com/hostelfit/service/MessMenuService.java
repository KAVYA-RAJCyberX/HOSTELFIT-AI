package com.hostelfit.service;

import com.hostelfit.dto.DomainDtos;
import com.hostelfit.entity.MessMenuEntity;
import com.hostelfit.repository.MessMenuRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

@Service
public class MessMenuService {

    private final MessMenuRepository messRepo;

    public MessMenuService(MessMenuRepository messRepo) {
        this.messRepo = messRepo;
    }

    public List<MessMenuEntity> listUserMenus(UUID userId) {
        return messRepo.findByUserIdOrderByUpdatedAtDesc(userId);
    }

    @Transactional
    public MessMenuEntity createMenu(UUID userId, DomainDtos.MessMenuRequest req) {
        MessMenuEntity entity = new MessMenuEntity();
        entity.setUserId(userId);
        entity.setName(req.name().trim());
        entity.setSource(req.source());
        entity.setActive(req.active());
        entity.setMenuDaysJson(req.menuDaysJson());
        return messRepo.save(entity);
    }

    @Transactional
    public MessMenuEntity updateMenu(UUID userId, UUID menuId, DomainDtos.MessMenuRequest req) {
        MessMenuEntity entity = messRepo.findByIdAndUserId(menuId, userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Mess menu not found"));
        entity.setName(req.name().trim());
        entity.setSource(req.source());
        entity.setActive(req.active());
        entity.setMenuDaysJson(req.menuDaysJson());
        entity.setUpdatedAt(Instant.now());
        return messRepo.save(entity);
    }

    @Transactional
    public void deleteMenu(UUID userId, UUID menuId) {
        MessMenuEntity entity = messRepo.findByIdAndUserId(menuId, userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Mess menu not found"));
        messRepo.delete(entity);
    }
}
