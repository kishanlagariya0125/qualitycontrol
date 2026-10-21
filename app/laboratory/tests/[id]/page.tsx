import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireRole } from '@/lib/auth';
import { getLabDefinitionConfiguration } from '@/lib/queries/laboratory';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { TestDefinitionConfigurationForm } from '@/components/laboratory/test-definition-configuration-form';
import { ArrowLeft } from 'lucide-react';

export default async function LaboratoryTestConfigurationPage({ params }: { params: Promise<{ id: string }> }) {
  await requireRole(['ADMIN', 'OFFICER']);
  const { id } = await params;
  const configuration = await getLabDefinitionConfiguration(id);
  if (!configuration) notFound();

  return <div className="space-y-5"><div className="flex items-center gap-3"><Button asChild variant="outline" size="icon"><Link href="/laboratory/tests"><ArrowLeft className="h-4 w-4" /></Link></Button><div><h1 className="text-xl font-bold text-slate-900">Configure test definition</h1><p className="text-sm text-slate-500">{configuration.definition.name} · Version {configuration.definition.version_no}</p></div></div><Card><CardHeader><CardTitle className="text-sm">Technical method, references and criteria</CardTitle></CardHeader><CardContent><TestDefinitionConfigurationForm definition={configuration.definition} parameters={configuration.parameters} criteria={configuration.criteria} /></CardContent></Card></div>;
}
