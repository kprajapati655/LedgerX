import { Layers } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { Badge, Button, EmptyState, PageHeader, Panel } from '@ledgerx/ui';
import { ALL_NAV_ITEMS } from '../../routes/navigation';

export interface ModulePlaceholderPageProps {
  title?: string;
  description?: string;
  phase?: string;
}

export function ModulePlaceholderPage({
  title,
  description,
  phase,
}: ModulePlaceholderPageProps) {
  const { moduleSlug } = useParams<{ moduleSlug: string }>();

  const matchedItem = moduleSlug
    ? ALL_NAV_ITEMS.find((item) => item.path === `/modules/${moduleSlug}`)
    : undefined;

  const resolvedTitle = title ?? matchedItem?.label ?? 'Workspace';
  const resolvedDescription =
    description ??
    matchedItem?.description ??
    'Centralised accounting workspace and module readiness overview.';
  const resolvedPhase = phase ?? matchedItem?.phase ?? 'Phase 2+';

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Module Status"
        title={resolvedTitle}
        description={resolvedDescription}
        actions={<Badge tone="planned">{resolvedPhase}</Badge>}
      />

      <Panel
        title="Module Not Yet Implemented"
        description="Strict dependency-based delivery is active for Milestone 1."
      >
        <EmptyState
          icon={<Layers className="h-4 w-4" />}
          title={`${resolvedTitle} is scheduled for ${resolvedPhase}`}
          prerequisite={`Status: Not Started (${resolvedPhase})`}
          description="This route is wired in the Milestone 1 application shell so navigation structure is complete. Domain models, API endpoints, and interactive workflows will be implemented in their designated phase."
          action={
            <Link to="/">
              <Button variant="secondary" size="sm">
                Return to Home Dashboard
              </Button>
            </Link>
          }
        />
      </Panel>
    </div>
  );
}
