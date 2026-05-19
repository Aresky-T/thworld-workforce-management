package com.thworld.scheduling_service.service;

import java.util.List;
import java.util.Optional;

public interface ICrudService<T, ID, C, U> {
    Optional<T> findById(ID id);
    List<T> findAll();
    T create(C request);
    T update(ID id, U request);
    void delete(ID id);
}
