import { CreditCard, ShieldCheck, CheckCircle2 } from 'lucide-react';
import { useState } from 'react';
import toast from 'react-hot-toast';
import { patientApi } from '../../api/clinicApi';
import { formatINR, getErrorMessage } from '../../utils/formatters';
import Modal from './Modal';

/**
 * Handles both live Razorpay Test Checkout (when real keyId is configured)
 * and ClinicQ Demo Payment Modal (when local dev runs without Razorpay account keys).
 */
export default function PaymentCheckoutModal({
  open,
  onClose,
  orderData,
  appointmentSummary,
  user,
  onPaymentSuccess,
}) {
  const [submitting, setSubmitting] = useState(false);

  if (!orderData) return null;

  const handleRazorpayLive = () => {
    if (!window.Razorpay) {
      toast.error('Razorpay Checkout SDK is still loading. Please retry in a moment.');
      return;
    }
    const options = {
      key: orderData.keyId,
      amount: orderData.amountPaise,
      currency: orderData.currency || 'INR',
      name: 'ClinicQ Health Center',
      description: `Consultation with Dr. ${appointmentSummary?.doctorName || 'Specialist'}`,
      order_id: orderData.orderId,
      prefill: {
        name: user?.name || '',
        email: user?.email || '',
        contact: user?.phone || '',
      },
      theme: { color: '#0f766e' },
      handler: async (response) => {
        setSubmitting(true);
        try {
          const verifyRes = await patientApi.verifyPayment({
            appointmentId: orderData.appointmentId,
            razorpay_order_id: response.razorpay_order_id,
            razorpay_payment_id: response.razorpay_payment_id,
            razorpay_signature: response.razorpay_signature,
          });
          toast.success('Payment verified and appointment confirmed!');
          onPaymentSuccess?.(verifyRes.data.data);
          onClose();
        } catch (err) {
          toast.error(getErrorMessage(err, 'Payment verification failed'));
        } finally {
          setSubmitting(false);
        }
      },
    };
    const rzp = new window.Razorpay(options);
    rzp.open();
  };

  const handleDemoConfirm = async () => {
    setSubmitting(true);
    try {
      const verifyRes = await patientApi.verifyPayment({
        appointmentId: orderData.appointmentId,
        razorpay_order_id: orderData.orderId,
        razorpay_payment_id: `pay_demo_${Date.now()}`,
        demoMode: true,
      });
      toast.success('Test payment verified and appointment confirmed!');
      onPaymentSuccess?.(verifyRes.data.data);
      onClose();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Payment verification failed'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Complete Consultation Payment">
      <div className="space-y-4">
        <div className="rounded-xl bg-brand-50 p-4 border border-brand-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-brand-700">
                Consultation Fee
              </p>
              <p className="mt-0.5 text-2xl font-extrabold text-slate-900">
                {formatINR(orderData.amount)}
              </p>
            </div>
            <div className="rounded-xl bg-white p-2.5 text-brand-700 shadow-sm">
              <CreditCard className="h-6 w-6" />
            </div>
          </div>
          {appointmentSummary && (
            <p className="mt-2 text-xs text-slate-600">
              Dr. {appointmentSummary.doctorName} • {appointmentSummary.date} at{' '}
              {appointmentSummary.slotStart}
            </p>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 p-3.5 text-xs text-slate-600 space-y-1">
          <p>
            <span className="font-semibold text-slate-800">Order ID:</span>{' '}
            <code className="rounded bg-slate-100 px-1.5 py-0.5">{orderData.orderId}</code>
          </p>
          <p className="flex items-center gap-1.5 text-emerald-700 font-medium pt-1">
            <ShieldCheck className="h-4 w-4" />
            {orderData.isDemo
              ? 'Demo Razorpay Test Mode active (no live Razorpay keys required locally)'
              : 'Secured by Razorpay Test Mode Checkout + Server HMAC-SHA256 verification'}
          </p>
        </div>

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end pt-2">
          <button type="button" onClick={onClose} className="btn-secondary" disabled={submitting}>
            Pay Later (10 min hold)
          </button>
          {orderData.isDemo ? (
            <button
              type="button"
              onClick={handleDemoConfirm}
              disabled={submitting}
              className="btn-primary"
            >
              <CheckCircle2 className="h-4 w-4" />
              {submitting ? 'Verifying...' : `Simulate Test Payment (${formatINR(orderData.amount)})`}
            </button>
          ) : (
            <button
              type="button"
              onClick={handleRazorpayLive}
              disabled={submitting}
              className="btn-primary"
            >
              <CreditCard className="h-4 w-4" />
              {submitting ? 'Verifying...' : `Pay ${formatINR(orderData.amount)} with Razorpay`}
            </button>
          )}
        </div>
      </div>
    </Modal>
  );
}
