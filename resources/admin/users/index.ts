import 'datatables.net-bs5/css/dataTables.bootstrap5.min.css';
import axios from 'axios';
import { Modal } from 'bootstrap';
import DataTable from 'datatables.net-bs5';
import { apiClient } from '@/shared/api';

interface UserRow {
  id: string;
  username: string;
  fullName: string;
  isAdmin: boolean;
}

interface DataTableRequest {
  draw?: number;
  start?: number;
  length?: number;
  search?: { value?: string };
  order?: Array<{ column?: number; dir?: string }>;
}

interface ApiErrorResponse {
  success: false;
  error?: {
    code?: string;
    message?: string;
    details?: Array<{ field: string; message: string }>;
  };
}

function escapeHtml(value: string): string {
  const div = document.createElement('div');
  div.textContent = value;
  return div.innerHTML;
}

function extractErrorMessage(error: unknown, fallback: string): string {
  if (axios.isAxiosError<ApiErrorResponse>(error)) {
    const apiError = error.response?.data?.error;
    if (apiError?.details && apiError.details.length > 0) {
      return apiError.details.map((d) => `${d.field}: ${d.message}`).join(' | ');
    }
    return apiError?.message ?? fallback;
  }
  return fallback;
}

document.addEventListener('DOMContentLoaded', () => {
  const tableEl = document.getElementById('usersTable') as HTMLTableElement | null;
  if (!tableEl) return;

  // Alert helpers
  const alertEl = document.getElementById('usersAlert');
  const alertMessageEl = alertEl?.querySelector<HTMLElement>('[data-alert-message]');

  function showAlert(message: string, type: 'success' | 'danger' | 'warning' = 'success'): void {
    if (!alertEl || !alertMessageEl) return;
    alertEl.className = `alert alert-${type} alert-dismissible fade show`;
    alertMessageEl.textContent = message;
  }

  // User modal elements
  const userModalEl = document.getElementById('userModal');
  const userModal = userModalEl ? new Modal(userModalEl) : null;
  const userModalLabel = document.getElementById('userModalLabel');
  const userForm = document.getElementById('userForm') as HTMLFormElement | null;
  const formErrorEl = userForm?.querySelector<HTMLElement>('[data-form-error]');
  const userIdInput = document.getElementById('userIdInput') as HTMLInputElement | null;
  const usernameInput = document.getElementById('usernameInput') as HTMLInputElement | null;
  const fullNameInput = document.getElementById('fullNameInput') as HTMLInputElement | null;
  const passwordGroup = document.getElementById('passwordGroup');
  const passwordInput = document.getElementById('passwordInput') as HTMLInputElement | null;
  const btnSaveUser = document.getElementById('btnSaveUser') as HTMLButtonElement | null;
  const btnAddUser = document.getElementById('btnAddUser');

  // Delete modal elements
  const deleteModalEl = document.getElementById('deleteUserModal');
  const deleteModal = deleteModalEl ? new Modal(deleteModalEl) : null;
  const deleteUsernameLabel = document.getElementById('deleteUsernameLabel');
  const btnConfirmDelete = document.getElementById('btnConfirmDelete') as HTMLButtonElement | null;

  let pendingDeleteUser: UserRow | null = null;
  const rowCache = new Map<string, UserRow>();

  function setFormError(message: string | null): void {
    if (!formErrorEl) return;
    if (!message) {
      formErrorEl.textContent = '';
      formErrorEl.classList.add('d-none');
      return;
    }
    formErrorEl.textContent = message;
    formErrorEl.classList.remove('d-none');
  }

  const dataTable = new DataTable<UserRow>(tableEl, {
    processing: true,
    serverSide: true,
    ajax: async (data, callback) => {
      const requestData = data as DataTableRequest;
      const params: Record<string, string | number> = {
        draw: requestData.draw ?? 1,
        start: requestData.start ?? 0,
        length: requestData.length ?? 10,
      };

      if (requestData.search?.value) {
        params['search[value]'] = requestData.search.value;
      }

      const firstOrder = requestData.order?.[0];
      if (firstOrder) {
        params['order[0][column]'] = firstOrder.column ?? 0;
        params['order[0][dir]'] = firstOrder.dir === 'desc' ? 'desc' : 'asc';
      }

      try {
        const response = await apiClient.get<{ data?: UserRow[] }>('/users', { params });
        rowCache.clear();
        for (const row of response.data.data ?? []) {
          rowCache.set(row.id, row);
        }
        callback(response.data);
      } catch {
        callback({
          draw: Number(requestData.draw ?? 1),
          recordsTotal: 0,
          recordsFiltered: 0,
          data: [],
        });
      }
    },
    order: [[0, 'asc']],
    pageLength: 10,
    columns: [
      {
        data: 'username',
        render: (data: string) => `<code>${escapeHtml(data)}</code>`,
      },
      {
        data: 'fullName',
        render: (data: string) => escapeHtml(data),
      },
      {
        data: 'isAdmin',
        render: (isAdmin: boolean) =>
          isAdmin
            ? '<span class="badge text-bg-danger">Admin</span>'
            : '<span class="badge text-bg-secondary">User</span>',
      },
      {
        data: 'id',
        orderable: false,
        searchable: false,
        className: 'text-end',
        render: (id: string, _type: string, row: UserRow) => {
          const safeId = escapeHtml(id);
          const roleTitle = row.isAdmin ? 'Demote to User' : 'Promote to Admin';
          const roleIcon = row.isAdmin ? 'bi-shield-minus' : 'bi-shield-plus';
          const roleBtnClass = row.isAdmin ? 'btn-outline-warning' : 'btn-outline-success';

          return `
            <div class="btn-group btn-group-sm" role="group">
              <button type="button" class="btn ${roleBtnClass}" data-user-toggle-role="${safeId}" title="${roleTitle}">
                <i class="bi ${roleIcon}"></i>
              </button>
              <button type="button" class="btn btn-outline-primary" data-user-edit="${safeId}" title="Edit">
                <i class="bi bi-pencil"></i>
              </button>
              <button type="button" class="btn btn-outline-danger" data-user-delete="${safeId}" title="Delete">
                <i class="bi bi-trash"></i>
              </button>
            </div>
          `;
        },
      },
    ],
  });

  // Open modal in Create mode
  btnAddUser?.addEventListener('click', () => {
    setFormError(null);
    userForm?.reset();
    if (userIdInput) userIdInput.value = '';
    if (userModalLabel) userModalLabel.textContent = 'Add User';
    if (usernameInput) {
      usernameInput.readOnly = false;
      usernameInput.disabled = false;
    }
    if (passwordGroup) passwordGroup.classList.remove('d-none');
    if (passwordInput) passwordInput.required = true;
    userModal?.show();
  });

  // Submit Create / Edit form
  userForm?.addEventListener('submit', async (event) => {
    event.preventDefault();
    setFormError(null);

    const userId = userIdInput?.value.trim() ?? '';
    const username = usernameInput?.value.trim() ?? '';
    const fullName = fullNameInput?.value.trim() ?? '';
    const password = passwordInput?.value ?? '';

    if (!fullName || (!userId && (!username || !password))) {
      setFormError('Please fill in all required fields.');
      return;
    }

    const originalLabel = btnSaveUser?.textContent ?? 'Save';
    if (btnSaveUser) {
      btnSaveUser.disabled = true;
      btnSaveUser.textContent = 'Saving...';
    }

    try {
      if (userId) {
        await apiClient.patch(`/users/profile/${encodeURIComponent(userId)}`, { fullName });
        showAlert('User updated successfully.', 'success');
      } else {
        await apiClient.post('/users', { username, fullName, password });
        showAlert('User created successfully.', 'success');
      }

      userModal?.hide();
      dataTable.ajax.reload(undefined, false);
    } catch (error) {
      setFormError(extractErrorMessage(error, 'Failed to save user.'));
    } finally {
      if (btnSaveUser) {
        btnSaveUser.disabled = false;
        btnSaveUser.textContent = originalLabel;
      }
    }
  });

  // Delegated table action handlers (Edit, Toggle Role, Delete)
  tableEl.addEventListener('click', async (event) => {
    const target = event.target as HTMLElement;
    const editBtn = target.closest<HTMLButtonElement>('[data-user-edit]');
    const roleBtn = target.closest<HTMLButtonElement>('[data-user-toggle-role]');
    const deleteBtn = target.closest<HTMLButtonElement>('[data-user-delete]');

    if (editBtn) {
      const id = editBtn.dataset.userEdit;
      const user = id ? rowCache.get(id) : undefined;
      if (!user) return;

      setFormError(null);
      if (userIdInput) userIdInput.value = user.id;
      if (usernameInput) {
        usernameInput.value = user.username;
        usernameInput.readOnly = true;
      }
      if (fullNameInput) fullNameInput.value = user.fullName;
      if (passwordGroup) passwordGroup.classList.add('d-none');
      if (passwordInput) {
        passwordInput.value = '';
        passwordInput.required = false;
      }
      if (userModalLabel) userModalLabel.textContent = 'Edit User';
      userModal?.show();
      return;
    }

    if (roleBtn) {
      const id = roleBtn.dataset.userToggleRole;
      const user = id ? rowCache.get(id) : undefined;
      if (!user) return;

      roleBtn.disabled = true;
      try {
        await apiClient.patch(`/users/${encodeURIComponent(user.id)}/role`, {
          isAdmin: !user.isAdmin,
        });
        showAlert(`Role updated for "${user.username}".`, 'success');
        dataTable.ajax.reload(undefined, false);
      } catch (error) {
        showAlert(extractErrorMessage(error, 'Failed to update user role.'), 'danger');
      } finally {
        roleBtn.disabled = false;
      }
      return;
    }

    if (deleteBtn) {
      const id = deleteBtn.dataset.userDelete;
      const user = id ? rowCache.get(id) : undefined;
      if (!user) return;

      pendingDeleteUser = user;
      if (deleteUsernameLabel) deleteUsernameLabel.textContent = user.username;
      deleteModal?.show();
    }
  });

  // Confirm Delete action
  btnConfirmDelete?.addEventListener('click', async () => {
    if (!pendingDeleteUser) return;

    btnConfirmDelete.disabled = true;
    try {
      await apiClient.delete(`/users/profile/${encodeURIComponent(pendingDeleteUser.id)}`);
      deleteModal?.hide();
      showAlert(`User "${pendingDeleteUser.username}" deleted successfully.`, 'success');
      pendingDeleteUser = null;
      dataTable.ajax.reload(undefined, false);
    } catch (error) {
      deleteModal?.hide();
      showAlert(extractErrorMessage(error, 'Failed to delete user.'), 'danger');
    } finally {
      btnConfirmDelete.disabled = false;
    }
  });
});
