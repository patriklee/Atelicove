import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import '@testing-library/jest-dom';
import { ThemeProvider } from '@mui/material/styles';
import theme from '../../../theme';
import AdminDashboard, { AdminGlobalControls } from './AdminDashboard';
import { getDashboardDeadlines } from './dashboardUtils';
import useAdminDashboard from './useAdminDashboard';
import { apiFetch } from '../../../shared/api';
import { clearStoredAuth } from '../../../shared/auth/authStorage';

const mockNavigate = jest.fn();
let mockWorkerID = 7;

jest.mock('react-router-dom', () => ({ useNavigate: () => mockNavigate }));
jest.mock('../../../Components/AuthContext', () => ({
  useAuth: () => ({ user: { workerID: mockWorkerID, isAdmin: true } }),
}));
jest.mock('./useAdminDashboard');
jest.mock('../../../shared/api', () => ({ apiFetch: jest.fn() }));

beforeEach(() => {
  mockNavigate.mockClear();
  mockWorkerID = 7;
  window.localStorage.clear();
});

const DashboardUnderTest = () => <AdminDashboard dashboard={useAdminDashboard()} />;

const renderDashboard = () => render(
  <ThemeProvider theme={theme}>
    <DashboardUnderTest />
  </ThemeProvider>
);

const renderGlobalControls = dashboard => render(
  <ThemeProvider theme={theme}>
    <AdminGlobalControls dashboard={dashboard} />
  </ThemeProvider>
);

test('keeps an empty dashboard useful and stable', () => {
  useAdminDashboard.mockReturnValue({
    data: { projects: [], workOrders: [], companies: [], workers: [] },
    loading: false,
    error: '',
    query: '',
    setQuery: jest.fn(),
    searchResults: [],
    searchReady: false,
    workQueue: [],
    deadlines: [],
    savingDeadline: false,
    deadlineMessage: null,
    saveDeadline: jest.fn(),
    reload: jest.fn(),
  });

  renderDashboard();

  expect(screen.getByRole('heading', { name: 'Dashboard' })).toBeTruthy();
  expect(screen.getByText('No active projects yet. Create a project to begin tracking operations.')).toBeTruthy();
  expect(screen.getByText('No scheduled deadlines.')).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Previous month' })).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Next month' })).toBeTruthy();
  expect(screen.getByRole('heading', { name: 'My Calendar' })).toBeTruthy();
  expect(screen.queryByRole('button', { name: 'My Calendar' })).toBeNull();
  expect(screen.getByText('No assignments')).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Create Project' }));
  expect(mockNavigate).toHaveBeenCalledWith('/admin/projects/new');
});

