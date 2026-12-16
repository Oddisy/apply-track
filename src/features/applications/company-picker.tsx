import Link from "next/link";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { Company } from "@/features/companies/schema";

export function CompanyPicker({ companies, value, onChange, onBlur, error }: {
  companies: Company[];
  value: number | undefined;
  onChange: (id: number) => void;
  onBlur: () => void;
  error?: string;
}) {
  return (
    <div className="grid gap-2">
      <Label htmlFor="application-company">Company</Label>
      {companies.length ? (
        <Select value={value ? String(value) : ""} onValueChange={id => onChange(Number(id))}>
          <SelectTrigger id="application-company" className="w-full min-w-0" onBlur={onBlur}
            aria-invalid={!!error} aria-describedby={error ? "company-error" : undefined}>
            <SelectValue placeholder="Select a company" />
          </SelectTrigger>
          <SelectContent position="popper" className="max-h-72">
            {companies.map(company => (
              <SelectItem key={company.id} value={String(company.id)}>{company.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      ) : (
        <p className="text-sm text-muted-foreground">
          <Link href="/companies" className="font-medium text-primary underline">Add a company</Link> to get started.
        </p>
      )}
      {error && <p role="alert" className="text-sm text-destructive" id="company-error">{error}</p>}
    </div>
  );
}
