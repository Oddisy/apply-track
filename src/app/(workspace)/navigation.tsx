"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { BriefcaseBusiness, Building2, ChevronsUpDown, ClipboardList, LayoutGrid, Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuTrigger, DropdownMenuLabel, DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { LogoutButton } from "@/features/auth/logout-button";
import { cn } from "@/lib/utils";

const links = [
  { title: "Overview", icon: LayoutGrid, href: "/dashboard" },
  { title: "Applications", icon: ClipboardList, href: null },
  { title: "Companies", icon: Building2, href: "/companies" },
];

function Brand() {
  return (
    <span className="flex items-center gap-2.5 text-xl font-semibold tracking-tight">
      <span className="rounded-lg bg-primary p-2 text-primary-foreground">
        <BriefcaseBusiness className="size-5" aria-hidden />
      </span>
      ApplyTrack
    </span>
  );
}

export function Navigation({ name, email }: { name: string; email?: string }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const initials = name.split(/\s+/).slice(0, 2).map(part => part[0]).join("").toUpperCase();

  const navigation = (
    <nav aria-label="Workspace" className="space-y-1 px-4">
      <p className="mb-3 px-3 text-xs font-medium tracking-wider text-muted-foreground uppercase">Workspace</p>
      {links.map(({ title, icon: Icon, href }) => {
        const active = href === path;
        const style = "flex h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium";
        return href ? (
          <Link key={title} href={href} onClick={() => setOpen(false)}
            aria-current={active ? "page" : undefined}
            className={cn(style, active ? "bg-accent text-primary" : "text-muted-foreground hover:bg-muted hover:text-foreground")}>
            <Icon className="size-[18px]" aria-hidden />{title}
            {active && <span className="ml-auto size-1.5 rounded-full bg-primary" />}
          </Link>
        ) : (
          <span key={title} aria-disabled="true" className={cn(style, "text-muted-foreground")}>
            <Icon className="size-[18px]" aria-hidden />{title}
            <span className="ml-auto rounded border px-1.5 py-0.5 text-[11px]">Soon</span>
          </span>
        );
      })}
    </nav>
  );

  const account = (
    <DropdownMenu>
      <DropdownMenuTrigger aria-label={"Account menu for " + name}
        className="flex min-w-0 items-center gap-3 rounded-lg text-left hover:bg-muted lg:w-full lg:p-2">
        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-indigo-100 text-sm font-semibold text-primary">
          {initials}
        </span>
        <span className="hidden min-w-0 flex-1 lg:block">
          <span className="block truncate text-sm font-semibold">{name}</span>
          <span className="block truncate text-xs text-muted-foreground">{email || "My account"}</span>
        </span>
        <ChevronsUpDown className="hidden size-4 text-muted-foreground lg:block" aria-hidden />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel className="break-words">
          {name}
          {email && <span className="block text-xs font-normal text-muted-foreground">{email}</span>}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <LogoutButton menuItem />
      </DropdownMenuContent>
    </DropdownMenu>
  );

  return (
    <>
      <aside className="fixed inset-y-0 left-0 hidden w-64 flex-col border-r bg-card lg:flex">
        <div className="px-7 pt-7 pb-11"><Brand /></div>
        {navigation}
        <div className="mt-auto border-t p-4">{account}</div>
      </aside>
      <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b bg-card px-4 lg:hidden">
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon" aria-label="Open navigation"><Menu /></Button>
          </SheetTrigger>
          <SheetContent side="left" className="max-w-72 gap-9 bg-card" aria-describedby={undefined}>
            <SheetTitle className="px-6 pt-5"><Brand /></SheetTitle>
            {navigation}
          </SheetContent>
        </Sheet>
        <Brand />
        {account}
      </header>
    </>
  );
}
