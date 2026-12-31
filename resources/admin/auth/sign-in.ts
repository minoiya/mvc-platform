import { adminUrl } from '@/shared/admin-url';
import { initSignInForm } from '@/shared/auth-form';

document.addEventListener('DOMContentLoaded', () => {
  initSignInForm({
    formId: 'adminSignInForm',
    redirectTo: adminUrl('/users'),
  });
});
