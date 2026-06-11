import { useEffect, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/apis';
import toast from 'react-hot-toast';
import { Plus, Edit2, Trash2, Search, SaveIcon } from 'lucide-react';
import { showConfirm } from '@/components/common/ConfirmModal';
import Pagination from '@/components/common/Pagination';
import type {
  ApiConnectionCreateForm,
  ApiConnectionDetails,
  ApiConnectionResponse,
} from '@/types/auth.types';

export const ApiConnectionPage = () => {
  const queryClient = useQueryClient();

  // Filters & Pagination
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);

  // Local input states
  const [inputService, setInputService] = useState('');
  const [inputController, setInputController] = useState('');
  const [inputEndpoint, setInputEndpoint] = useState('');
  const [inputMethod, setInputMethod] = useState('');
  const [inputAccessLevel, setInputAccessLevel] = useState('');

  // Actual search query states
  const [filterService, setFilterService] = useState('');
  const [filterController, setFilterController] = useState('');
  const [filterEndpoint, setFilterEndpoint] = useState('');
  const [filterMethod, setFilterMethod] = useState('');
  const [filterAccessLevel, setFilterAccessLevel] = useState('');

  const handleSearch = () => {
    setFilterService(inputService);
    setFilterController(inputController);
    setFilterEndpoint(inputEndpoint);
    setFilterMethod(inputMethod);
    setFilterAccessLevel(inputAccessLevel);
    setPage(0);
  };

  // Modals state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingApi, setEditingApi] = useState<ApiConnectionResponse | null>(null);
  const [editingApiDetails, setEditingApiDetails] = useState<ApiConnectionDetails | null>(null);

  // Form states
  const [endpoint, setEndpoint] = useState('');
  const [method, setMethod] = useState('GET');
  const [service, setService] = useState('COMMON_SERVICE');
  const [controller, setController] = useState('');
  const [accessLevel, setAccessLevel] = useState('P1');
  const [description, setDescription] = useState('');

  // Fetch API connections list
  const { data: apisRes, isLoading } = useQuery({
    queryKey: [
      'apisList',
      page,
      size,
      filterService,
      filterController,
      filterEndpoint,
      filterMethod,
      filterAccessLevel,
    ],
    queryFn: () =>
      api.auth.getAllApiConnectionsWithFilter(
        {
          service: filterService || undefined,
          controller: filterController || undefined,
          endpoint: filterEndpoint || undefined,
          method: filterMethod || undefined,
          accessLevel: filterAccessLevel || undefined,
        },
        { page, size, sort: ['service,ASC', 'controller,ASC'] }
      ),
  });
  const apiResData = apisRes?.data?.data;
  const apis = apiResData?.content || [];
  const pageData = apiResData
    ? { totalPages: apiResData.totalPages, totalElements: apiResData.totalElements }
    : { totalPages: 1, totalElements: 0 };

  // Mutations
  const createMutation = useMutation({
    mutationFn: (data: ApiConnectionCreateForm) => api.auth.createApiConnection(data),
    onSuccess: () => {
      toast.success('Thêm API mới thành công!');
      queryClient.invalidateQueries({ queryKey: ['apisList'] });
      handleCloseModal();
    },
    onError: (err: any) => {
      const errorMsg = err.response?.data?.error?.message || err.message || 'Không thể tạo API';
      toast.error(`Thao tác thất bại: ${errorMsg}`);
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: any }) =>
      api.auth.updateApiConnection(id, payload),
    onSuccess: () => {
      toast.success('Cập nhật API thành công!');
      queryClient.invalidateQueries({ queryKey: ['apisList'] });
      handleCloseModal();
    },
    onError: (err: any) => {
      const errorMsg = err.response?.data?.error?.message || err.message || 'Không thể cập nhật';
      toast.error(`Thao tác thất bại: ${errorMsg}`);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (connectionId: string) => api.auth.deleteApiConnection(connectionId),
    onSuccess: () => {
      toast.success('Xóa API thành công!');
      queryClient.invalidateQueries({ queryKey: ['apisList'] });
    },
    onError: (err: any) => {
      const errorMsg = err.response?.data?.error?.message || err.message || 'Không thể xóa';
      toast.error(`Thao tác thất bại: ${errorMsg}`);
    },
  });

  // Handlers
  const handleOpenCreate = () => {
    setEditingApi(null);
    setEndpoint('');
    setMethod('GET');
    setService('COMMON_SERVICE');
    setController('');
    setAccessLevel('P1');
    setDescription('');
    setIsModalOpen(true);
  };

  const handleOpenEdit = (api: ApiConnectionResponse) => {
    setEditingApi(api);
  };

  const handleCloseModal = () => {
    setEditingApi(null);
    setIsModalOpen(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!endpoint) {
      toast.error('Vui lòng nhập đường dẫn API Endpoint');
      return;
    }

    const payload = {
      endpoint,
      method,
      service,
      controller,
      accessLevel,
      description,
    };

    if (editingApi && editingApi.id) {
      updateMutation.mutate({ id: editingApi.id, payload });
    } else {
      createMutation.mutate(payload);
    }
  };

  const handleDelete = async (id: string, path: string, meth: string) => {
    const confirm = await showConfirm(`Bạn có chắc chắn muốn xóa API "${meth} ${path}"?`, {
      title: 'Xóa API Endpoint',
      confirmText: 'Xác nhận xóa',
      cancelText: 'Quay lại',
      type: 'danger',
    });
    if (confirm) {
      deleteMutation.mutate(id);
    }
  };

  useEffect(() => {
    function handleSetFormData() {
      setEndpoint(editingApiDetails?.endpoint || '');
      setMethod(editingApiDetails?.method || 'GET');
      setService(editingApiDetails?.service || 'COMMON_SERVICE');
      setController(editingApiDetails?.controller || '');
      setAccessLevel(editingApiDetails?.accessLevel || 'P1');
      setDescription(editingApiDetails?.description || '');
      setIsModalOpen(!!editingApiDetails);
    }
    handleSetFormData();
  }, [editingApiDetails]);

  // Fetch Api Connection details
  useEffect(() => {
    function fetchApiDetails() {
      if (editingApi && editingApi.id) {
        api.auth
          .getApiConnectionById(editingApi.id)
          .then((res) => setEditingApiDetails(res.data.data || null))
          .catch((err) =>
            toast.error(
              err.error?.message ||
                err.response?.data?.error?.message ||
                'Không thể tải thông tin chi tiết API'
            )
          );
      } else {
        setEditingApiDetails(null);
      }
    }
    fetchApiDetails();
  }, [editingApi]);

  return (
    <div className="tab-pane active">
      {/* Top action bar */}
      <div
        className="glass-panel mb-3 d-flex justify-content-between align-items-center"
        style={{ padding: '1rem 1.5rem' }}
      >
        <h3 style={{ fontSize: '1.1rem', fontWeight: 700, margin: 0 }}>Quản lý API Endpoint</h3>
        <button
          onClick={handleOpenCreate}
          className="btn btn-primary btn-sm d-flex align-items-center gap-2"
        >
          <Plus size={16} /> <span>Tạo API</span>
        </button>
      </div>

      {/* Filter panel */}
      <div className="glass-panel search-panel mb-3" style={{ padding: '1.25rem' }}>
        <div
          className="search-grid"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: '1rem',
          }}
        >
          <div className="form-group mb-0">
            <label htmlFor="filterApiService">Dịch vụ</label>
            <input
              id="filterApiService"
              type="text"
              className="form-control"
              placeholder="Tìm theo dịch vụ..."
              value={inputService}
              onChange={(e) => setInputService(e.target.value)}
            />
          </div>
          <div className="form-group mb-0">
            <label htmlFor="filterApiController">Bộ điều khiển</label>
            <input
              id="filterApiController"
              type="text"
              className="form-control"
              placeholder="Tìm theo bộ điều khiển..."
              value={inputController}
              onChange={(e) => setInputController(e.target.value)}
            />
          </div>
          <div className="form-group mb-0">
            <label htmlFor="filterEndpoint">Đường dẫn API</label>
            <input
              id="filterEndpoint"
              type="text"
              className="form-control"
              placeholder="Tìm theo đường dẫn API..."
              value={inputEndpoint}
              onChange={(e) => setInputEndpoint(e.target.value)}
            />
          </div>
          <div className="form-group mb-0">
            <label htmlFor="filterMethod">Phương thức</label>
            <select
              id="filterMethod"
              className="form-control"
              value={inputMethod}
              onChange={(e) => setInputMethod(e.target.value)}
            >
              <option value="">Tất cả phương thức</option>
              <option value="GET">GET</option>
              <option value="POST">POST</option>
              <option value="PUT">PUT</option>
              <option value="DELETE">DELETE</option>
              <option value="PATCH">PATCH</option>
            </select>
          </div>
          <div className="form-group mb-0">
            <label htmlFor="filterApiAccess">Cấp độ truy cập</label>
            <select
              id="filterApiAccess"
              className="form-control"
              value={inputAccessLevel}
              onChange={(e) => setInputAccessLevel(e.target.value)}
            >
              <option value="">Tất cả cấp độ</option>
              <option value="P0">Công khai (PUBLIC)</option>
              <option value="P1">Đăng nhập không yêu cầu vai trò (AUTH WITHOUT ROLE)</option>
              <option value="P2">Đăng nhập yêu cầu vai trò (AUTH WITH ROLE)</option>
            </select>
          </div>
          <div className="form-group mb-0 flex-end">
            <button type="button" className="btn btn-primary" onClick={handleSearch}>
              <Search size={18} /> Tìm kiếm
            </button>
          </div>
        </div>
      </div>

      {/* API connection table */}
      <div className="glass-panel">
        <div className="table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th>STT</th>
                <th>Service</th>
                <th>Controller</th>
                <th>Phương thức</th>
                <th>Endpoint Pattern</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td
                    colSpan={7}
                    style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}
                  >
                    Đang tải danh sách API...
                  </td>
                </tr>
              ) : apis.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="empty-state"
                    style={{ textAlign: 'center', padding: '2rem' }}
                  >
                    Không tìm thấy API nào phù hợp.
                  </td>
                </tr>
              ) : (
                apis.map((api, index: number) => {
                  const methodColors: any = {
                    GET: 'badge-success',
                    POST: 'badge-primary',
                    PUT: 'badge-warning',
                    DELETE: 'badge-danger',
                    PATCH: 'badge-secondary',
                  };
                  return (
                    <tr key={api.id}>
                      <td>{page * size + index + 1}</td>
                      <td>{api.service || '-'}</td>
                      <td>
                        <small className="text-muted">{api.controller || '-'}</small>
                      </td>
                      <td>
                        <span
                          className={`badge ${methodColors[api.method || ''] || 'badge-outline'}`}
                          style={{ minWidth: '60px', textAlign: 'center' }}
                        >
                          {api.method || 'ALL'}
                        </span>
                      </td>
                      <td>
                        <code>{api.endpoint}</code>
                      </td>
                      <td>
                        <div className="cell-actions" style={{ display: 'flex', gap: '0.5rem' }}>
                          <button
                            onClick={() => handleOpenEdit(api)}
                            className="btn btn-outline btn-sm"
                            title="Sửa thông tin API"
                          >
                            <Edit2 size={12} /> Sửa
                          </button>
                          <button
                            onClick={() => {
                              const { id, endpoint, method } = api;
                              if (!id || !endpoint || !method) return;
                              handleDelete(id, endpoint, method);
                            }}
                            className="btn btn-danger btn-sm"
                            title="Xóa API"
                          >
                            <Trash2 size={12} /> Xóa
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
        {pageData.totalElements > 0 && (
          <Pagination
            page={page}
            size={size}
            setPage={setPage}
            setSize={setSize}
            totalPages={pageData.totalPages}
            totalElements={pageData.totalElements}
          />
        )}
      </div>

      {/* Create / Edit Modal */}
      {isModalOpen && (
        <div className="modal-overlay show">
          <div className="modal-container" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{editingApi ? 'Chỉnh sửa API' : 'Tạo API mới'}</h2>
              <button className="close-modal" onClick={handleCloseModal}>
                &times;
              </button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label>HTTP Method</label>
                <select
                  className="form-control"
                  value={method}
                  onChange={(e) => setMethod(e.target.value)}
                >
                  <option value="GET">GET</option>
                  <option value="POST">POST</option>
                  <option value="PUT">PUT</option>
                  <option value="DELETE">DELETE</option>
                  <option value="PATCH">PATCH</option>
                </select>
              </div>

              <div className="form-group">
                <label>API Endpoint Pattern</label>
                <input
                  type="text"
                  required
                  value={endpoint}
                  onChange={(e) => setEndpoint(e.target.value)}
                  placeholder="E.g., /api/v1/schedules/**..."
                />
              </div>

              <div className="form-group">
                <label>Service Name (Microservice)</label>
                <select
                  className="form-control"
                  value={service}
                  onChange={(e) => setService(e.target.value)}
                >
                  <option value="AUTH_SERVICE">Auth Service (Identity)</option>
                  <option value="COMMON_SERVICE">Common Service (Masterdata)</option>
                  <option value="SCHEDULING_SERVICE">Scheduling Service (Solver)</option>
                  <option value="NOTIFY_SERVICE">Notification Service (WebSocket)</option>
                </select>
              </div>

              <div className="form-group">
                <label>Controller Class Name (Optional)</label>
                <input
                  type="text"
                  value={controller}
                  onChange={(e) => setController(e.target.value)}
                  placeholder="E.g., ScheduleJobController..."
                />
              </div>

              <div className="form-group">
                <label>Quyền truy cập (Access Level)</label>
                <select
                  className="form-control"
                  value={accessLevel}
                  onChange={(e) => setAccessLevel(e.target.value)}
                >
                  <option value="P0">P0 - Public (Không cần đăng nhập)</option>
                  <option value="P1">P1 - Authenticated (Cần đăng nhập)</option>
                  <option value="P2">P2 - Role-based (Phân quyền nhóm)</option>
                </select>
              </div>

              <div className="form-group">
                <label>Mô tả quyền hạn</label>
                <textarea
                  className="form-control"
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Cho phép lập lịch, xem ca trực chi nhánh..."
                />
              </div>

              <div className="modal-footer mt-4 pt-3 border-top">
                <button
                  type="submit"
                  disabled={createMutation.isPending || updateMutation.isPending}
                  className="btn btn-primary"
                >
                  <SaveIcon size={18} /> Lưu
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default ApiConnectionPage;
