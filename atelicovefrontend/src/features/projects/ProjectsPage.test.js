import { fireEvent, render, screen } from '@testing-library/react';
import { ThemeProvider } from '@mui/material/styles';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../../Components/AuthContext';
import { apiFetch } from '../../shared/api';
import theme from '../../theme';
import ProjectsPage from './ProjectsPage';

jest.mock('react-router-dom', () => ({
  Link: require('react').forwardRef(({ to, children, ...props }, ref) => <a ref={ref} href={to} {...props}>{children}</a>),
  useNavigate: jest.fn(),
  useParams: jest.fn(),
}));
jest.mock('../../Components/AuthContext', () => ({ useAuth: jest.fn() }));
jest.mock('../../shared/api', () => ({ apiFetch: jest.fn() }));
jest.mock('../documents', () => ({ WorkOrderDocuments: () => <div>Project Documents</div> }));

let navigate;
let projects;

beforeEach(() => {
  jest.clearAllMocks();
  navigate = jest.fn();
  useNavigate.mockReturnValue(navigate);
  useParams.mockReturnValue({});
  useAuth.mockReturnValue({ user: { isAdmin: true } });
  projects = [
    { projectID: 1, projectName: 'Alpha', projectStatus: 'OPEN' },
    { projectID: 2, projectName: 'Beta', projectStatus: 'OPEN', description: 'Office renovation' },
  ];
  apiFetch.mockImplementation(async (path, options) => {
    if (path === '/projects') return projects;
    if (path === '/projects/2/submit' && options?.method === 'PUT') {
      projects[1] = { ...projects[1], projectStatus: 'IN_REVIEW' };
      return projects[1];
    }
    return projects.find(project => path === `/projects/${project.projectID}`) || [];
  });
});

const renderPage = (props = {}) => render(
  <ThemeProvider theme={theme}><ProjectsPage {...props} /></ThemeProvider>,
);

test('opens the full project workspace when a project name is clicked', async () => {
  renderPage();
  const button = await screen.findByRole('button', { name: 'Beta' });
  fireEvent.click(button);
  expect(navigate).toHaveBeenCalledWith('/admin/projects/2');
  expect(screen.queryByRole('dialog')).toBeNull();
});

test('keeps the standalone workspace and its permission gates available', async () => {
  useParams.mockReturnValue({ projectID: '2' });
  useAuth.mockReturnValue({ user: { isAdmin: false } });
  renderPage({ mode: 'workspace' });
  expect(await screen.findByRole('heading', { name: 'Beta' })).toBeTruthy();
  expect(screen.getByRole('heading', { name: 'Comments' })).toBeTruthy();
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(screen.queryByRole('link', { name: 'Edit Project' })).toBeNull();
  expect(screen.queryByRole('button', { name: 'Submit for Review' })).toBeNull();
  expect(screen.queryByRole('textbox', { name: 'Comment' })).toBeNull();
});

test('provides workspace modification controls on the Edit Project page', async () => {
  useParams.mockReturnValue({ projectID: '2' });
  renderPage({ mode: 'edit' });
  expect(await screen.findByRole('heading', { name: 'Edit Project' })).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Submit for Review' })).toBeTruthy();
  expect(screen.getByRole('textbox', { name: 'Comment' })).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Save Changes' })).toBeTruthy();
});
