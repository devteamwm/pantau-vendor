import { SidebarContent } from './SidebarContent';

type AppSidebarProps = React.ComponentProps<typeof SidebarContent>;

export function AppSidebar(props: AppSidebarProps) {
  return (
    <aside className="sticky top-0 hidden h-screen w-64 shrink-0 border-r bg-card lg:block">
      <SidebarContent {...props} />
    </aside>
  );
}