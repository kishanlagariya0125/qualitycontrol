import React from 'react';
import Link from 'next/link';
import { getSites } from '@/lib/queries/sites';
import { SiteCard } from '@/components/site-card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Building2, PlusCircle, Search, Filter } from 'lucide-react';
import { structureTypes, siteStatuses } from '@/lib/validations';
import { formatStructureType, formatSiteStatus } from '@/lib/format';
import { StructureType, SiteStatus } from '@/lib/types';
import { requireAuth } from '@/lib/auth';

const validTypes = new Set<string>(structureTypes);
const validStatuses = new Set<string>(siteStatuses);

interface SitesPageProps {
  searchParams: Promise<{
    search?: string;
    type?: string;
    status?: string;
  }>;
}

export default async function SitesPage({ searchParams }: SitesPageProps) {
  const user = await requireAuth();
  const params = await searchParams;
  const search = params.search || '';
  const selectedType = params.type && validTypes.has(params.type) ? params.type as StructureType : 'ALL';
  const selectedStatus = params.status && validStatuses.has(params.status) ? params.status as SiteStatus : 'ALL';

  const sites = await getSites({
    search,
    structureType: selectedType,
    status: selectedStatus,
    limit: 100,
    viewerId: user.id,
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-[#EAEFF4] pb-4">
        <div>
          <div className="text-xs font-bold text-[#5D87FF] uppercase tracking-wider">
            Permanent Infrastructure Registry
          </div>
          <h1 className="text-2xl font-extrabold text-[#2A3547] flex items-center gap-2 mt-0.5">
            <Building2 className="h-6 w-6 text-[#5D87FF]" /> Permanent Sites Directory
          </h1>
          <p className="text-xs text-[#5A6A85] mt-1 font-medium">
            Permanent civil engineering infrastructure records across Jamnagar Sub-Division
          </p>
        </div>
        <Button asChild className="bg-[#5D87FF] hover:bg-[#4570EA] text-white font-bold text-xs shadow-xs rounded-xl px-4">
          <Link href="/sites/new">
            <PlusCircle className="h-4 w-4 mr-1.5" />
            Create Site Record
          </Link>
        </Button>
      </div>

      {/* Filter and Search Bar */}
      <form method="GET" className="modernize-card p-4 space-y-3 md:space-y-0 md:flex md:items-center md:gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-[#7C8FAC]" />
          <Input
            name="search"
            defaultValue={search}
            placeholder="Search by Site Name, Code, Village, Taluka..."
            className="pl-9 bg-[#F8FAFC] border-[#EAEFF4] text-xs rounded-xl focus:border-[#5D87FF]"
          />
        </div>

        <div className="flex gap-2">
          <select
            name="type"
            defaultValue={selectedType}
            className="bg-[#F8FAFC] border border-[#EAEFF4] text-xs rounded-xl px-3 py-2 text-[#2A3547] font-semibold focus:outline-hidden focus:ring-2 focus:ring-[#5D87FF]"
          >
            <option value="ALL">All Structure Types</option>
            {structureTypes.map((t) => (
              <option key={t} value={t}>
                {formatStructureType(t)}
              </option>
            ))}
          </select>

          <select
            name="status"
            defaultValue={selectedStatus}
            className="bg-[#F8FAFC] border border-[#EAEFF4] text-xs rounded-xl px-3 py-2 text-[#2A3547] font-semibold focus:outline-hidden focus:ring-2 focus:ring-[#5D87FF]"
          >
            <option value="ALL">All Statuses</option>
            {siteStatuses.map((s) => (
              <option key={s} value={s}>
                {formatSiteStatus(s)}
              </option>
            ))}
          </select>

          <Button type="submit" size="sm" className="bg-[#2A3547] hover:bg-[#1C2536] text-white text-xs font-bold rounded-xl px-4">
            <Filter className="h-3.5 w-3.5 mr-1" /> Filter
          </Button>
        </div>
      </form>

      {/* Sites Grid */}
      {sites.length === 0 ? (
        <div className="modernize-card p-12 text-center space-y-3">
          <Building2 className="h-10 w-10 text-[#7C8FAC] mx-auto" />
          <div className="font-bold text-[#2A3547]">No Sites Found</div>
          <p className="text-xs text-[#5A6A85] max-w-sm mx-auto">
            No permanent sites match your search criteria. Try adjusting filters or create a new site record.
          </p>
          <Button asChild size="sm" className="bg-[#5D87FF] hover:bg-[#4570EA] rounded-xl font-bold">
            <Link href="/sites/new">Create Site Record</Link>
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {sites.map((site) => (
            <SiteCard key={site.id} site={site} />
          ))}
        </div>
      )}
    </div>
  );
}