test.each(['Edit', 'Close', 'Escape', 'backdrop'])('opens project information from the overview and handles %s', async method => {
  const project = { projectID: 2, projectName: 'Office Renovation', projectStatus: 'OPEN', description: 'Renovate the office' };
  apiFetch.mockResolvedValue(project);
  useAdminDashboard.mockReturnValue({
    data: { projects: [project], workOrders: [], companies: [], workers: [] },
    loading: false,
    deadlines: [],
  });
  renderDashboard();
  const table = screen.getByRole('table', { name: 'Project health overview' });
  const button = within(table).getByRole('button', { name: project.projectName });
  act(() => button.focus());
  fireEvent.click(button);
  const dialog = await screen.findByRole('dialog');
  expect(await within(dialog).findByText(project.description)).toBeTruthy();
  expect(apiFetch).toHaveBeenCalledWith('/projects/2');
  expect(within(dialog).getByText('Project ID')).toBeTruthy();
  expect(within(dialog).queryByRole('textbox')).toBeNull();
  const editButton = within(dialog).getByRole('button', { name: 'Edit' });
  const closeButton = within(dialog).getByRole('button', { name: 'Close' });
  expect(within(dialog).getAllByRole('button')).toEqual([editButton, closeButton]);
  expect(within(dialog).queryByText('Project Work Orders')).toBeNull();
  if (method === 'Edit') fireEvent.click(editButton);
  else if (method === 'Escape') fireEvent.keyDown(dialog, { key: 'Escape', keyCode: 27 });
  else if (method === 'backdrop') {
    // eslint-disable-next-line testing-library/no-node-access -- MUI handles backdrop clicks on the dialog container.
    const backdropTarget = dialog.parentElement;
    fireEvent.mouseDown(backdropTarget);
    fireEvent.click(backdropTarget);
  } else fireEvent.click(within(dialog).getByRole('button', { name: 'Close' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  expect(screen.getByRole('table', { name: 'Project health overview' })).toBe(table);
  expect(button).toHaveFocus();
  expect(mockNavigate.mock.calls).toEqual(method === 'Edit' ? [['/admin/projects/edit?projectID=2']] : []);
});

test('opens a work order summary from Alerts and returns to the alert list on close', async () => {
  const reviewOrder = {
    workOrderID: 42,
    status: 'IN_REVIEW',
    company: { companyName: 'Atelicove Manufacturing' },
    workers: [{ workerID: 7, firstName: 'Alex', lastName: 'Morgan' }],
    comment: 'Inspect the new equipment',
  };
  const reviewAlert = {
    id: 'work-order-review',
    label: 'Work orders awaiting review',
    severity: 'warning',
    records: [reviewOrder],
    count: 1,
  };
  useAdminDashboard.mockReturnValue({
    data: { projects: [], workOrders: [reviewOrder], companies: [], workers: [] },
    loading: false,
    error: '',
    query: '',
    setQuery: jest.fn(),
    searchResults: [],
    searchReady: false,
    alertEntries: [reviewAlert],
    workQueue: [reviewAlert],
    deadlines: [],
    savingDeadline: false,
    deletingDeadline: false,
    deadlineMessage: null,
    saveDeadline: jest.fn(),
    deleteDeadline: jest.fn(),
    reload: jest.fn(),
  });

  renderGlobalControls(useAdminDashboard());
  fireEvent.click(screen.getByRole('button', { name: 'Alerts (1)' }));
  fireEvent.click(screen.getByRole('button', { name: /^Work orders awaiting review/i }));

  expect(screen.getByRole('dialog')).toBeTruthy();
  const alertsTable = screen.getByRole('table', { name: 'Work orders awaiting review records' });
  expect(screen.getByText('Atelicove Manufacturing')).toBeTruthy();
  fireEvent.click(within(alertsTable).getByRole('button', { name: 'Work Order #42' }));
  const summary = within(screen.getByRole('dialog'));
  expect(summary.getByRole('heading', { name: 'Work Order #42' })).toBeTruthy();
  expect(summary.getByText(reviewOrder.comment)).toBeTruthy();
  expect(mockNavigate).not.toHaveBeenCalled();

  fireEvent.click(summary.getByRole('button', { name: 'Close' }));
  expect(await screen.findByRole('table', { name: 'Work orders awaiting review records' })).toBe(alertsTable);
});

test.each(['Close', 'backdrop', 'Edit'])('opens the project summary from Alerts and handles %s', async method => {
  const project = {
    projectID: 2,
    projectName: 'Office Renovation',
    projectStatus: 'IN_REVIEW',
    description: 'Renovate the office',
  };
  const alert = {
    id: 'project-review',
    label: 'Projects awaiting review',
    severity: 'warning',
    records: [project],
    count: 1,
  };
  apiFetch.mockResolvedValue(project);
  renderGlobalControls({ query: '', setQuery: jest.fn(), searchResults: [], alertEntries: [alert], workQueue: [alert] });

  fireEvent.click(screen.getByRole('button', { name: 'Alerts (1)' }));
  fireEvent.click(screen.getByRole('button', { name: /^Projects awaiting review/i }));
  const alertsTable = screen.getByRole('table', { name: 'Projects awaiting review records' });
  fireEvent.click(within(alertsTable).getByRole('button', { name: project.projectName }));

  const summary = await screen.findByRole('dialog', { name: project.projectName });
  expect(within(summary).getByText(project.description)).toBeTruthy();
  expect(within(summary).getByRole('button', { name: 'Edit' })).toBeTruthy();
  expect(mockNavigate).not.toHaveBeenCalled();
  if (method === 'Edit') {
    fireEvent.click(within(summary).getByRole('button', { name: 'Edit' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(mockNavigate).toHaveBeenCalledWith('/admin/projects/edit?projectID=2');
  } else if (method === 'backdrop') {
    // eslint-disable-next-line testing-library/no-node-access -- MUI handles backdrop clicks on the dialog container.
    const backdropTarget = summary.parentElement;
    fireEvent.mouseDown(backdropTarget);
    fireEvent.click(backdropTarget);
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(screen.getByRole('button', { name: 'Alerts (1)' })).toBeTruthy();
  } else {
    fireEvent.click(within(summary).getByRole('button', { name: 'Close' }));
    expect(await screen.findByRole('table', { name: 'Projects awaiting review records' })).toBe(alertsTable);
  }
  if (method !== 'Edit') expect(mockNavigate).not.toHaveBeenCalled();
});

test('clears only the selected detail row and keeps it cleared after signing in again', () => {
  const review = {
    id: 'work-order-review',
    label: 'Work orders awaiting review',
    severity: 'warning',
    records: [{ workOrderID: 42 }, { workOrderID: 44 }],
    count: 2,
  };
  const unassigned = {
    id: 'unassigned-work',
    label: 'Unassigned work orders',
    severity: 'error',
    records: [{ workOrderID: 43 }],
    count: 1,
  };
  const dashboard = {
    query: '',
    setQuery: jest.fn(),
    searchResults: [],
    alertEntries: [review, unassigned],
    workQueue: [review, unassigned],
  };

  const session = renderGlobalControls(dashboard);
  fireEvent.click(screen.getByRole('button', { name: 'Alerts (3)' }));
  expect(screen.queryByRole('button', { name: /^Clear/ })).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: /^Work orders awaiting review/i }));
  const details = within(screen.getByRole('dialog'));
  fireEvent.click(details.getByRole('button', { name: 'Clear Work Order #42' }));
  expect(details.queryByRole('button', { name: 'Work Order #42' })).toBeNull();
  expect(details.getByRole('button', { name: 'Work Order #44' })).toBeTruthy();
  expect(details.getByText('1 record needs attention')).toBeTruthy();
  session.unmount();
  clearStoredAuth();

  const newReview = { ...review, records: [...review.records, { workOrderID: 45 }], count: 3 };
  const updatedAlerts = [newReview, unassigned];
  const updatedSession = renderGlobalControls({ ...dashboard, alertEntries: updatedAlerts, workQueue: updatedAlerts });
  fireEvent.click(screen.getByRole('button', { name: 'Alerts (3)' }));
  expect(screen.getByText(unassigned.label)).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: /^Work orders awaiting review/i }));
  const updatedDetails = within(screen.getByRole('dialog'));
  expect(updatedDetails.getByRole('button', { name: 'Work Order #44' })).toBeTruthy();
  expect(updatedDetails.getByRole('button', { name: 'Work Order #45' })).toBeTruthy();
  expect(updatedDetails.queryByRole('button', { name: 'Work Order #42' })).toBeNull();
  updatedSession.unmount();

  mockWorkerID = 8;
  renderGlobalControls(dashboard);
  fireEvent.click(screen.getByRole('button', { name: 'Alerts (3)' }));
  fireEvent.click(screen.getByRole('button', { name: /^Work orders awaiting review/i }));
  expect(within(screen.getByRole('dialog')).getByRole('button', { name: 'Work Order #42' })).toBeTruthy();
});

