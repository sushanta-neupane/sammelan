import { Suspense } from "react";
import ResetPasswordForm from "./_components/ResetPasswordForm";

const ResetPasswordPage = () => {
  return (
    <Suspense fallback={null}>
      <ResetPasswordForm />
    </Suspense>
  );
};

export default ResetPasswordPage;
