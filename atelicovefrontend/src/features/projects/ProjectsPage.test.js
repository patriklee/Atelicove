import { fireEvent, render, screen, within } from '@testing-library/react';
import { ThemeProvider } from '@mui/material/styles';
import { MemoryRouter, Route, Routes, useLocation, useNavigationType } from 'react-router-dom';
import { useAuth } from '../../Components/AuthContext';
import { apiFetch } from '../../shared/api';
import theme from '../../theme';
import { ProjectEditorPage } from '../projectStudio';
import ProjectsPage from './ProjectsPage';

jest.mock('react-router-dom', () => {
  global.TextEncoder = global.TextEncoder || require('util').TextEncoder;
  return jest.requireActual('react-router');
});
jest.mock('../../Components/AuthContext', () => ({ useAuth: jest.fn() }));
jest.mock('../../shared/api', () => ({ apiFetch: jest.fn() }));
jest.mock('../documents', () => ({ WorkOrderDocuments: () => <div>Project Documents</div> }));

let projects;

beforeEach(() => {
  jest.clearAllMocks();
  useAuth.mockReturnValue({ user: { isAdmin: true } });
  projects = [
    { projectID: 1, projectName: 'Alpha', projectStatus: 'OPEN' },
    { projectID: 2, projectName: 'Beta', projectStatus: 'OPEN', description: 'Office renovation' },
    { projectID: 3, projectName: 'Archived project', archived: true },
  ];
  apiFetch.mockImplementation(async (path, options) => {
    if (path === '/projects') return projects;
    if (path === '/projects/2/submit' && options?.method === 'PUT') {
      projects[1] = { ...projects[1], projectStatus: 'IN_REVIEW' };
      return projects[1];
    }
    if (path === '/projects/2' && options?.method === 'PUT') {
      projects[1] = { ...projects[1], ...JSON.parse(options.body) };
      return projects[1];
    }
    return projects.find(project => path === `/projects/${project.projectID}`) || [];
  });
});

function RouteLocation() {
  const { pathname, search } = useLocation();
  return <output data-testid="route" data-navigation={useNavigationType()}>{pathname}{search}</output>;
}

const renderPage = (path = '/admin/projects/active') => render(
  <ThemeProvider theme={theme}>
    <MemoryRouter initialEntries={[path]}>
      <RouteLocation />
      <Routes>
        <Route path="/admin/projects/active" element={<ProjectsPage />} />
        <Route path="/admin/projects/:projectID" element={<ProjectsPage mode="workspace" />} />
        <Route path="/admin/projects/edit" element={<ProjectEditorPage />} />
      </Routes>
    </MemoryRouter>
  </ThemeProvider>,
);

test('opens the full project workspace when a project name is clicked', async () => {
  renderPage();
  const button = await screen.findByRole('button', { name: 'Beta' });
  fireEvent.click(button);
  expect(await screen.findByRole('heading', { name: 'Beta' })).toBeTruthy();
  expect(screen.getByTestId('route').textContent).toBe('/admin/projects/2');
  expect(screen.queryByRole('dialog')).toBeNull();
});

test('keeps the standalone workspace and its permission gates available', async () => {
  useAuth.mockReturnValue({ user: { isAdmin: false } });
  renderPage('/admin/projects/2');
  expect(await screen.findByRole('heading', { name: 'Beta' })).toBeTruthy();
  expect(screen.getByRole('heading', { name: 'Comments' })).toBeTruthy();
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(screen.queryByRole('link', { name: 'Edit Project' })).toBeNull();
  expect(screen.queryByRole('button', { name: 'Submit for Review' })).toBeNull();
  expect(screen.queryByRole('textbox', { name: 'Comment' })).toBeNull();
});

test('links from the project workspace to the editor', async () => {
  renderPage('/admin/projects/2');

  const link = await screen.findByRole('link', { name: 'Edit Project' });
  expect(link.getAttribute('href')).toBe('/admin/projects/edit?projectID=2');
});

test('switches projects without remounting the editor or adding history entries', async () => {
  renderPage('/admin/projects/edit');

  const selector = await screen.findByRole('combobox', { name: 'Project' });
  expect(screen.getByRole('heading', { name: 'Project Editor' })).toBeTruthy();
  expect(screen.queryByRole('table')).toBeNull();
  expect(screen.queryByRole('button', { name: 'Save Changes' })).toBeNull();
  const summary = within(await screen.findByRole('region', { name: 'Project summary' }));
  ['Active Projects', 'Planning', 'Needs Review', 'Total Budget'].forEach(label => {
    expect(summary.getByText(label)).toBeTruthy();
  });

  fireEvent.keyDown(selector, { key: 'ArrowDown' });
  expect(screen.queryByRole('option', { name: 'Archived project' })).toBeNull();
  fireEvent.click(screen.getByRole('option', { name: 'Beta' }));
  expect((await screen.findByRole('textbox', { name: /Project Name/ })).value).toBe('Beta');
  expect(screen.getByTestId('route').textContent).toBe('/admin/projects/edit?projectID=2');
  expect(screen.getByTestId('route').dataset.navigation).toBe('REPLACE');
  expect(selector.value).toBe('Beta');
  expect(screen.getByRole('textbox', { name: 'Description' }).value).toBe('Office renovation');
  fireEvent.keyDown(selector, { key: 'ArrowDown' });
  fireEvent.click(screen.getByRole('option', { name: 'Alpha' }));
  expect((await screen.findByRole('textbox', { name: /Project Name/ })).value).toBe('Alpha');
  expect(screen.getByRole('textbox', { name: 'Description' }).value).toBe('');
  expect(screen.getByRole('combobox', { name: 'Project' })).toBe(selector);
  expect(screen.getByTestId('route').textContent).toBe('/admin/projects/edit?projectID=1');
  expect(apiFetch.mock.calls.filter(([path]) => path === '/projects')).toHaveLength(1);
});

test('opens an edit link with the project selected and saves on the same page', async () => {
  renderPage('/admin/projects/edit?projectID=2');
  const name = await screen.findByRole('textbox', { name: /Project Name/ });
  expect(name.value).toBe('Beta');
  expect(screen.getByRole('button', { name: 'Submit for Review' })).toBeTruthy();
  expect(screen.getByRole('textbox', { name: 'Comment' })).toBeTruthy();
  fireEvent.change(name, { target: { value: 'Beta updated' } });
  fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }));
  expect(await screen.findByText('Project updated.')).toBeTruthy();
  expect(screen.getByRole('combobox', { name: 'Project' }).value).toBe('Beta updated');
  expect(screen.getByTestId('route').textContent).toBe('/admin/projects/edit?projectID=2');
});