test('shows assigned projects and work orders and opens the project summary', async () => {
  const project = {
    projectID: 2,
    projectName: 'Production Upgrade',
    projectStatus: 'OPEN',
    description: 'Upgrade production equipment',
    workOrders: [{ workOrderID: 11, workers: [{ workerID: 7 }] }],
  };
  apiFetch.mockResolvedValue(project);
  useAdminDashboard.mockReturnValue({
    data: {
      projects: [project],
      workOrders: [
        { workOrderID: 11, status: 'IN_PROCESS', workers: [{ workerID: 7 }] },
        { workOrderID: 12, status: 'OPEN', workers: [{ workerID: 8 }] },
        { workOrderID: 13, status: 'COMPLETE', workers: [{ workerID: 7 }] },
      ],
      companies: [],
      workers: [],
    },
    loading: false,
    error: '',
    query: '',
    setQuery: jest.fn(),
    searchResults: [],
    searchReady: false,
    workQueue: [],
    deadlines: [],
    savingDeadline: false,
    deadlineMessage: null,
    saveDeadline: jest.fn(),
    reload: jest.fn(),
  });

  renderDashboard();

  expect(screen.getByRole('button', { name: 'Work Order #11' })).toBeTruthy();
  expect(screen.queryByText('Work Order #12')).toBeNull();
  expect(screen.getByRole('button', { name: 'Work Order #13' })).toBeTruthy();
  expect(screen.getAllByText('Production Upgrade')).toHaveLength(2);
  const assignmentsTable = screen.getByRole('table', { name: 'My assignments' });
  expect(within(assignmentsTable).getByRole('columnheader', { name: 'Assignment' })).toBeTruthy();
  expect(within(assignmentsTable).getByRole('columnheader', { name: 'Type' })).toBeTruthy();
  expect(within(assignmentsTable).getByRole('columnheader', { name: 'Status' })).toBeTruthy();
  expect(within(assignmentsTable).getByText('Project')).toBeTruthy();
  expect(within(assignmentsTable).getAllByText('Work Order')).toHaveLength(2);

  fireEvent.click(within(assignmentsTable).getByRole('button', { name: project.projectName }));
  const dialog = await screen.findByRole('dialog', { name: project.projectName });
  expect(await within(dialog).findByText(project.description)).toBeTruthy();
  expect(mockNavigate).not.toHaveBeenCalled();
  fireEvent.click(within(dialog).getByRole('button', { name: 'Close' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

  fireEvent.click(screen.getByRole('button', { name: 'Work Order #11' }));
  expect(mockNavigate).toHaveBeenCalledWith('/admin/my-assignments/11');

  fireEvent.click(screen.getByRole('button', { name: /View all assignments/i }));
  expect(mockNavigate).toHaveBeenCalledWith('/admin/my-assignments');
});

test('changing the calendar month and selecting a date opens one create dialog', () => {
  useAdminDashboard.mockReturnValue({
    data: { projects: [], workOrders: [], companies: [], workers: [] },
    loading: false,
    error: '',
    query: '',
    setQuery: jest.fn(),
    searchResults: [],
    searchReady: false,
    workQueue: [],
    deadlines: [],
    savingDeadline: false,
    deadlineMessage: null,
    saveDeadline: jest.fn(),
    reload: jest.fn(),
  });

  renderDashboard();
  fireEvent.change(screen.getByLabelText('Month and year'), { target: { value: '2030-06' } });
  expect(screen.getByRole('heading', { name: 'June 2030' })).toBeTruthy();
  const date = new Date(2030, 5, 15);
  fireEvent.click(screen.getByRole('button', { name: `create deadline on ${date.toLocaleDateString()}` }));

  expect(screen.getAllByRole('dialog')).toHaveLength(1);
  expect(screen.getByRole('heading', { name: 'Create project deadline' })).toBeTruthy();
  expect(screen.getByLabelText(/Due date/)).toHaveValue('2030-06-15');
});

test('selecting a day with a deadline offers the existing item in the create/edit dialog', () => {
  const dueDate = new Date();
  dueDate.setDate(15);
  const actionItem = {
    actionItemID: 9,
    itemText: 'Confirm inspection',
    dueDate,
    completed: false,
  };
  const deadline = {
    ...actionItem,
    projectID: 12,
    projectName: 'Office Renovation',
    daysUntil: 0,
    overdue: false,
  };

  useAdminDashboard.mockReturnValue({
    data: {
      projects: [{
        projectID: 12,
        projectName: 'Office Renovation',
        projectStatus: 'OPEN',
        actionItems: [actionItem],
      }],
      workOrders: [],
      companies: [],
      workers: [],
    },
    loading: false,
    error: '',
    query: '',
    setQuery: jest.fn(),
    searchResults: [],
    searchReady: false,
    workQueue: [],
    deadlines: [deadline],
    savingDeadline: false,
    deadlineMessage: null,
    saveDeadline: jest.fn(),
    reload: jest.fn(),
  });

  renderDashboard();
  fireEvent.click(screen.getByRole('button', {
    name: `View 1 deadline or create deadline on ${dueDate.toLocaleDateString()}`,
  }));

  expect(screen.getAllByRole('dialog')).toHaveLength(1);
  expect(screen.getByRole('heading', { name: 'Create project deadline' })).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Edit' })).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Delete' })).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Edit' }));

  expect(screen.getByRole('heading', { name: 'Edit project deadline' })).toBeTruthy();
  expect(screen.queryByRole('heading', { name: 'Create project deadline' })).toBeNull();
});

