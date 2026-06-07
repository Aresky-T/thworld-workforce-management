import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/apis';
import toast from 'react-hot-toast';
import { Plus, Edit2, Trash2, Search, Bell, Info } from 'lucide-react';
import { showConfirm } from '@/components/common/ConfirmModal';
import Pagination from '@/components/common/Pagination';
import type {
  NotificationTemplateResponse,
  NotificationTemplateRequest,
} from '@/types/notification-template.types';

// Helper to parse placeholders from templates (e.g. {{placeholderName}})
const extractPlaceholders = (templateStr: string): string[] => {
  if (!templateStr) return [];
  const placeholders = new Set<string>();
  let index = 0;
  while ((index = templateStr.indexOf('{{', index)) !== -1) {
    const end = templateStr.indexOf('}}', index);
    if (end !== -1) {
      const val = templateStr.substring(index + 2, end).trim();
      if (val) {
        placeholders.add(val);
      }
      index = end + 2;
    } else {
      break;
    }
  }
  return Array.from(placeholders);
};

export const NotificationTemplateManagementPage = () => {
  const queryClient = useQueryClient();

  // Filters & Pagination
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);
  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  // Modals state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<NotificationTemplateResponse | null>(null);

  // Form states
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [entityType, setEntityType] = useState<
    'SCHEDULE' | 'SHIFT' | 'LEAVE_REQUEST' | 'SHIFT_SWAP_REQUEST'
  >('SCHEDULE');
  const [titleTemplate, setTitleTemplate] = useState('');
  const [bodyTemplate, setBodyTemplate] = useState('');
  const [actionUrlTemplate, setActionUrlTemplate] = useState('');
  const [supportsInApp, setSupportsInApp] = useState(true);
  const [supportsEmail, setSupportsEmail] = useState(false);
  const [extractedKeywords, setExtractedKeywords] = useState<string[]>([]);

  // Update extracted keywords in real-time when templates change
  useEffect(() => {
    function handleExtract() {
      const kwSet = new Set<string>([
        ...extractPlaceholders(titleTemplate),
        ...extractPlaceholders(bodyTemplate),
        ...extractPlaceholders(actionUrlTemplate),
      ]);
      setExtractedKeywords(Array.from(kwSet));
    }
    handleExtract();
  }, [titleTemplate, bodyTemplate, actionUrlTemplate]);

  // Fetch templates query
  const { data: templatesRes, isLoading } = useQuery({
    queryKey: ['notificationTemplatesList', page, size, searchQuery],
    queryFn: () =>
      api.common.getNotificationTemplates({
        page,
        size,
        search: searchQuery || undefined,
      }),
  });

  const templatesData = templatesRes?.data?.data;
  const templates = templatesData?.content || [];
  const totalPages = templatesData?.totalPages || 1;
  const totalElements = templatesData?.totalElements || 0;

  // Search handler
  const handleSearch = () => {
    setSearchQuery(searchInput);
    setPage(0);
  };

  // Mutations
  const createMutation = useMutation({
    mutationFn: (data: NotificationTemplateRequest) => api.common.createNotificationTemplate(data),
    onSuccess: () => {
      toast.success('Tạo mẫu thông báo thành công!');
      queryClient.invalidateQueries({ queryKey: ['notificationTemplatesList'] });
      handleCloseModal();
    },
    onError: (err: any) => {
      const errorMsg =
        err.response?.data?.error?.message || err.message || 'Không thể tạo mẫu thông báo';
      toast.error(`Thao tác thất bại: ${errorMsg}`);
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: NotificationTemplateRequest }) =>
      api.common.updateNotificationTemplate(id, payload),
    onSuccess: () => {
      toast.success('Cập nhật mẫu thông báo thành công!');
      queryClient.invalidateQueries({ queryKey: ['notificationTemplatesList'] });
      handleCloseModal();
    },
    onError: (err: any) => {
      const errorMsg = err.response?.data?.error?.message || err.message || 'Không thể cập nhật';
      toast.error(`Thao tác thất bại: ${errorMsg}`);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.common.deleteNotificationTemplate(id),
    onSuccess: () => {
      toast.success('Xóa mẫu thông báo thành công!');
      queryClient.invalidateQueries({ queryKey: ['notificationTemplatesList'] });
    },
    onError: (err: any) => {
      const errorMsg = err.response?.data?.error?.message || err.message || 'Không thể xóa mẫu';
      toast.error(`Thao tác thất bại: ${errorMsg}`);
    },
  });

  // Handlers
  const handleOpenCreate = () => {
    setEditingTemplate(null);
    setCode('');
    setName('');
    setDescription('');
    setEntityType('SCHEDULE');
    setTitleTemplate('');
    setBodyTemplate('');
    setActionUrlTemplate('');
    setSupportsInApp(true);
    setSupportsEmail(false);
    setExtractedKeywords([]);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (template: NotificationTemplateResponse) => {
    setEditingTemplate(template);
    setCode(template.code);
    setName(template.name);
    setDescription(template.description || '');
    setEntityType(template.entityType);
    setTitleTemplate(template.titleTemplate);
    setBodyTemplate(template.bodyTemplate);
    setActionUrlTemplate(template.actionUrlTemplate || '');
    setSupportsInApp(template.supportsInApp);
    setSupportsEmail(template.supportsEmail);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!code || !name || !titleTemplate || !bodyTemplate) {
      toast.error('Vui lòng điền đầy đủ các thông tin bắt buộc');
      return;
    }

    const payload: NotificationTemplateRequest = {
      code: code.trim().toUpperCase(),
      name: name.trim(),
      description: description.trim() || undefined,
      entityType,
      titleTemplate: titleTemplate.trim(),
      bodyTemplate: bodyTemplate.trim(),
      actionUrlTemplate: actionUrlTemplate.trim() || undefined,
      supportsInApp,
      supportsEmail,
      keywords: extractedKeywords,
    };

    if (editingTemplate) {
      updateMutation.mutate({ id: editingTemplate.id, payload });
    } else {
      createMutation.mutate(payload);
    }
  };

  const handleDelete = async (id: string, codeVal: string) => {
    const confirm = await showConfirm(
      `Bạn có chắc chắn muốn xóa mẫu thông báo "${codeVal}"? Hành động này không thể hoàn tác.`,
      {
        title: 'Xóa mẫu thông báo',
        confirmText: 'Xác nhận xóa',
        cancelText: 'Quay lại',
        type: 'danger',
      }
    );
    if (confirm) {
      deleteMutation.mutate(id);
    }
  };

  return (
    <div className="tab-pane active">
      {/* Top Action Bar */}
      <div
        className="glass-panel mb-3 d-flex justify-content-between align-items-center"
        style={{ padding: '1rem 1.5rem' }}
      >
        <h3
          style={{
            fontSize: '1.1rem',
            fontWeight: 700,
            margin: 0,
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
          }}
        >
          <Bell size={18} className="text-primary" />
          <span>Quản lý Mẫu thông báo (Notification Templates)</span>
        </h3>
        <button
          onClick={handleOpenCreate}
          className="btn btn-primary btn-sm d-flex align-items-center gap-2"
        >
          <Plus size={16} /> <span>Tạo mẫu mới</span>
        </button>
      </div>

      {/* Filter panel */}
      <div className="glass-panel search-panel mb-3" style={{ padding: '1.25rem' }}>
        <div
          className="search-grid"
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr auto',
            gap: '1rem',
            alignItems: 'end',
          }}
        >
          <div className="form-group mb-0">
            <label htmlFor="filterTemplateSearch">Tìm kiếm mẫu thông báo</label>
            <div className="input-group" style={{ display: 'flex', gap: '8px' }}>
              <input
                id="filterTemplateSearch"
                type="text"
                className="form-control"
                placeholder="Nhập mã hoặc tên mẫu thông báo cần tìm..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
              />
              <button
                type="button"
                className="btn btn-primary d-flex align-items-center gap-2"
                onClick={handleSearch}
              >
                <Search size={16} />
                <span>Tìm kiếm</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Grid Data table */}
      <div className="glass-panel">
        <div className="table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th style={{ width: '60px' }}>STT</th>
                <th>Mã mẫu</th>
                <th>Tên mẫu</th>
                <th>Loại thực thể</th>
                <th style={{ textAlign: 'center' }}>In-App</th>
                <th style={{ textAlign: 'center' }}>Email</th>
                <th>Ngày tạo</th>
                <th style={{ width: '160px' }}>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td
                    colSpan={9}
                    style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}
                  >
                    Đang tải danh sách mẫu thông báo...
                  </td>
                </tr>
              ) : templates.length === 0 ? (
                <tr>
                  <td
                    colSpan={9}
                    className="empty-state"
                    style={{ textAlign: 'center', padding: '3rem' }}
                  >
                    Không tìm thấy mẫu thông báo nào.
                  </td>
                </tr>
              ) : (
                templates.map((tpl: NotificationTemplateResponse, index: number) => {
                  return (
                    <tr key={tpl.id}>
                      <td>{page * size + index + 1}</td>
                      <td>
                        <code>{tpl.code}</code>
                      </td>
                      <td>
                        <div>
                          <strong>{tpl.name}</strong>
                        </div>
                      </td>
                      <td>
                        <span className="badge badge-primary">{tpl.entityType}</span>
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <span
                          className={`badge ${tpl.supportsInApp ? 'badge-success' : 'badge-secondary'}`}
                        >
                          {tpl.supportsInApp ? 'Bật' : 'Tắt'}
                        </span>
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <span
                          className={`badge ${tpl.supportsEmail ? 'badge-success' : 'badge-secondary'}`}
                        >
                          {tpl.supportsEmail ? 'Bật' : 'Tắt'}
                        </span>
                      </td>
                      <td style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                        {tpl.createdAt ? new Date(tpl.createdAt).toLocaleString('vi-VN') : ''}
                      </td>
                      <td>
                        <div className="cell-actions" style={{ display: 'flex', gap: '0.5rem' }}>
                          <button
                            onClick={() => handleOpenEdit(tpl)}
                            className="btn btn-outline btn-sm d-flex align-items-center gap-1"
                            title="Sửa mẫu thông báo"
                          >
                            <Edit2 size={12} />
                            <span>Sửa</span>
                          </button>
                          <button
                            onClick={() => handleDelete(tpl.id, tpl.code)}
                            className="btn btn-danger btn-sm d-flex align-items-center gap-1"
                            title="Xóa mẫu thông báo"
                          >
                            <Trash2 size={12} />
                            <span>Xóa</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalElements > 0 && (
          <Pagination
            page={page}
            size={size}
            setPage={setPage}
            setSize={setSize}
            totalPages={totalPages}
            totalElements={totalElements}
          />
        )}
      </div>

      {/* Create / Edit Modal Dialog */}
      {isModalOpen && (
        <div className="modal-overlay show">
          <div
            className="modal-container"
            style={{ maxWidth: '680px', width: '90%' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <h2>{editingTemplate ? 'Chỉnh sửa mẫu thông báo' : 'Thêm mẫu thông báo mới'}</h2>
              <button className="close-modal" onClick={handleCloseModal}>
                &times;
              </button>
            </div>
            <form onSubmit={handleSubmit}>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
                  gap: '1rem',
                }}
              >
                <div className="form-group">
                  <label>
                    Mã mẫu thông báo <span className="text-danger">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    disabled={!!editingTemplate}
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    placeholder="Ví dụ: SCHEDULE_PUBLISHED, LEAVE_APPROVED..."
                    style={{ textTransform: 'uppercase' }}
                  />
                </div>

                <div className="form-group">
                  <label>
                    Tên mẫu thông báo <span className="text-danger">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Ví dụ: Lịch làm việc mới đã được công bố..."
                  />
                </div>
              </div>

              <div className="form-group">
                <label>Mô tả chi tiết</label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Mô tả mục đích sử dụng mẫu thông báo này..."
                  rows={2}
                  style={{ resize: 'vertical' }}
                />
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                  gap: '1rem',
                  alignItems: 'center',
                }}
              >
                <div className="form-group">
                  <label>
                    Loại thực thể <span className="text-danger">*</span>
                  </label>
                  <select
                    className="form-control"
                    value={entityType}
                    onChange={(e) => setEntityType(e.target.value as any)}
                  >
                    <option value="SCHEDULE">Lập lịch (SCHEDULE)</option>
                    <option value="SHIFT">Ca làm việc (SHIFT)</option>
                    <option value="LEAVE_REQUEST">Nghỉ phép (LEAVE_REQUEST)</option>
                    <option value="SHIFT_SWAP_REQUEST">Đổi/Nhường ca (SHIFT_SWAP_REQUEST)</option>
                  </select>
                </div>

                <div className="form-group d-flex gap-4 mb-0" style={{ padding: '1rem 0' }}>
                  <label
                    className="d-flex align-items-center gap-2"
                    style={{ cursor: 'pointer', margin: 0 }}
                  >
                    <input
                      type="checkbox"
                      checked={supportsInApp}
                      onChange={(e) => setSupportsInApp(e.target.checked)}
                      style={{ width: '16px', height: '16px' }}
                    />
                    <span>Hỗ trợ In-App</span>
                  </label>

                  <label
                    className="d-flex align-items-center gap-2"
                    style={{ cursor: 'pointer', margin: 0 }}
                  >
                    <input
                      type="checkbox"
                      checked={supportsEmail}
                      onChange={(e) => setSupportsEmail(e.target.checked)}
                      style={{ width: '16px', height: '16px' }}
                    />
                    <span>Hỗ trợ Email</span>
                  </label>
                </div>
              </div>

              <div
                className="glass-panel mb-3 mt-2"
                style={{ padding: '1rem', border: '1px dashed var(--border-color)' }}
              >
                <div
                  style={{
                    fontSize: '0.75rem',
                    color: 'var(--text-muted)',
                    display: 'flex',
                    gap: '6px',
                    alignItems: 'flex-start',
                    marginBottom: '8px',
                  }}
                >
                  <Info
                    size={14}
                    className="text-primary"
                    style={{ flexShrink: 0, marginTop: '1px' }}
                  />
                  <span>
                    Sử dụng định dạng cú pháp <strong>{'{{tenBien}}'}</strong> trong tiêu đề, nội
                    dung hoặc URL hành động để truyền tham số động từ hệ thống.
                  </span>
                </div>

                <div className="form-group">
                  <label>
                    Tiêu đề thông báo mẫu <span className="text-danger">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={titleTemplate}
                    onChange={(e) => setTitleTemplate(e.target.value)}
                    placeholder="Ví dụ: {{senderName}} đã tạo lịch làm việc tuần mới..."
                  />
                </div>

                <div className="form-group">
                  <label>
                    Nội dung thông báo mẫu <span className="text-danger">*</span>
                  </label>
                  <textarea
                    required
                    value={bodyTemplate}
                    onChange={(e) => setBodyTemplate(e.target.value)}
                    placeholder="Ví dụ: Lịch làm việc tuần mới từ {{startDate}} đến {{endDate}} đã được công bố..."
                    rows={3}
                    style={{ resize: 'vertical' }}
                  />
                </div>

                <div className="form-group mb-0">
                  <label>Đường dẫn URL hành động mẫu (Action URL)</label>
                  <input
                    type="text"
                    value={actionUrlTemplate}
                    onChange={(e) => setActionUrlTemplate(e.target.value)}
                    placeholder="Ví dụ: /staff/schedule?week={{weekNumber}}..."
                  />
                </div>
              </div>

              {/* Real-time extracted keywords list */}
              <div className="form-group mb-3">
                <label style={{ fontSize: '0.8rem', fontWeight: 600 }}>
                  Từ khóa động được tự động trích xuất:
                </label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', minHeight: '26px' }}>
                  {extractedKeywords.length > 0 ? (
                    extractedKeywords.map((kw) => (
                      <span
                        key={kw}
                        className="badge bg-primary"
                        style={{
                          fontSize: '0.75rem',
                          padding: '4px 8px',
                          display: 'inline-flex',
                          alignItems: 'center',
                        }}
                      >
                        {kw}
                      </span>
                    ))
                  ) : (
                    <span
                      className="text-muted"
                      style={{ fontSize: '0.75rem', fontStyle: 'italic' }}
                    >
                      Chưa có từ khóa động nào được phát hiện. Hãy điền các biến có dạng{' '}
                      {'{{variable}}'} ở trên.
                    </span>
                  )}
                </div>
              </div>

              <div className="modal-footer border-top pt-3">
                <button
                  type="submit"
                  disabled={createMutation.isPending || updateMutation.isPending}
                  className="btn btn-primary w-100"
                >
                  {createMutation.isPending || updateMutation.isPending
                    ? 'Đang lưu...'
                    : 'Lưu mẫu thông báo'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default NotificationTemplateManagementPage;
