export type CampaignForm = {
  id: number;
  campaign_type: string;
  banner: {
    id: number;
    file: string;
    file_name: string;
    file_size: string;
  };
  name: string;
  start_date: string;
  end_date: string;
  agreement: string;
  enrollment_status: string;
};