test('shows scheduled deadlines with a date status and can delete a date from the editor', async () => {
  const today = new Date();
  const past = new Date(today.getFullYear() - 1, today.getMonth(), today.getDate());
  const future = new Date(today.getFullYear() + 1, today.getMonth(), today.getDate());
  const project = {
    projectID: 12,
    projectName: 'Office Renovation',
    projectStatus: 'OPEN',
    actionItems: [
      { actionItemID: 8, itemText: 'Older deadline', dueDate: past },
      { actionItemID: 9, itemText: 'Future deadline', dueDate: future },
      { actionItemID: 10, itemText: 'Deadline due today', dueDate: today },
    ],
  };
  const deadlines = getDashboardDeadlines([project], today);
  const clearDeadlineDates = jest.fn().mockResolvedValue(true);
  useAdminDashboard.mockReturnValue({
    data: { projects: [project], workOrders: [], companies: [], workers: [] },
    loading: false,
    deadlines,
    clearDeadlineDates,
  });

  renderDashboard();
  expect(screen.getByRole('heading', { name: 'Deadlines' })).toBeTruthy();
  const list = within(screen.getByRole('list', { name: 'Deadlines' }));
  const rows = list.getAllByRole('listitem');
  expect(rows).toHaveLength(3);
  expect(within(rows[0]).getByText('Past')).toBeTruthy();
  expect(within(rows[0]).getByText(String(past.getFullYear()))).toBeTruthy();
  expect(within(rows[1]).getByText('Today')).toBeTruthy();
  expect(within(rows[2]).getByText('Upcomming')).toBeTruthy();

  fireEvent.click(list.getByRole('button', { name: /Future deadline/ }));
  expect(screen.getByRole('heading', { name: 'Edit project deadline' })).toBeTruthy();
  expect(screen.getByLabelText(/Deadline task/)).toHaveValue('Future deadline');
  const editor = within(screen.getByRole('dialog'));
  const deleteButton = editor.getByRole('button', { name: 'Delete' });
  expect(editor.getAllByRole('button').slice(-2)).toEqual([
    editor.getByRole('button', { name: 'Update deadline' }),
    deleteButton,
  ]);

  fireEvent.click(deleteButton);
  expect(screen.getByRole('heading', { name: 'Delete deadline date?' })).toBeTruthy();
  expect(clearDeadlineDates).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  expect(clearDeadlineDates).toHaveBeenCalledWith([expect.objectContaining({ projectID: 12, actionItemID: 9 })]);
}, 15000);

