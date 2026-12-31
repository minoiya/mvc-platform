import './auth.css';
import { initSignInForm } from '@/shared/auth-form';

document.addEventListener('DOMContentLoaded', () => {
  initSignInForm({
    formId: 'webSignInForm',
    redirectTo: '/',
  });
});
