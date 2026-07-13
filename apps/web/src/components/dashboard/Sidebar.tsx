import SidebarContent from "@/components/dashboard/SidebarContent";

const Sidebar = ({ role }: { role?: string }) => {
  return (
    <aside className="fixed left-0 top-[72px] z-40 hidden h-[calc(100vh-72px)] w-[88px] overflow-visible lg:block">
      <div className="group/sidebar h-full w-[88px] overflow-hidden border-r border-slate-200/80 bg-white shadow-[0_18px_40px_-28px_rgba(15,23,42,0.35)] transition-[width] duration-200 ease-out hover:w-64 focus-within:w-64">
        <SidebarContent collapsible role={role} />
      </div>
    </aside>
  );
};

export default Sidebar;
