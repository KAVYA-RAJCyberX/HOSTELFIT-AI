package com.hostelfit.controller;

import com.hostelfit.dto.DomainDtos;
import com.hostelfit.entity.MessMenuEntity;
import com.hostelfit.security.AuthenticatedUserResolver;
import com.hostelfit.service.MessMenuService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/mess-menu")
@Tag(name = "Mess Menu", description = "Hostel mess weekly menu management")
public class MessMenuController {

    private final AuthenticatedUserResolver userResolver;
    private final MessMenuService messMenuService;

    public MessMenuController(AuthenticatedUserResolver userResolver, MessMenuService messMenuService) {
        this.userResolver = userResolver;
        this.messMenuService = messMenuService;
    }

    @GetMapping
    @Operation(summary = "List user's hostel mess menus")
    public List<MessMenuEntity> list(Authentication auth) {
        return messMenuService.listUserMenus(userResolver.requireUserId(auth));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Create a new hostel mess menu")
    public MessMenuEntity create(
            Authentication auth,
            @Valid @RequestBody DomainDtos.MessMenuRequest req
    ) {
        return messMenuService.createMenu(userResolver.requireUserId(auth), req);
    }

    @PutMapping("/{id}")
    @Operation(summary = "Update an existing hostel mess menu owned by the user")
    public MessMenuEntity update(
            Authentication auth,
            @PathVariable UUID id,
            @Valid @RequestBody DomainDtos.MessMenuRequest req
    ) {
        return messMenuService.updateMenu(userResolver.requireUserId(auth), id, req);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Delete a hostel mess menu owned by the user")
    public void delete(Authentication auth, @PathVariable UUID id) {
        messMenuService.deleteMenu(userResolver.requireUserId(auth), id);
    }
}
