import { Navigate } from 'react-router-dom';

// Password reset now uses an emailed OTP (see ForgotPassword.jsx), so the old
// link-based page just forwards there.
export default function ResetPassword() {
  return <Navigate to="/forgot-password" replace />;
}
