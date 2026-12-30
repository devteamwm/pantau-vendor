import { packageKey } from '@/lib/history';
import type { ApprovalReference, Quote } from '@/types/procurement';

export interface ProcurementLocks {
  projectIds: Set<string>;
  packageKeys: Set<string>;
}

export function deriveProcurementLocks(
  quotes: Quote[],
  hiddenApprovals: ApprovalReference[] = [],
): ProcurementLocks {
  const projectIds = new Set<string>();
  const packageKeys = new Set<string>();

  const addApproval = ({ projectId, categoryId }: ApprovalReference) => {
    projectIds.add(projectId);
    packageKeys.add(packageKey(projectId, categoryId));
  };

  quotes
    .filter((quote) => quote.status === 'approved' && !quote.vendorArchivedAt)
    .forEach(addApproval);
  hiddenApprovals.forEach(addApproval);

  return { projectIds, packageKeys };
}
