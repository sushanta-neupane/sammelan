import type React from "react";

const PageLayout = async ({ children }: { children: React.ReactNode }) => {
  return <main>{children}</main>;
};

export default PageLayout;