test('retries an unsuccessful deletion from the Deadlines editor and keeps the project task', async () => {
  const actionItems = [
    { actionItemID: 9, itemText: 'Confirm inspection', dueDate: '2030-01-15T17:00:00', assignedWorker: { workerID: 7 } },
  ];
  const project = { projectID: 12, projectName: 'Office Renovation', projectStatus: 'OPEN', actionItems };
  const updateItem = jest.fn(async payload => {
    Object.assign(actionItems[0], payload);
    return project;
  }).mockRejectedValueOnce(new Error('Request failed'));
  apiFetch.mockImplementation(async (path, options) => {
    if (path === '/projects/12/action-items/9' && options?.method === 'PUT') {
      return updateItem(JSON.parse(options.body));
    }
    return path === '/projects' ? [{ ...project, actionItems: actionItems.map(item => ({ ...item })) }] : [];
  });
  useAdminDashboard.mockImplementation(jest.requireActual('./useAdminDashboard').default);
  renderDashboard();

  const list = within(await screen.findByRole('list', { name: 'Deadlines' }));
  fireEvent.click(list.getByRole('button', { name: /Confirm inspection/ }));
  const editor = within(screen.getByRole('dialog'));
  fireEvent.click(editor.getByRole('button', { name: 'Delete' }));
  fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
  expect(await editor.findByText('0 of 1 dates deleted. Request failed')).toBeTruthy();
  expect(actionItems[0].dueDate).toBe('2030-01-15T17:00:00');

  fireEvent.click(await editor.findByRole('button', { name: 'Delete' }));
  fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
  expect(await screen.findByText('No scheduled deadlines.')).toBeTruthy();
  expect(actionItems[0]).toMatchObject({ itemText: 'Confirm inspection', dueDate: null, assignedWorker: { workerID: 7 } });
}, 15000);
