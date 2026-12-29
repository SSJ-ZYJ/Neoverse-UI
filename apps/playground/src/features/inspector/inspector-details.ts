import { componentContracts } from '../../catalogue/compositions/contract-lab';
import { adapterPackageNames } from '../../content/playground-content';
import type { SpecimenField, SpecimenSession } from '../specimens/lab-specimen-config';

export function inspectorPackages(apiNames: readonly string[]) {
  const ownership = new Set<string>();
  for (const name of apiNames) {
    const contract = componentContracts.find((entry) => entry.name === name);
    if (contract === undefined) continue;
    if (contract.vue !== 'none') ownership.add(adapterPackageNames.vue);
    if (contract.react !== 'none') ownership.add(adapterPackageNames.react);
  }
  return [...ownership];
}

export function inspectorGroups(session: SpecimenSession | undefined) {
  const groups = new Map<SpecimenField['group'], SpecimenField[]>();
  for (const field of session?.fields ?? []) {
    if (!field.visible) continue;
    const fields = groups.get(field.group);
    if (fields) fields.push(field);
    else groups.set(field.group, [field]);
  }
  return groups;
}
