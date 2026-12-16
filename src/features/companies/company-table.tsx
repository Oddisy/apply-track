import { Building2, Ellipsis, Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { Company } from "./schema";

const date = new Intl.DateTimeFormat("en", { dateStyle: "medium" });

function added(value?: string | null) {
  if (!value || Number.isNaN(Date.parse(value))) return "—";
  return date.format(new Date(value));
}

export function CompanyTable({ rows, edit, remove }: {
  rows: Company[];
  edit: (row: Company) => void;
  remove: (row: Company) => void;
}) {
  return (
    <Table aria-label="Companies" className="table-fixed">
      <TableHeader className="bg-muted/60">
        <TableRow>
          <TableHead className="pl-5">Company</TableHead>
          <TableHead className="hidden w-44 sm:table-cell">Date added</TableHead>
          <TableHead className="w-16"><span className="sr-only">Actions</span></TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map(row => (
          <TableRow key={row.id}>
            <TableCell className="py-4 pl-5">
              <div className="flex items-center gap-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-accent text-primary">
                  <Building2 className="size-5" aria-hidden />
                </span>
                <div className="min-w-0">
                  <p className="truncate font-medium" title={row.name}>{row.name}</p>
                  <span className="text-xs text-muted-foreground sm:hidden">{added(row.created_at)}</span>
                </div>
              </div>
            </TableCell>
            <TableCell className="hidden text-muted-foreground sm:table-cell">{added(row.created_at)}</TableCell>
            <TableCell className="pr-5">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" aria-label={"Actions for " + row.name}><Ellipsis /></Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onSelect={() => edit(row)}><Pencil /> Edit company</DropdownMenuItem>
                  <DropdownMenuItem variant="destructive" onSelect={() => remove(row)}><Trash2 /> Delete company</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
