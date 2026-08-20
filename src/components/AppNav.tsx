import { Link } from "@tanstack/react-router";

const cls =
  "rounded-md px-3 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted";

export function AppNav() {
  return (
    <nav className="flex flex-wrap gap-1 rounded-lg border border-border/70 bg-card p-1">
      <Link to="/" className={cls} activeProps={{ className: "bg-primary text-primary-foreground" }} activeOptions={{ exact: true }}>
        รายงานระยะทาง / ค่าน้ำมัน
      </Link>
      <Link to="/usage" className={cls} activeProps={{ className: "bg-primary text-primary-foreground" }}>
        การใช้รถสาขา &amp; ค่าใช้จ่าย
      </Link>
    </nav>
  );
}