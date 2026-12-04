import { type Locale, localize, localized } from '../../content/locale';

const labels = {
  query: localized('Search projects', '搜索项目'),
  suggestions: localized('Project suggestions', '项目搜索建议'),
  suggestionPlaceholder: localized('Search projects…', '输入项目名称、团队或状态…'),
  suggestionToggle: localized('Show project suggestions', '显示项目搜索建议'),
  inline: localized('Filter the project list', '筛选项目列表'),
  placeholder: localized('Search by project name…', '按项目名称搜索…'),
  clear: localized('Clear search', '清空搜索'),
  filters: localized('Filters', '筛选条件'),
  team: localized('Filter by team', '按团队筛选'),
  status: localized('Filter by status', '按状态筛选'),
  resultCount: localized('Results: {count}', '结果：{count} 项'),
  empty: localized('No matching projects', '没有匹配的项目'),
  emptyDescription: localized(
    'Try a different name or change the filters.',
    '请尝试其他名称或调整筛选条件。',
  ),
  reset: localized('Reset search and filters', '重置搜索和筛选'),
  submit: localized('Submit search', '提交搜索'),
};

const teams = {
  engineering: localized('Engineering', '研发'),
  design: localized('Design', '设计'),
};

const statuses = {
  active: localized('Active', '进行中'),
  archived: localized('Archived', '已归档'),
};

export const searchTeams = [
  { value: 'all', label: localized('All teams', '所有团队') },
  { value: 'engineering', label: teams.engineering },
  { value: 'design', label: teams.design },
] as const;

export const searchStatuses = [
  { value: 'all', label: localized('All statuses', '所有状态') },
  { value: 'active', label: statuses.active },
  { value: 'archived', label: statuses.archived },
] as const;

export const searchModes = [
  { value: 'default', label: localized('Editable search', '可编辑搜索') },
  { value: 'readonly', label: localized('Read-only search', '只读搜索') },
  { value: 'disabled', label: localized('Disabled search', '已禁用搜索') },
] as const;

export type SearchMode = (typeof searchModes)[number]['value'];

export const initialSearch = { query: '', team: 'all', status: 'all' };

const projects = [
  {
    id: 'atlas-api',
    name: localized('Atlas API', '图谱接口'),
    team: 'engineering',
    status: 'active',
  },
  {
    id: 'atlas-design',
    name: localized('Atlas Design System', '图谱设计系统'),
    team: 'design',
    status: 'active',
  },
  {
    id: 'atlas-archive',
    name: localized('Atlas Migration', '图谱迁移'),
    team: 'engineering',
    status: 'archived',
  },
  {
    id: 'beacon-api',
    name: localized('Beacon API', '信标接口'),
    team: 'engineering',
    status: 'active',
  },
  {
    id: 'beacon-design',
    name: localized('Beacon Style Guide', '信标样式指南'),
    team: 'design',
    status: 'archived',
  },
] as const;

function createSearchCatalogue(locale: Locale) {
  const localizedProjects = projects.map(({ id, name, team, status }) => ({
    id,
    name: localize(name, locale),
    team,
    teamLabel: localize(teams[team], locale),
    status,
    statusLabel: localize(statuses[status], locale),
  }));
  return {
    labels,
    teams: searchTeams.map(({ value, label }) => ({ value, label: localize(label, locale) })),
    statuses: searchStatuses.map(({ value, label }) => ({ value, label: localize(label, locale) })),
    projects: localizedProjects,
    suggestions: localizedProjects.map(({ id, name, teamLabel, statusLabel }) => ({
      value: id,
      label: name,
      description: `${teamLabel} · ${statusLabel}`,
    })),
  };
}

export const searchCatalogue = { en: createSearchCatalogue('en'), zh: createSearchCatalogue('zh') };

export function findSearchProjects(
  locale: Locale,
  query: string,
  team: string | number,
  status: string | number,
) {
  const text = query.trim().toLocaleLowerCase(locale);
  return searchCatalogue[locale].projects.filter(
    (project) =>
      (team === 'all' || project.team === team) &&
      (status === 'all' || project.status === status) &&
      (text === '' || project.name.toLocaleLowerCase(locale).includes(text)),
  );
}
