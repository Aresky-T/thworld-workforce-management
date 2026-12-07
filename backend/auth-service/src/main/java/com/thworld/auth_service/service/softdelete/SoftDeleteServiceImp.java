package com.thworld.auth_service.service.softdelete;

import com.thworld.auth_service.entity.SoftDeletable;
import com.thworld.auth_service.repository.SoftDeleteRepository;
import jakarta.persistence.EntityManager;
import jakarta.persistence.EntityNotFoundException;
import jakarta.persistence.PersistenceContext;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Collection;
import java.util.List;

@Service
@RequiredArgsConstructor
public abstract class SoftDeleteServiceImp <E extends SoftDeletable, ID, R extends SoftDeleteRepository<E, ID>>
        implements SoftDeleteService<E, ID, R> {
    protected abstract R getRepository();
    protected abstract Class<E> getEntityClass();

    @PersistenceContext
    private EntityManager entityManager;

    @Override
    public E findDeletedById(ID id) {
        return entityManager.createQuery(
                "select e from " + getEntityClass().getSimpleName()
                        + " e where e.id = :id and e.deletedAt is not null", getEntityClass())
                .setParameter("id", id)
                .getSingleResult();
    }

    @Override
    public List<E> findAllDeleted() {
        return entityManager.createQuery(
                "select e from " + getEntityClass().getSimpleName()
                + " e where e.deletedAt is not null", getEntityClass()
        ).getResultList();
    }

    @Override
    @Transactional
    public void delete(ID id) {
        delete(id, getCurrentUser());
    }

    @Override
    @Transactional
    public void delete(ID id, String deletedBy) {
        E entity = getRepository().findById(id)
                .orElseThrow(() -> new EntityNotFoundException(id.toString()));

        delete(entity, deletedBy);
    }

    @Override
    @Transactional
    public void delete(E entity) {
        delete(entity, getCurrentUser());
    }

    @Override
    @Transactional
    public void deleteAll(Iterable<ID> ids) {
        List<E> entities = getRepository().findAllById(ids);
        delete(entities, getCurrentUser());
    }

    @Override
    @Transactional
    public void hardDelete(ID id) {
        E entity = getRepository().findById(id)
                .orElseThrow(() -> new EntityNotFoundException(id.toString()));
        getRepository().delete(entity);
    }

    @Override
    @Transactional
    public void restore(ID id) {
        E entity = getRepository().findById(id)
                .orElseThrow(() -> new EntityNotFoundException(id.toString()));
        restore(entity);
    }

    protected void delete(E entity, String deletedBy) {
        entity.markDeleted(deletedBy);
        getRepository().save(entity);
    }

    protected void delete(Collection<E> entities, String deletedBy) {
        entities.forEach(e -> e.markDeleted(deletedBy));
        getRepository().saveAll(entities);
    }

    protected void restore(E entity) {
        entity.restore();
        getRepository().save(entity);
    }

    private String getCurrentUser() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        return (auth != null && auth.isAuthenticated()) ? auth.getName() : "system";
    }
}
