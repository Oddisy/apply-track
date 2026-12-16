import { useState } from "react";
import { ClipboardList, Ellipsis, ExternalLink, Pencil, Search, SearchX, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export type ApplicationRow = {
  id: number;
  label: string;
  companyName: string;
  status: string;
  applied?: string | null;
  followUp?: string | null;
  link?: string | null;
  notes?: string | null;
};

const size = 10;
const format = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeZone: "UTC" });

function dates(row: ApplicationRow) {
  return (
    <div className="grid gap-1 text-xs text-muted-foreground">
      {row.applied && <span>Applied {format.format(new Date(row.applied))}</span>}
      {row.followUp && <span className="text-primary">Follow up {format.format(new Date(row.followUp))}</span>}
      {!row.applied && !row.followUp && <span className="hidden lg:inline">—</span>}
    </div>
  );
}

export function ApplicationList({ rows, statuses, edit, remove }: {
  rows: ApplicationRow[];
  statuses: readonly string[];
  edit: (id: number) => void;
  remove: (id: number) => void;
}) {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const term = search.trim().toLowerCase();
  const filter = statuses.includes(status) ? status : "";
  const matches = rows.filter(row =>
    (!filter || row.status === filter) &&
    [row.label, row.companyName, row.notes ?? ""].some(text => text.toLowerCase().includes(term))
  );
  const pages = Math.max(1, Math.ceil(matches.length / size));
  const current = Math.min(page, pages);
  const start = (current - 1) * size;

  return (
    <section aria-label="Applications" className="overflow-hidden rounded-xl border bg-card shadow-xs">
      <div className="flex flex-wrap items-center gap-3 border-b p-4 sm:p-5">
        <h2 className="mr-auto flex items-center gap-2 text-sm font-semibold">
          All applications <Badge className="bg-accent text-primary">{rows.length}</Badge>
        </h2>
        <div className="relative w-full sm:w-64">
          <Search aria-hidden className="absolute top-2.5 left-3 size-4 text-muted-foreground" />
          <Input type="search" aria-label="Search applications" placeholder="Search applications"
            className="pl-9" value={search} onChange={event => { setSearch(event.target.value); setPage(1); }} />
        </div>
        <Select value={"status:" + filter} onValueChange={value => { setStatus(value.slice(7)); setPage(1); }}>
          <SelectTrigger aria-label="Filter by status" className="w-full sm:w-44"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="status:">All statuses</SelectItem>
            {statuses.map(option => <SelectItem key={option} value={"status:" + option}>{option}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>
      {!matches.length ? (
        <div role="status" className="grid justify-items-center gap-3 p-12 text-center">
          <span className="rounded-xl bg-accent p-3 text-primary">
            {rows.length ? <SearchX aria-hidden /> : <ClipboardList aria-hidden />}
          </span>
          <h3 className="font-semibold">{rows.length ? "No matching applications" : "No applications yet"}</h3>
          {rows.length ? (
            <Button variant="outline" onClick={() => { setSearch(""); setStatus(""); setPage(1); }}>Clear filters</Button>
          ) : <p className="text-sm text-muted-foreground">Add an application to start tracking its progress.</p>}
        </div>
      ) : (
        <>
          <Table className="table-fixed">
            <TableHeader className="bg-muted/60">
              <TableRow>
                <TableHead className="pl-5">Application</TableHead>
                <TableHead className="hidden sm:table-cell">Company</TableHead>
                <TableHead className="hidden w-40 sm:table-cell">Status</TableHead>
                <TableHead className="hidden w-44 lg:table-cell">Dates</TableHead>
                <TableHead className="w-16"><span className="sr-only">Actions</span></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {matches.slice(start, start + size).map(row => (
                <TableRow key={row.id}>
                  <TableCell className="py-4 pl-5">
                    <div className="flex items-center gap-2">
                      <button type="button" className="truncate font-medium hover:text-primary hover:underline"
                        title={row.label} onClick={() => edit(row.id)}>{row.label}</button>
                      {row.link && /^https?:\/\//i.test(row.link) && (
                        <a href={row.link} target="_blank" rel="noopener noreferrer"
                          aria-label={"Open job posting for " + row.label} className="text-muted-foreground hover:text-primary">
                          <ExternalLink className="size-4" />
                        </a>
                      )}
                    </div>
                    <div className="mt-1 grid gap-2 sm:hidden">
                      <span className="truncate text-muted-foreground">{row.companyName}</span>
                      <Badge variant="secondary" className="max-w-full"><span className="truncate">{row.status || "—"}</span></Badge>
                    </div>
                    <div className="mt-1 lg:hidden">{dates(row)}</div>
                  </TableCell>
                  <TableCell className="hidden truncate sm:table-cell">{row.companyName}</TableCell>
                  <TableCell className="hidden sm:table-cell">
                    <Badge className="max-w-full bg-accent text-accent-foreground"><span className="truncate">{row.status || "—"}</span></Badge>
                  </TableCell>
                  <TableCell className="hidden lg:table-cell">{dates(row)}</TableCell>
                  <TableCell>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" aria-label={"Actions for " + row.label}><Ellipsis /></Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onSelect={() => edit(row.id)}><Pencil /> Edit application</DropdownMenuItem>
                        <DropdownMenuItem variant="destructive" onSelect={() => remove(row.id)}><Trash2 /> Delete application</DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <footer className="flex flex-wrap items-center justify-between gap-3 border-t px-5 py-3 text-sm">
            <span role="status" className="text-muted-foreground">{start + 1}–{start + Math.min(size, matches.length - start)} of {matches.length}</span>
            {pages > 1 && <div className="flex gap-2">
              <Button size="sm" variant="outline" disabled={current === 1} onClick={() => setPage(current - 1)}>Previous</Button>
              <Button size="sm" variant="outline" disabled={current === pages} onClick={() => setPage(current + 1)}>Next</Button>
            </div>}
          </footer>
        </>
      )}
    </section>
  );
}
