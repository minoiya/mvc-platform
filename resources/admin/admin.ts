import './admin.css';
import 'bootstrap/dist/js/bootstrap.bundle.min.js';
import 'admin-lte/dist/js/adminlte.min.js';
import { adminUrl } from '@/shared/admin-url';
import { initSignOutButton } from '@/shared/auth-form';
import { initThemeToggle } from '@/shared/theme';

document.addEventListener('DOMContentLoaded', () => {
  initThemeToggle();

  initSignOutButton({
    selector: '[data-auth-sign-out]',
    redirectTo: adminUrl('/auth/sign-in'),
  });
});
