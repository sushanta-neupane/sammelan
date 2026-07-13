import { redirect } from "next/navigation";
import { oauthList } from "@/action/auth.action";
import { getCookies } from "@/lib/api";
import RegisterForm from "./_components/RegisterForm";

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
      <RegisterForm oauthLinks={oauthLinks} />
    </div>
  );
};

export default Login;
