import { Autocomplete, TextField } from '@mui/material';
import { useLocation, useNavigate } from 'react-router-dom';
import { PageContainer, PageHeader, PageSections } from '../../shared/components/layout';
import { AppAlert } from '../../shared/icons';
import { adminProjectEditorPath, adminProjectEditPath } from '../../shared/routing/rolePaths';
import ProjectsPage, { PortfolioSummary, projectLabel } from '../projects/ProjectsPage';
import useProjectsPage from '../projects/hooks/useProjectsPage';

export default function ProjectEditorPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const requestedID = new URLSearchParams(location.search).get('projectID');
  const projectID = requestedID && /^\d+$/.test(requestedID) ? requestedID : null;
  const { visibleProjects, loading, message, replaceProject } = useProjectsPage({ mode: 'active' });

  const selectProject = project => navigate(
    project ? adminProjectEditPath(project.projectID) : adminProjectEditorPath,
    { replace: true, state: location.state },
  );

  return (
    <PageContainer>
      <PageHeader title="Project Editor" subtitle="Select a project to edit." />
      <PageSections>
        {message && <AppAlert severity={message.severity}>{message.text}</AppAlert>}
        {!loading && !message && <PortfolioSummary projects={visibleProjects} />}
        <Autocomplete
          options={visibleProjects}
          loading={loading}
          value={projectID
            ? visibleProjects.find(project => Number(project.projectID) === Number(projectID)) ?? null
            : null}
          getOptionLabel={projectLabel}
          onChange={(_, project) => selectProject(project)}
          noOptionsText="No active projects found"
          renderInput={params => <TextField {...params} label="Project" />}
          sx={{ width: '100%', maxWidth: 480 }}
        />
        {requestedID && !projectID && <AppAlert severity="warning">Project not found.</AppAlert>}
        {projectID && (
          <ProjectsPage
            mode="edit"
            projectID={projectID}
            onCancel={() => selectProject(null)}
            onProjectUpdated={replaceProject}
          />
        )}
      </PageSections>
    </PageContainer>
  );
}
