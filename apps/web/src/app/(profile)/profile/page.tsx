import { getUserProfile } from "@/action/profile.action";
import ProfileEditForm from "@/components/dashboard/ProfileEditForm";

const ProfilePage = async () => {
  const profileResponse = await getUserProfile();
  const profile = profileResponse.success ? profileResponse.data : null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-display font-bold text-foreground">
          Profile
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Update your public profile and contact details.
        </p>
      </div>

      {profile ? (
        <ProfileEditForm profile={profile} />
      ) : (
        <p className="text-muted-foreground">
          Failed to load profile information.
        </p>
      )}
    </div>
  );
};

export default ProfilePage;
