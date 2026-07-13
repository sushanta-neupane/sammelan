import { Suspense } from "react";
import VerifyOtpForm from "./_components/VerifyOtpForm";

const VerifyOtpPage = () => {
  return (
    <Suspense fallback={null}>
      <VerifyOtpForm />
    </Suspense>
  );
};

export default VerifyOtpPage;
