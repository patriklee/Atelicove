import { fireEvent, render, screen, within } from '@testing-library/react';
import { ThemeProvider } from '@mui/material/styles';
import theme from '../../../theme';
import ProjectList from './ProjectList';

// Load the real row button independently of the unrelated router navigation helpers.
jest.mock('../../../shared/components/navigation', () => ({
  TableNavigationButton: jest.requireActual('../../../shared/components/navigation/TableNavigationButton').default,
}));

const projects = [
  { projectID: 1, projectName: 'Alpha', projectStatus: 'OPEN', budget: 100, lastModifiedAt: '2026-01-01', teams: [{ teamID: 4, teamName: 'Electrical' }] },
  { projectID: 2, projectName: 'Beta', projectStatus: 'IN_REVIEW', budget: 500, lastModifiedAt: '2026-02-01' },
  { projectID: 3, projectName: 'Archived project', projectStatus: 'COMPLETE', archived: true },
];

const statusProjects = [
  { projectID: 10, projectName: 'Completed project', projectStatus: 'COMPLETE' },
  { projectID: 11, projectName: 'Planning project', projectStatus: 'OPEN' },
  { projectID: 12, projectName: 'Review project', projectStatus: 'IN_REVIEW' },
  { projectID: 13, projectName: 'Unspecified project' },
  { projectID: 14, projectName: 'Unknown project', projectStatus: 'ON_HOLD' },
  { projectID: 15, projectName: 'Archived project', projectStatus: 'COMPLETE', archived: true },
];

const renderList = (overrides = {}) => {
  const props = { projects, canManage: true, onOpen: jest.fn(), onEdit: jest.fn(), ...overrides };
  render(<ThemeProvider theme={theme}><ProjectList {...props} /></ThemeProvider>);
  return props;
};

const displayedStatuses = () => screen.getAllByRole('row').slice(1).map(row => (
  within(row).getByText(/^(Planning|Needs Review|Complete|ON HOLD)$/).textContent
));

test('shows active projects without search or selectable filters and keeps project actions', () => {
  const { onOpen, onEdit } = renderList();
  expect(screen.queryByText('Archived project')).toBeNull();
  expect(screen.queryByRole('textbox')).toBeNull();
  expect(screen.queryByRole('combobox')).toBeNull();
  const firstRow = within(screen.getAllByRole('row')[1]);
  expect(firstRow.getByText('Alpha')).toBeTruthy();
  fireEvent.click(firstRow.getByRole('button', { name: 'Alpha' }));
  fireEvent.click(firstRow.getByRole('button', { name: 'Edit Project' }));
  expect(onOpen).toHaveBeenCalledWith(projects[0]);
  expect(onEdit).toHaveBeenCalledWith(projects[0]);
});

test('keeps configuration editing unavailable without management permission', () => {
  renderList({ canManage: false });
  expect(screen.getAllByRole('button', { name: /^(Alpha|Beta)$/ })).toHaveLength(2);
  expect(screen.queryByRole('button', { name: 'Edit Project' })).toBeNull();
});


test('cycles Status groups and keeps every active project visible', () => {
  renderList({ projects: statusProjects });

  [
    ['Planning', 'Planning', 'Needs Review', 'Complete', 'ON HOLD'],
    ['Needs Review', 'Complete', 'Planning', 'Planning', 'ON HOLD'],
    ['Complete', 'Planning', 'Planning', 'Needs Review', 'ON HOLD'],
    ['Planning', 'Planning', 'Needs Review', 'Complete', 'ON HOLD'],
  ].forEach(expected => {
    fireEvent.click(screen.getByRole('button', { name: /^Status/ }));
    expect(displayedStatuses()).toEqual(expected);
    expect(screen.queryByText('Archived project')).toBeNull();
    statusProjects.filter(project => !project.archived).forEach(project => {
      expect(screen.getByRole('button', { name: project.projectName })).toBeTruthy();
    });
  });
});

test('resets Status grouping to Planning after sorting another column', () => {
  renderList({ projects: statusProjects });
  fireEvent.click(screen.getByRole('button', { name: /^Status/ }));
  fireEvent.click(screen.getByRole('button', { name: /^Status/ }));
  expect(displayedStatuses()[0]).toBe('Needs Review');

  fireEvent.click(screen.getByRole('button', { name: 'Project' }));
  fireEvent.click(screen.getByRole('button', { name: /^Status/ }));
  expect(displayedStatuses()).toEqual(['Planning', 'Planning', 'Needs Review', 'Complete', 'ON HOLD']);
});

test.each([
  ['Project', 'Beta', 'Alpha'],
  ['Budget', 'Alpha', 'Beta'],
  ['Teams', 'Beta', 'Alpha'],
  ['Updated', 'Alpha', 'Beta'],
])('sorts %s in both directions', (column, first, second) => {
  renderList();
  fireEvent.click(screen.getByRole('button', { name: column }));
  expect(within(screen.getAllByRole('row')[1]).getByText(first)).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: new RegExp(`^${column}`) }));
  expect(within(screen.getAllByRole('row')[1]).getByText(second)).toBeTruthy();
});
