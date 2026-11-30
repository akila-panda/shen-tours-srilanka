import { initBookingForm } from '../lib/booking-form.js';

export function init(root) {
  root.querySelectorAll('[data-breq]').forEach(initBookingForm);
}
