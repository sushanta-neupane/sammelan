import { getUserProfile } from "@/action/profile.action";
import SecurityForm from "@/components/dashboard/AccountSettingsForm";

const SecurityPage = async () => {
  const profileResponse = await getUserProfile();
  const hasPassword = profileResponse.success
    ? Boolean(profileResponse.data?.user.hasPassword)
    : true;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-display font-bold text-foreground">
          Security
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Manage your password and sign-in details.
        </p>
      </div>

      <SecurityForm hasPassword={hasPassword} />
    </div>
  );
};

export default SecurityPage;
