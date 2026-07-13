import { redirect } from "next/navigation";
import { Suspense } from "react";
import { oauthList } from "@/action/auth.action";
import { getCookies } from "@/lib/api";
import LoginForm from "./_components/LoginForm";

const Login = async () => {
  const token = await getCookies();
  if (token) {
    redirect("/dashboard");
  }

  const { data: oauthLinks } = await oauthList();
  if (!oauthLinks) {
    return <div>Failed to load OAuth links</div>;
  }
  return (
    <div>
      <Suspense fallback={null}>
        <LoginForm oauthLinks={oauthLinks} />
      </Suspense>
    </div>
  );
};

export default Login;
