package com.thworld.common_service.service.staticcategory;

import com.thworld.common_service.dto.request.staticcategory.StaticCategoryCreateForm;
import com.thworld.common_service.dto.request.staticcategory.StaticCategoryFilter;
import com.thworld.common_service.dto.request.staticcategory.StaticCategoryUpdateForm;
import com.thworld.common_service.dto.response.staticcategory.StaticCategoryDetails;
import com.thworld.common_service.dto.response.staticcategory.StaticCategoryResponse;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.util.UUID;

public interface StaticCategoryService {

    Page<StaticCategoryResponse> getAll(Pageable pageable, StaticCategoryFilter filter);

    StaticCategoryDetails getById(UUID id);

    StaticCategoryResponse create(StaticCategoryCreateForm form);

    StaticCategoryResponse update(UUID id, StaticCategoryUpdateForm form);

    void delete(UUID id);
}
