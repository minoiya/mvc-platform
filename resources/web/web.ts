import './web.css';
import 'bootstrap/dist/js/bootstrap.bundle.min.js';
import { initSignOutButton } from '@/shared/auth-form';
import { initThemeToggle } from '@/shared/theme';

document.addEventListener('DOMContentLoaded', () => {
  initThemeToggle();

  initSignOutButton({
    selector: '[data-auth-sign-out]',
    redirectTo: '/',
  });
});
